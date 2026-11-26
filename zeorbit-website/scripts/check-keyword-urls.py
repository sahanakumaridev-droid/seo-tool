from pathlib import Path
import re
import ssl
import urllib.error
import urllib.request

root = Path("/var/www/zeorbit-website")
html = (root / "index.html").read_text()
m = re.search(r'/assets/index-[^"]+\.js', html)
js_name = m.group(0) if m else ""
print("root_js", js_name)

text = Path("/etc/nginx/snippets/zeorbit-keyword-landings.conf").read_text()
slugs = sorted(set(re.findall(r"^location = /([^/\s{]+)\s*\{", text, re.M)))
print("slug_count", len(slugs))

ctx = ssl._create_unverified_context()
bad = []
ok = 0
for s in slugs:
    url = f"https://127.0.0.1/{s}"
    req = urllib.request.Request(url, headers={"Host": "zeorbit.com", "User-Agent": "check"})
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=20) as r:
            code = r.status
            body = r.read(12000).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        code = e.code
        body = e.read(4000).decode("utf-8", "replace")
    except Exception as e:
        bad.append((s, "ERR", str(e)[:120]))
        continue
    has_js = js_name in body
    has_root = 'id="root"' in body
    if code != 200 or not has_js or not has_root:
        snippet = re.sub(r"\s+", " ", body)[:160]
        bad.append((s, code, f"js={has_js} root={has_root} {snippet}"))
    else:
        ok += 1

print("ok", ok)
print("bad", len(bad))
for row in bad[:50]:
    print("FAIL", row[0], row[1], row[2][:200])
