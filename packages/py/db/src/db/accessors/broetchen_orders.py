"""Zugriffe auf Bestellungen an Brötchen-Terminen."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models.broetchen_order import BroetchenOrder


async def create_order(
    session: AsyncSession,
    *,
    run_id: uuid.UUID,
    owner_token: str,
    person_name: str,
    items: str,
) -> BroetchenOrder:
    order = BroetchenOrder(
        run_id=run_id,
        owner_token=owner_token,
        person_name=person_name,
        items=items,
    )
    session.add(order)
    await session.commit()
    await session.refresh(order)
    return order


async def get_order(session: AsyncSession, order_id: uuid.UUID) -> BroetchenOrder | None:
    return await session.get(BroetchenOrder, order_id)


async def list_orders_for_run(session: AsyncSession, run_id: uuid.UUID) -> list[BroetchenOrder]:
    result = await session.execute(
        select(BroetchenOrder)
        .where(BroetchenOrder.run_id == run_id)
        .order_by(BroetchenOrder.created_at.asc())
    )
    return list(result.scalars())


async def count_orders_for_run(session: AsyncSession, run_id: uuid.UUID) -> int:
    result = await session.execute(
        select(func.count()).select_from(BroetchenOrder).where(BroetchenOrder.run_id == run_id)
    )
    return int(result.scalar_one())


async def confirm_receipt(session: AsyncSession, order: BroetchenOrder) -> BroetchenOrder:
    order.confirmed_at = datetime.now(UTC)
    session.add(order)
    await session.commit()
    await session.refresh(order)
    return order
