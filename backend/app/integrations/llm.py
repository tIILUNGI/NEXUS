from typing import Any

import httpx

from app.core.config import get_settings


class LLMNotConfiguredError(RuntimeError):
    pass


class LLMProviderService:
    """Abstracted LLM client. Swap providers via env without changing agents."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return self.settings.llm_configured

    async def complete_json(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        schema_hint: str | None = None,
    ) -> dict[str, Any]:
        if not self.is_configured:
            raise LLMNotConfiguredError(
                "LLM_API_KEY is not configured. Set LLM_PROVIDER, LLM_API_KEY and LLM_MODEL in .env"
            )

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]
        if schema_hint:
            messages.append(
                {
                    "role": "system",
                    "content": f"Respond with valid JSON matching this shape: {schema_hint}",
                }
            )

        payload = {
            "model": self.settings.llm_model,
            "messages": messages,
            "temperature": 0.2,
            "max_tokens": self.settings.llm_max_tokens,
            "response_format": {"type": "json_object"},
        }

        headers = {
            "Authorization": f"Bearer {self.settings.llm_api_key}",
            "Content-Type": "application/json",
        }

        async with httpx.AsyncClient(timeout=self.settings.llm_timeout_seconds) as client:
            response = await client.post(
                f"{self.settings.llm_base_url.rstrip('/')}/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

        content = data["choices"][0]["message"]["content"]
        import json

        return json.loads(content)

    async def complete_text(self, *, system_prompt: str, user_prompt: str) -> str:
        if not self.is_configured:
            raise LLMNotConfiguredError(
                "LLM_API_KEY is not configured. Set LLM_PROVIDER, LLM_API_KEY and LLM_MODEL in .env"
            )

        payload = {
            "model": self.settings.llm_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
            "max_tokens": self.settings.llm_max_tokens,
        }
        headers = {
            "Authorization": f"Bearer {self.settings.llm_api_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=self.settings.llm_timeout_seconds) as client:
            response = await client.post(
                f"{self.settings.llm_base_url.rstrip('/')}/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
        return data["choices"][0]["message"]["content"]


llm_provider = LLMProviderService()
