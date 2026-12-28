"""Eine In-App-Benachrichtigung für eine Person (per Identitäts-Token adressiert)."""

import uuid
from datetime import UTC, datetime

from sqlmodel import Field, SQLModel


class BroetchenNotification(SQLModel, table=True):
    __tablename__ = "broetchen_notification"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_token: str = Field(index=True)
    run_id: uuid.UUID
    # "joined": someone joined a run this person created. "picked_up": a run this person joined
    # was picked up. "reminder": a run this person created starts soon and someone joined.
    kind: str
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    read_at: datetime | None = None
