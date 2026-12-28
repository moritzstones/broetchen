"""Request- und Response-Modelle der Brötchen-API."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class CreateRunIn(BaseModel):
    baker_name: str = Field(min_length=1, max_length=120)
    pickup_at: datetime
    creator_name: str = Field(min_length=1, max_length=80)
    creator_token: str = Field(min_length=8, max_length=64)
    notes: str | None = Field(default=None, max_length=500)


class OrderOut(BaseModel):
    id: uuid.UUID
    person_name: str
    items: str
    confirmed: bool
    created_at: datetime


class RunOut(BaseModel):
    id: uuid.UUID
    baker_name: str
    pickup_at: datetime
    creator_name: str
    status: str
    notes: str | None
    created_at: datetime
    order_count: int
    orders: list[OrderOut]


class CreateOrderIn(BaseModel):
    person_name: str = Field(min_length=1, max_length=80)
    items: str = Field(min_length=1, max_length=300)
    owner_token: str = Field(min_length=8, max_length=64)


class PickedUpIn(BaseModel):
    creator_token: str = Field(min_length=8, max_length=64)


class ConfirmIn(BaseModel):
    owner_token: str = Field(min_length=8, max_length=64)


class NotificationOut(BaseModel):
    id: uuid.UUID
    run_id: uuid.UUID
    kind: str
    message: str
    created_at: datetime
    read: bool
