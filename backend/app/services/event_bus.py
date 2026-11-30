import asyncio
from collections import defaultdict
from typing import Any
from uuid import UUID


class EventBus:
    """In-process pub/sub for research SSE streams."""

    def __init__(self) -> None:
        self._subscribers: dict[str, set[asyncio.Queue[dict[str, Any]]]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def subscribe(self, research_id: UUID) -> asyncio.Queue[dict[str, Any]]:
        queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=100)
        async with self._lock:
            self._subscribers[str(research_id)].add(queue)
        return queue

    async def unsubscribe(self, research_id: UUID, queue: asyncio.Queue[dict[str, Any]]) -> None:
        async with self._lock:
            self._subscribers[str(research_id)].discard(queue)
            if not self._subscribers[str(research_id)]:
                self._subscribers.pop(str(research_id), None)

    async def publish(self, research_id: UUID, event: dict[str, Any]) -> None:
        async with self._lock:
            queues = list(self._subscribers.get(str(research_id), set()))
        for queue in queues:
            try:
                queue.put_nowait(event)
            except asyncio.QueueFull:
                continue


event_bus = EventBus()
