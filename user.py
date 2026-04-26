from datetime import datetime

from pydantic import BaseModel, Field


class UserBase(BaseModel):
    name: str = Field(..., example="Jane Doe")


class UserCreate(UserBase):
    pass


class UserRead(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
