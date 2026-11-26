from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from models.schemas import GBPPostRequest, GBPPostResult, GBPSuggestRequest
from auth import get_current_active_user
from services.social_service import post_gbp_update, gbp_configured, _get_gbp_access_token
from services import gbp_studio_config
from providers.demo_google import use_demo_fallback, free_gbp_message
from services.llm_service import chat_text, active_provider, llm_available

router = APIRouter()


def _require_admin(user) -> None:
    email = (user.email or "").lower()
    if email not in ("admin",) and not email.endswith("@zeorbit.com"):
        raise HTTPException(status_code=403, detail="Google Business Profile studio is admin only.")


class GbpConfigIn(BaseModel):
    gbp_refresh_token: str = ""
    gbp_account_id: str = ""
    gbp_location_id: str = ""


@router.get("/config")
async def read_config(_user=Depends(get_current_active_user)):
    _require_admin(_user)
    view = gbp_studio_config.public_view()
    live = gbp_configured()
    return {**view, "live": live, "oauth_client_ready": bool(
        __import__("config").settings.GOOGLE_ADS_CLIENT_ID
        and __import__("config").settings.GOOGLE_ADS_CLIENT_SECRET
    )}


@router.put("/config")
async def write_config(body: GbpConfigIn, _user=Depends(get_current_active_user)):
    _require_admin(_user)
    saved = gbp_studio_config.save(body.model_dump())
    return {**saved, "live": gbp_configured()}


@router.post("/test")
async def test_connection(_user=Depends(get_current_active_user)):
    _require_admin(_user)
    if not gbp_configured():
        return {"ok": False, "detail": "Add refresh token, account ID, and location ID."}
    token, err = await _get_gbp_access_token()
    if err or not token:
        return {"ok": False, "detail": err or "Could not refresh access token."}
    return {"ok": True, "detail": "Google accepted the refresh token. You can publish local posts from here."}


@router.get("/status")
async def get_status():
    live = gbp_configured()
    demo = use_demo_fallback(live)
    llm = active_provider() if llm_available() else None
    if live:
        mode = "live"  # free Google Business Profile API
    elif llm:
        mode = "ai"    # free Groq/Gemini drafts; connect GBP to publish
    elif demo:
        mode = "demo"
    else:
        mode = "setup"
    return {
        "configured": live or demo,
        "demo": demo,
        "live": live,
        "llm_provider": llm,
        "mode": mode,
    }


@router.post("/post", response_model=GBPPostResult)
async def create_post(req: GBPPostRequest, _user=Depends(get_current_active_user)):
    _require_admin(_user)
    return await post_gbp_update(req)


@router.post("/suggest")
async def suggest_post(req: GBPSuggestRequest, _user=Depends(get_current_active_user)):
    _require_admin(_user)
    """Free AI draft (Groq/Gemini) or template — no paid APIs."""
    prompt = (
        f"Write a short Google Business Profile update (max 280 characters) for "
        f"{req.business_name or 'a local business'} in {req.city or 'their city'} "
        f"about {req.service or 'their services'}. Tone: {req.tone}. "
        f"No hashtags. No emojis. Include a clear call to action."
    )
    provider = active_provider()
    try:
        text = await chat_text(prompt, temperature=0.7, max_tokens=200)
        if text and text.strip():
            return {
                "message": text.strip()[:1500],
                "demo": False,
                "source": "ai",
                "provider": provider,
            }
    except Exception:
        pass
    return {
        "message": free_gbp_message(req.business_name, req.city, req.service),
        "demo": False,
        "source": "template",
        "provider": None,
    }
