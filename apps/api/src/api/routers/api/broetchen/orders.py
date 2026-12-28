"""Bestellungen: mitbestellen und den Erhalt bestätigen."""

import uuid

from db import get_session_maker
from db.accessors import broetchen_orders as order_accessors
from fastapi import APIRouter, HTTPException

from .schemas import ConfirmIn, OrderOut

router = APIRouter()


def _order_out(order) -> OrderOut:
    return OrderOut(
        id=order.id,
        person_name=order.person_name,
        items=order.items,
        confirmed=order.confirmed_at is not None,
        created_at=order.created_at,
    )


@router.post(
    "/{order_id}/confirm",
    operation_id="confirm_order",
    summary="Mitbesteller bestätigt den Erhalt seiner Brötchen",
)
async def confirm_order(order_id: uuid.UUID, body: ConfirmIn) -> OrderOut:
    session_maker = get_session_maker()
    async with session_maker() as session:
        order = await order_accessors.get_order(session, order_id)
        if order is None:
            raise HTTPException(status_code=404, detail="Bestellung nicht gefunden.")
        if order.owner_token != body.owner_token:
            raise HTTPException(status_code=403, detail="Das ist nicht deine Bestellung.")
        order = await order_accessors.confirm_receipt(session, order)
    return _order_out(order)
