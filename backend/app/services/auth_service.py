from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    create_token,
    hash_password,
    safe_decode_token,
    verify_password,
)
from app.models.user import User
from datetime import timedelta


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.settings = get_settings()

    async def register(self, email: str, full_name: str, password: str) -> User:
        existing = await self.db.execute(select(User).where(User.email == email.lower()))
        if existing.scalar_one_or_none():
            raise ValueError("Email already registered")

        user = User(
            email=email.lower(),
            full_name=full_name.strip(),
            hashed_password=hash_password(password),
        )
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def authenticate(self, email: str, password: str) -> User:
        result = await self.db.execute(select(User).where(User.email == email.lower()))
        user = result.scalar_one_or_none()
        if user is None or not verify_password(password, user.hashed_password):
            raise ValueError("Invalid email or password")
        if not user.is_active:
            raise ValueError("Account is inactive")
        return user

    def issue_tokens(self, user: User) -> dict[str, str]:
        user_id = str(user.id)
        return {
            "access_token": create_access_token(user_id),
            "refresh_token": create_refresh_token(user_id),
            "token_type": "bearer",
        }

    async def refresh(self, refresh_token: str) -> dict[str, str]:
        payload = safe_decode_token(refresh_token)
        if payload is None or payload.get("type") != "refresh":
            raise ValueError("Invalid refresh token")
        from uuid import UUID

        user_id = payload.get("sub")
        if not user_id:
            raise ValueError("Invalid refresh token")
        result = await self.db.execute(select(User).where(User.id == UUID(str(user_id))))
        user = result.scalar_one_or_none()
        if user is None or not user.is_active:
            raise ValueError("User not found")
        return self.issue_tokens(user)

    def create_password_reset_token(self, user: User) -> str:
        return create_token(str(user.id), "password_reset", timedelta(hours=1))

    async def reset_password(self, token: str, new_password: str) -> User:
        payload = safe_decode_token(token)
        if payload is None or payload.get("type") != "password_reset":
            raise ValueError("Invalid or expired reset token")
        result = await self.db.execute(select(User).where(User.id == payload.get("sub")))
        user = result.scalar_one_or_none()
        if user is None:
            raise ValueError("User not found")
        user.hashed_password = hash_password(new_password)
        await self.db.commit()
        await self.db.refresh(user)
        return user
