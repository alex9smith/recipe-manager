"""Tells open websockets when the plan has changed. This only works within one process, which is all the app runs."""

import asyncio
from collections.abc import Iterator
from contextlib import contextmanager

_watchers: set[asyncio.Event] = set()


@contextmanager
def watch() -> Iterator[asyncio.Event]:
    """Gives an event that is set each time the plan changes."""
    changed = asyncio.Event()
    _watchers.add(changed)
    try:
        yield changed
    finally:
        _watchers.discard(changed)


def announce_change() -> None:
    for changed in _watchers:
        changed.set()
