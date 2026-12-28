"""Ein Brötchen-Termin: Person A fährt zu einem Bäcker und bietet eine Mitfahrt-Bestellung an."""

import uuid
from datetime import UTC, datetime

from sqlmodel import Field, SQLModel


class BroetchenRun(SQLModel, table=True):
    __tablename__ = "broetchen_run"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    baker_name: str
    # Wann Person A beim Bäcker sein wird.
    pickup_at: datetime = Field(index=True, sa_column_kwargs={"comment": "Wann Person A beim Bäcker sein wird"})
    creator_name: str
    # Display-name identity is token based: whoever created the run holds creator_token and may
    # mark it picked up. Joiners hold their own owner_token per order.
    creator_token: str
    status: str = Field(default="offen")
    notes: str | None = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
