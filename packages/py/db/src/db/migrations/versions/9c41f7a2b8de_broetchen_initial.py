"""Brötchen-App: Termin-, Bestell- und Benachrichtigungstabellen.

App-eigene Erstrevision (hex id, keine Capability-Branch): legt alle drei Tabellen des MVP an.
"""

import sqlalchemy as sa
from alembic import op

revision = "9c41f7a2b8de"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "broetchen_run",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("baker_name", sa.String(), nullable=False),
        sa.Column("pickup_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("creator_name", sa.String(), nullable=False),
        sa.Column("creator_token", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("notes", sa.String(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_broetchen_run_pickup_at", "broetchen_run", ["pickup_at"])

    op.create_table(
        "broetchen_order",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("run_id", sa.Uuid(), nullable=False),
        sa.Column("owner_token", sa.String(), nullable=False),
        sa.Column("person_name", sa.String(), nullable=False),
        sa.Column("items", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("confirmed_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_broetchen_order_run_id", "broetchen_order", ["run_id"])
    op.create_index("ix_broetchen_order_owner_token", "broetchen_order", ["owner_token"])

    op.create_table(
        "broetchen_notification",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("owner_token", sa.String(), nullable=False),
        sa.Column("run_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("message", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_broetchen_notification_owner_token", "broetchen_notification", ["owner_token"])


def downgrade() -> None:
    op.drop_table("broetchen_notification")
    op.drop_table("broetchen_order")
    op.drop_index("ix_broetchen_run_pickup_at", table_name="broetchen_run")
    op.drop_table("broetchen_run")
