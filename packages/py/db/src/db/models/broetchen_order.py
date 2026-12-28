"""Eine Bestellung, mit der sich Person B-Z an einem Brötchen-Termin anschließen."""

import uuid
from datetime import UTC, datetime

from sqlmodel import Field, SQLModel


class BroetchenOrder(SQLModel, table=True):
    __tablename__ = "broetchen_order"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    run_id: uuid.UUID = Field(index=True)
    # The joiner's client-generated identity token; only it may confirm receipt later.
    owner_token: str = Field(index=True)
    person_name: str
    items: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    # Set when the joiner confirmed the brötchen arrived.
    confirmed_at: datetime | None = None
