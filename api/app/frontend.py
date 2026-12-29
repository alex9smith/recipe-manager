"""Serves the built frontend.

The image is public, so the build has placeholders instead of real settings. They are filled in here, in memory, when
the app starts. The names are set in the Dockerfile.
"""

import mimetypes
import re
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request, Response, status

from app.config import Settings

# Only characters that can't end or escape a JavaScript string.
SAFE_VALUE = re.compile(r"[A-Za-z0-9.@,+_-]*")
TEXT_SUFFIXES = {".js", ".html", ".css"}


@dataclass(frozen=True)
class File:
    content: bytes
    media_type: str
    etag: str


def load_files(settings: Settings) -> dict[str, File]:
    values = {
        "__OAUTH_CLIENT_ID__": settings.oauth_client_id,
        "__ALLOWED_USER_EMAILS__": settings.allowed_user_emails.replace(" ", ""),
    }
    for name, value in values.items():
        if not SAFE_VALUE.fullmatch(value):
            raise ValueError(f"The value for {name} has characters that aren't allowed")

    root = Path(settings.frontend_dir)
    files = {}
    for path in root.rglob("*"):
        if not path.is_file():
            continue
        content = path.read_bytes()
        if path.suffix in TEXT_SUFFIXES:
            for name, value in values.items():
                content = content.replace(name.encode(), value.encode())
        media_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        etag = f'"{sha256(content).hexdigest()[:32]}"'
        files[path.relative_to(root).as_posix()] = File(content, media_type, etag)
    if "index.html" not in files:
        raise ValueError(f"There is no index.html in {root}")
    return files


def build_router(settings: Settings) -> APIRouter:
    files = load_files(settings)
    router = APIRouter(include_in_schema=False)

    # Has to be the last route, because it matches everything.
    @router.api_route("/{path:path}", methods=["GET", "HEAD"])
    async def serve(path: str, request: Request) -> Response:
        file = files.get(path)
        if file is None:
            # A missing script has to be an error, not a page.
            if path == "api" or path.startswith(("api/", "assets/")):
                raise HTTPException(status.HTTP_404_NOT_FOUND)
            # Anything else is a page, which the frontend's own router handles.
            file = files["index.html"]

        # A settings change alters files without renaming them, so browsers have to check each time.
        headers = {"Cache-Control": "no-cache", "ETag": file.etag}
        sent = [tag.strip().removeprefix("W/") for tag in request.headers.get("If-None-Match", "").split(",")]
        if file.etag in sent:
            return Response(status_code=status.HTTP_304_NOT_MODIFIED, headers=headers)
        return Response(file.content, media_type=file.media_type, headers=headers)

    return router
