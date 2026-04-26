from datetime import date, datetime

from pydantic import BaseModel, Field

from app.models.tables import FlowLevel


class CycleBase(BaseModel):
    start_date: date = Field(..., example="2026-02-10")
    end_date: date = Field(..., example="2026-02-14")
    flow: FlowLevel = Field(..., example=FlowLevel.medium)


class CycleCreate(CycleBase):
    user_id: int = Field(..., example=1)


class CycleRead(CycleBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
