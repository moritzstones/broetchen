"""Zugriffe auf Brötchen-Termine."""

import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models.broetchen_run import BroetchenRun


async def create_run(
    session: AsyncSession,
    *,
    baker_name: str,
    pickup_at: datetime,
    creator_name: str,
    creator_token: str,
    notes: str | None = None,
) -> BroetchenRun:
    run = BroetchenRun(
        baker_name=baker_name,
        pickup_at=pickup_at,
        creator_name=creator_name,
        creator_token=creator_token,
        notes=notes,
    )
    session.add(run)
    await session.commit()
    await session.refresh(run)
    return run


async def get_run(session: AsyncSession, run_id: uuid.UUID) -> BroetchenRun | None:
    return await session.get(BroetchenRun, run_id)


async def list_runs(session: AsyncSession) -> list[BroetchenRun]:
    """Alle Termine, die kommenden zuerst."""
    result = await session.execute(
        select(BroetchenRun).order_by(BroetchenRun.pickup_at.desc())
    )
    return list(result.scalars())


async def mark_picked_up(session: AsyncSession, run: BroetchenRun) -> BroetchenRun:
    run.status = "geholt"
    session.add(run)
    await session.commit()
    await session.refresh(run)
    return run
