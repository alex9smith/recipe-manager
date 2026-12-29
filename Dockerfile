# The frontend. The image is public, so the settings are placeholders, which app/frontend.py fills in at startup.
FROM node:24.24.0-slim AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# With an empty API address, requests go to the address the page came from.
ENV VITE_API_BASE_URL="" \
    VITE_OAUTH_CLIENT_ID=__OAUTH_CLIENT_ID__ \
    VITE_ALLOWED_USER_EMAILS=__ALLOWED_USER_EMAILS__
RUN npm run build

FROM python:3.12.16-slim AS python
COPY --from=ghcr.io/astral-sh/uv:0.7.8 /uv /bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
COPY api/pyproject.toml api/uv.lock ./
RUN uv sync --locked --no-dev --no-cache

FROM python:3.12.16-slim
WORKDIR /app
RUN useradd --system --uid 10001 --no-create-home app
COPY --from=python /app/.venv ./.venv
COPY api/alembic.ini ./
COPY api/migrations ./migrations
COPY api/app ./app
COPY --from=frontend /frontend/dist ./frontend
ENV PATH=/app/.venv/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    FRONTEND_DIR=/app/frontend
USER app
EXPOSE 8080
CMD ["sh", "-c", "alembic upgrade head && exec python -m app"]
