FROM node:26.15.1-slim AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# With an empty API address, requests go to the address the page came from.
ENV VITE_API_BASE_URL=""
RUN npm run build

FROM python:3.15.3-alpine AS python
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
COPY api/pyproject.toml api/uv.lock ./
# Google's client comes with 100 MB of descriptions of its other services.
RUN uv sync --locked --no-dev --no-cache && \
    find .venv/lib/python3.*/site-packages/googleapiclient/discovery_cache/documents \
        -type f ! -name calendar.v3.json -delete

FROM python:3.15.3-alpine
WORKDIR /app
RUN adduser -S -D -H -u 10001 app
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
