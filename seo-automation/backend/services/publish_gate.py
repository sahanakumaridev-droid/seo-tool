"""Blog posting is turned off. The rest of the tool stays online."""
from fastapi import HTTPException

BLOG_POSTING_DETAIL = "Blog posting is unavailable."


def refuse_blog_posting() -> None:
    raise HTTPException(status_code=503, detail=BLOG_POSTING_DETAIL)
