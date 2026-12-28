"""Zugriffe auf In-App-Benachrichtigungen."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models.broetchen_notification import BroetchenNotification


async def create_notification(
    session: AsyncSession,
    *,
    owner_token: str,
    run_id: uuid.UUID,
    kind: str,
    message: str,
) -> BroetchenNotification:
    notification = BroetchenNotification(
        owner_token=owner_token,
        run_id=run_id,
        kind=kind,
        message=message,
    )
    session.add(notification)
    await session.commit()
    await session.refresh(notification)
    return notification


async def list_for_owner(session: AsyncSession, owner_token: str) -> list[BroetchenNotification]:
    result = await session.execute(
        select(BroetchenNotification)
        .where(BroetchenNotification.owner_token == owner_token)
        .order_by(BroetchenNotification.created_at.desc())
        .limit(50)
    )
    return list(result.scalars())


async def count_unread(session: AsyncSession, owner_token: str) -> int:
    result = await session.execute(
        select(BroetchenNotification)
        .where(
            BroetchenNotification.owner_token == owner_token,
            BroetchenNotification.read_at.is_(None),  # type: ignore[union-attr]
        )
    )
    return len(result.scalars().all())


async def mark_read(session: AsyncSession, notification: BroetchenNotification) -> BroetchenNotification:
    notification.read_at = datetime.now(UTC)
    session.add(notification)
    await session.commit()
    await session.refresh(notification)
    return notification
