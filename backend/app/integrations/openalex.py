from typing import Any

import httpx

from app.core.config import get_settings


class OpenAlexClient:
    BASE_URL = "https://api.openalex.org"

    def __init__(self) -> None:
        self.settings = get_settings()

    async def search_works(self, query: str, per_page: int = 10) -> list[dict[str, Any]]:
        params = {
            "search": query,
            "per_page": per_page,
            "mailto": self.settings.openalex_mailto,
            "sort": "relevance_score:desc",
        }
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.get(f"{self.BASE_URL}/works", params=params)
            response.raise_for_status()
            data = response.json()

        results: list[dict[str, Any]] = []
        for work in data.get("results", []):
            authorships = work.get("authorships") or []
            authors = [
                a.get("author", {}).get("display_name")
                for a in authorships
                if a.get("author", {}).get("display_name")
            ]
            primary = work.get("primary_location") or {}
            source = primary.get("source") or {}
            results.append(
                {
                    "external_id": work.get("id"),
                    "title": work.get("display_name") or "Untitled",
                    "authors": authors,
                    "year": work.get("publication_year"),
                    "doi": (work.get("doi") or "").replace("https://doi.org/", "") or None,
                    "url": primary.get("landing_page_url") or work.get("id"),
                    "venue": source.get("display_name"),
                    "abstract": self._reconstruct_abstract(work.get("abstract_inverted_index")),
                    "provider": "openalex",
                    "raw_metadata": {
                        "cited_by_count": work.get("cited_by_count"),
                        "type": work.get("type"),
                        "open_access": work.get("open_access"),
                    },
                }
            )
        return results

    @staticmethod
    def _reconstruct_abstract(inverted: dict[str, list[int]] | None) -> str | None:
        if not inverted:
            return None
        positions: list[tuple[int, str]] = []
        for word, idxs in inverted.items():
            for idx in idxs:
                positions.append((idx, word))
        positions.sort(key=lambda item: item[0])
        return " ".join(word for _, word in positions)


openalex_client = OpenAlexClient()
