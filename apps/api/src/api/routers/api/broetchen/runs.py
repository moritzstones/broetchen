"""Brötchen-Termine: anlegen, ansehen, mitbestellen, als geholt markieren."""

import uuid
from datetime import UTC, datetime, timedelta

from db import get_session_maker
from db.accessors import broetchen_notifications as notification_accessors
from db.accessors import broetchen_orders as order_accessors
from db.accessors import broetchen_runs as run_accessors
from fastapi import APIRouter, HTTPException

from .schemas import CreateOrderIn, CreateRunIn, OrderOut, PickedUpIn, RunOut

router = APIRouter()


def _run_out(run, orders) -> RunOut:
    return RunOut(
        id=run.id,
        baker_name=run.baker_name,
        pickup_at=run.pickup_at,
        creator_name=run.creator_name,
        status=run.status,
        notes=run.notes,
        created_at=run.created_at,
        order_count=len(orders),
        orders=[
            OrderOut(
                id=order.id,
                person_name=order.person_name,
                items=order.items,
                confirmed=order.confirmed_at is not None,
                created_at=order.created_at,
            )
            for order in orders
        ],
    )


@router.get("", operation_id="list_runs", summary="Alle Brötchen-Termine, die kommenden zuerst")
async def list_runs() -> list[RunOut]:
    session_maker = get_session_maker()
    async with session_maker() as session:
        runs = await run_accessors.list_runs(session)
        out = []
        for run in sorted(runs, key=lambda r: r.pickup_at, reverse=True):
            orders = await order_accessors.list_orders_for_run(session, run.id)
            out.append(_run_out(run, orders))
    return out


@router.post("", operation_id="create_run", summary="Einen Brötchen-Termin anlegen (Person A)")
async def create_run(body: CreateRunIn) -> RunOut:
    if body.pickup_at <= datetime.now(UTC):
        raise HTTPException(status_code=422, detail="Der Termin muss in der Zukunft liegen.")
    session_maker = get_session_maker()
    async with session_maker() as session:
        run = await run_accessors.create_run(
            session,
            baker_name=body.baker_name.strip(),
            pickup_at=body.pickup_at,
            creator_name=body.creator_name.strip(),
            creator_token=body.creator_token,
            notes=(body.notes or "").strip() or None,
        )
    return _run_out(run, [])


@router.get("/{run_id}", operation_id="get_run", summary="Ein Termin mit allen Bestellungen")
async def get_run(run_id: uuid.UUID) -> RunOut:
    session_maker = get_session_maker()
    async with session_maker() as session:
        run = await run_accessors.get_run(session, run_id)
        if run is None:
            raise HTTPException(status_code=404, detail="Termin nicht gefunden.")
        orders = await order_accessors.list_orders_for_run(session, run.id)
    return _run_out(run, orders)


@router.post(
    "/{run_id}/orders",
    operation_id="join_run",
    summary="Mitbestellen: Person B-Z schließt sich einem Termin an",
)
async def join_run(run_id: uuid.UUID, body: CreateOrderIn) -> OrderOut:
    session_maker = get_session_maker()
    async with session_maker() as session:
        run = await run_accessors.get_run(session, run_id)
        if run is None:
            raise HTTPException(status_code=404, detail="Termin nicht gefunden.")
        if run.status != "offen":
            raise HTTPException(status_code=409, detail="Der Termin ist bereits abgeschlossen.")
        order = await order_accessors.create_order(
            session,
            run_id=run.id,
            owner_token=body.owner_token,
            person_name=body.person_name.strip(),
            items=body.items.strip(),
        )
        # Person A erfährt sofort, dass jemand mitbestellt hat; liegt der Termin nah, klingt es
        # wie eine Erinnerung an die bevorstehende Fahrt.
        soon = run.pickup_at <= datetime.now(UTC) + timedelta(hours=24)
        await notification_accessors.create_notification(
            session,
            owner_token=run.creator_token,
            run_id=run.id,
            kind="joined",
            message=(
                f"{order.person_name} hat bei deinem Termin bei {run.baker_name} mitbestellt: "
                f"{order.items}." + (" Der Termin liegt bald!" if soon else "")
            ),
        )
    return OrderOut(
        id=order.id,
        person_name=order.person_name,
        items=order.items,
        confirmed=False,
        created_at=order.created_at,
    )


@router.post(
    "/{run_id}/picked-up",
    operation_id="mark_picked_up",
    summary="Person A markiert die Brötchen als geholt; alle Mitbesteller werden benachrichtigt",
)
async def mark_picked_up(run_id: uuid.UUID, body: PickedUpIn) -> RunOut:
    session_maker = get_session_maker()
    async with session_maker() as session:
        run = await run_accessors.get_run(session, run_id)
        if run is None:
            raise HTTPException(status_code=404, detail="Termin nicht gefunden.")
        if run.creator_token != body.creator_token:
            raise HTTPException(status_code=403, detail="Nur Person A kann den Termin abschließen.")
        if run.status == "geholt":
            raise HTTPException(status_code=409, detail="Der Termin ist bereits abgeschlossen.")
        orders = await order_accessors.list_orders_for_run(session, run.id)
        await run_accessors.mark_picked_up(session, run)
        for order in orders:
            await notification_accessors.create_notification(
                session,
                owner_token=order.owner_token,
                run_id=run.id,
                kind="picked_up",
                message=(
                    f"{run.creator_name} hat die Brötchen bei {run.baker_name} geholt "
                    f"({order.person_name}: {order.items})."
                ),
            )
    return _run_out(run, orders)
