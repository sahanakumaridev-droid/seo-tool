import os
import sqlite3
import tempfile
from datetime import datetime, timedelta, timezone

import pytest

_tmp = tempfile.TemporaryDirectory(prefix="seo-session-tests-")
_db_path = os.path.join(_tmp.name, "sessions.db")
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{_db_path}"

from fastapi import FastAPI
from fastapi.testclient import TestClient

import auth
import db
import db_marketplace
from routes import auth as legacy_auth
from routes import marketplace_auth, tracking


@pytest.fixture(scope="module")
def client():
    import asyncio

    assert str(db.engine.url) == f"sqlite+aiosqlite:///{_db_path}"

    async def setup():
        async with db.engine.begin() as conn:
            await conn.run_sync(db.Base.metadata.create_all)

    asyncio.run(setup())
    app = FastAPI()
    app.include_router(marketplace_auth.router, prefix="/api/users")
    app.include_router(legacy_auth.router, prefix="/api/auth")
    app.include_router(tracking.router, prefix="/api/tracking")
    with TestClient(app) as c:
        yield c


def sql(query, params=()):
    with sqlite3.connect(_db_path) as conn:
        return conn.execute(query, params).fetchall()


def headers(tokens):
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def login(client, email, password="test-password"):
    response = client.post("/api/users/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text
    return response.json()


def register(client, name):
    email = f"{name}@example.com"
    response = client.post(
        "/api/users/register",
        json={"email": email, "password": "test-password", "name": name},
    )
    assert response.status_code == 201, response.text
    return email, response.json()


def me(client, tokens):
    return client.get("/api/users/me", headers=headers(tokens)).status_code


def test_multiple_sessions_and_independent_logout(client):
    email, first = register(client, "multiple")
    second = login(client, email)
    third = login(client, email)
    assert len({t["access_token"] for t in (first, second, third)}) == 3
    assert [me(client, t) for t in (first, second, third)] == [200, 200, 200]

    # Signing out the most recent session must not restore it later.
    assert client.post("/api/users/logout", headers=headers(third)).status_code == 200
    assert me(client, third) == 401
    assert [me(client, t) for t in (first, second)] == [200, 200]

    fourth = login(client, email)
    assert me(client, third) == 401
    assert client.post(
        "/api/auth/refresh", json={"refresh_token": third["refresh_token"]}
    ).status_code == 401

    assert client.post("/api/users/logout", headers=headers(first)).status_code == 200
    assert me(client, first) == 401
    assert [me(client, t) for t in (second, fourth)] == [200, 200]

    refreshed = client.post(
        "/api/auth/refresh", json={"refresh_token": second["refresh_token"]}
    )
    assert refreshed.status_code == 200
    assert me(client, refreshed.json()) == 200

    for tokens in (second, fourth):
        assert client.post("/api/users/logout", headers=headers(tokens)).status_code == 200
        assert me(client, tokens) == 401
    assert me(client, login(client, email)) == 200


def test_existing_legacy_session_survives_new_login(client):
    email, first = register(client, "legacy")
    uid = first["user"]["id"]
    previous = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(hours=2)
    sql("DELETE FROM login_sessions WHERE user_id = ?", (uid,))
    sql(
        "UPDATE users SET active_session_seen_at = ? WHERE id = ?",
        (previous.isoformat(sep=" "), uid),
    )

    second = login(client, email)
    rows = sql("SELECT seen_at FROM login_sessions WHERE user_id = ? ORDER BY seen_at", (uid,))
    assert len(rows) == 2
    assert datetime.fromisoformat(rows[0][0]) == previous
    assert [me(client, t) for t in (first, second)] == [200, 200]


def test_admin_can_sign_in_repeatedly(client):
    admin = marketplace_auth
    first = login(client, admin.LOCAL_ADMIN_USER, admin.LOCAL_ADMIN_PASS)
    second = login(client, admin.LOCAL_ADMIN_USER, admin.LOCAL_ADMIN_PASS)
    assert [me(client, t) for t in (first, second)] == [200, 200]
    response = client.post(
        "/api/users/login",
        json={"email": admin.LOCAL_ADMIN_USER, "password": "incorrect-password"},
    )
    assert response.status_code == 401
    assert [me(client, t) for t in (first, second)] == [200, 200]


def test_credentials_authorization_and_expiration(client):
    email, first = register(client, "security")
    uid = first["user"]["id"]

    assert client.post(
        "/api/users/login", json={"email": email, "password": "incorrect-password"}
    ).status_code == 401
    assert client.post(
        "/api/users/login", json={"email": "missing@example.com", "password": "test-password"}
    ).status_code == 401
    assert client.get("/api/users/me").status_code == 401
    assert client.get(
        "/api/users/me", headers={"Authorization": "Bearer invalid"}
    ).status_code == 401
    assert client.get(
        "/api/users/me", headers={"Authorization": f"Bearer {first['refresh_token']}"}
    ).status_code == 401

    sql("UPDATE users SET is_active = 0 WHERE id = ?", (uid,))
    response = client.post(
        "/api/users/login", json={"email": email, "password": "test-password"}
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Account is inactive"
    sql("UPDATE users SET is_active = 1 WHERE id = ?", (uid,))

    second = login(client, email)
    old = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(hours=25)
    sid = auth.jwt.get_unverified_claims(first["access_token"])["sid"]
    sql("UPDATE login_sessions SET seen_at = ? WHERE session_id = ?", (old.isoformat(sep=" "), sid))
    assert me(client, first) == 401
    assert me(client, second) == 200

    changed = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=1)
    sql(
        "UPDATE users SET password_changed_at = ? WHERE id = ?",
        (changed.isoformat(sep=" "), uid),
    )
    assert me(client, second) == 401


def test_admin_only_route_remains_protected(client):
    _, user = register(client, "regular")
    assert client.get("/api/tracking/srinithi").status_code == 401
    response = client.get("/api/tracking/srinithi", headers=headers(user))
    assert response.status_code == 403
