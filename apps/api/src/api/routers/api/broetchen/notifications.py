"""In-App-Benachrichtigungen: ansehen und als gelesen markieren."""

import uuid

from db import get_session_maker
from db.accessors import broetchen_notifications as notification_accessors
from db.models.broetchen_notification import BroetchenNotification
from fastapi import APIRouter, HTTPException

from .schemas import NotificationOut

router = APIRouter()


def _notification_out(notification) -> NotificationOut:
    return NotificationOut(
        id=notification.id,
        run_id=notification.run_id,
        kind=notification.kind,
        message=notification.message,
        created_at=notification.created_at,
        read=notification.read_at is not None,
    )


@router.get("", operation_id="list_notifications", summary="Benachrichtigungen einer Person")
async def list_notifications(owner_token: str) -> list[NotificationOut]:
    session_maker = get_session_maker()
    async with session_maker() as session:
        notifications = await notification_accessors.list_for_owner(session, owner_token)
    return [_notification_out(n) for n in notifications]


@router.post(
    "/{notification_id}/read",
    operation_id="read_notification",
    summary="Eine Benachrichtigung als gelesen markieren",
)
async def read_notification(notification_id: uuid.UUID, owner_token: str) -> NotificationOut:
    session_maker = get_session_maker()
    async with session_maker() as session:
        notification = await session.get(BroetchenNotification, notification_id)
        if notification is None:
            raise HTTPException(status_code=404, detail="Benachrichtigung nicht gefunden.")
        if notification.owner_token != owner_token:
            raise HTTPException(status_code=403, detail="Das ist nicht deine Benachrichtigung.")
        notification = await notification_accessors.mark_read(session, notification)
    return _notification_out(notification)
