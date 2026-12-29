"""Who is making a request.

Cloudflare Access sits in front of the app and signs a token for each request. The token is checked here, rather than
trusting the plain Cf-Access-Authenticated-User-Email header, which anything that can reach the container could send.
"""

import logging
from dataclasses import dataclass
from typing import Annotated, Protocol
from urllib.parse import urlsplit

import jwt
from fastapi import Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool
from starlette.requests import HTTPConnection

from app.config import Settings

logger = logging.getLogger(__name__)

TOKEN_HEADER = "Cf-Access-Jwt-Assertion"


@dataclass(frozen=True)
class User:
    email: str


class Authenticator(Protocol):
    async def authenticate(self, connection: HTTPConnection) -> User: ...


class DevAuthenticator:
    """Treats every request as one user. For local development, where there is no Cloudflare Access."""

    def __init__(self, email: str) -> None:
        self.user = User(email=email.lower())

    async def authenticate(self, connection: HTTPConnection) -> User:
        return self.user


class AccessAuthenticator:
    def __init__(self, team_domain: str, audience: str) -> None:
        self.issuer = f"https://{team_domain}"
        self.audience = audience
        # Caches the keys, and fetches them again when a token uses one it hasn't seen.
        self.keys = jwt.PyJWKClient(f"{self.issuer}/cdn-cgi/access/certs", timeout=10)

    async def authenticate(self, connection: HTTPConnection) -> User:
        token = connection.headers.get(TOKEN_HEADER)
        if not token:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")

        try:
            claims = await run_in_threadpool(self._decode, token)
        except jwt.PyJWKClientConnectionError as error:
            logger.error("Couldn't fetch the Cloudflare Access keys: %s", error)
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Can't check logins at the moment") from error
        except jwt.PyJWTError as error:
            logger.warning("Rejected an Access token: %s", error)
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated") from error

        # Service tokens are valid, but don't belong to a person.
        email = claims.get("email")
        if not isinstance(email, str) or not email:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "No user in the login")
        return User(email=email.lower())

    def _decode(self, token: str) -> dict:
        return jwt.decode(
            token,
            self.keys.get_signing_key_from_jwt(token).key,
            algorithms=["RS256"],
            audience=self.audience,
            issuer=self.issuer,
            leeway=10,
            options={"require": ["exp", "iat", "iss", "aud"]},
        )


def build_authenticator(settings: Settings) -> Authenticator:
    """Exactly one way of identifying users has to be set, so the app can't run open by mistake."""
    access = [settings.access_team_domain, settings.access_aud]
    if settings.dev_user_email:
        if any(access):
            raise ValueError("Set DEV_USER_EMAIL or the ACCESS_ settings, not both")
        logger.warning("Every request is treated as DEV_USER_EMAIL. Only use this for development")
        return DevAuthenticator(settings.dev_user_email)
    if not settings.access_team_domain or not settings.access_aud:
        raise ValueError("Set ACCESS_TEAM_DOMAIN and ACCESS_AUD, or DEV_USER_EMAIL for development")
    return AccessAuthenticator(settings.access_team_domain, settings.access_aud)


async def current_user(connection: HTTPConnection) -> User:
    return await connection.app.state.authenticator.authenticate(connection)


UserDep = Annotated[User, Depends(current_user)]


async def check_origin(connection: HTTPConnection) -> None:
    """For websockets. Browsers let any website open one with the user's cookies, so other sites are refused here."""
    origin = connection.headers.get("Origin")
    if origin is None or origin in connection.app.state.cors_origins:
        return
    if urlsplit(origin).netloc != connection.headers.get("Host"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not allowed from another site")
