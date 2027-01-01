"""Serves the built frontend, from memory."""

import mimetypes
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request, Response, status

from app.config import Settings

mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/manifest+json", ".webmanifest")


@dataclass(frozen=True)
class File:
    content: bytes
    media_type: str
    etag: str


def load_files(settings: Settings) -> dict[str, File]:
    root = Path(settings.frontend_dir)
    files = {}
    for path in root.rglob("*"):
        if not path.is_file():
            continue
        content = path.read_bytes()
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

        # index.html keeps its name when it changes, so browsers have to check each time.
        headers = {"Cache-Control": "no-cache", "ETag": file.etag}
        sent = [tag.strip().removeprefix("W/") for tag in request.headers.get("If-None-Match", "").split(",")]
        if file.etag in sent:
            return Response(status_code=status.HTTP_304_NOT_MODIFIED, headers=headers)
        return Response(file.content, media_type=file.media_type, headers=headers)

    return router
