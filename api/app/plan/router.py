import anyio
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect

from app.auth import UserDep, check_origin
from app.db import SessionDep
from app.plan import live, service
from app.plan.schemas import Plan, PlanChanges, PlanResponse

router = APIRouter(prefix="/plan", tags=["plan"])


@router.get("")
async def get(session: SessionDep) -> PlanResponse:
    return PlanResponse(plan=await service.get_plan(session))


@router.post("")
async def save(plan: Plan, session: SessionDep, user: UserDep) -> PlanResponse:
    return PlanResponse(plan=await service.replace_plan(session, plan, user))


@router.patch("")
async def change_days(changes: PlanChanges, session: SessionDep, user: UserDep) -> PlanResponse:
    """Changes only the days given. A day set to null is cleared."""
    await service.change_days(session, changes, user)
    return PlanResponse(plan=await service.get_plan(session))


@router.websocket("/live", dependencies=[Depends(check_origin)])
async def watch(websocket: WebSocket) -> None:
    """Sends the plan when a client connects, and again each time it changes."""
    await websocket.accept()

    async def send_plans() -> None:
        with live.watch() as changed:
            while True:
                # Cleared before reading, so a change made during the read sends the plan again.
                changed.clear()
                async with websocket.app.state.sessionmaker() as session:
                    plan = await service.get_plan(session)
                try:
                    await websocket.send_text(PlanResponse(plan=plan).model_dump_json())
                except WebSocketDisconnect:
                    return
                await changed.wait()

    async with anyio.create_task_group() as tasks:
        tasks.start_soon(send_plans)
        # Clients don't send anything, so this ends when they disconnect.
        async for _ in websocket.iter_text():
            pass
        tasks.cancel_scope.cancel()
