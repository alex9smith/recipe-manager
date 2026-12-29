from fastapi import APIRouter

from app.auth import UserDep
from app.db import SessionDep
from app.plan import service
from app.plan.schemas import Plan, PlanResponse

router = APIRouter(prefix="/plan", tags=["plan"])


@router.get("")
async def get(session: SessionDep) -> PlanResponse:
    return PlanResponse(plan=await service.get_plan(session))


@router.post("")
async def save(plan: Plan, session: SessionDep, user: UserDep) -> PlanResponse:
    return PlanResponse(plan=await service.replace_plan(session, plan, user))
