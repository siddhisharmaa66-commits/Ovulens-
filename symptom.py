from datetime import date, datetime

from pydantic import BaseModel

VALID_SYMPTOM_TYPES = {
    'acne',
    'weight_gain',
    'hair_fall',
    'hirsutism',
    'fatigue',
    'mood_swings',
    'cramps',
    'bloating',
}


class SymptomBase(BaseModel):
    date: date
    type: str
    severity: int


class SymptomCreate(SymptomBase):
    user_id: int


class SymptomRead(SymptomBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True
