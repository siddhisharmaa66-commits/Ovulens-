from __future__ import annotations

from datetime import date, datetime
from enum import Enum

from sqlalchemy import Column, Date, DateTime, Enum as SQLEnum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, relationship

from app.db import Base


class FlowLevel(str, Enum):
    light = "light"
    medium = "medium"
    heavy = "heavy"


class SymptomType(str, Enum):
    acne = "acne"
    weight_gain = "weight_gain"
    hair_fall = "hair_fall"
    hirsutism = "hirsutism"
    fatigue = "fatigue"
    mood_swings = "mood_swings"
    cramps = "cramps"
    bloating = "bloating"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = Column(Integer, primary_key=True, index=True)
    name: Mapped[str] = Column(String(length=120), nullable=False, default="Anonymous")
    created_at: Mapped[datetime] = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    cycles = relationship("Cycle", back_populates="user", cascade="all, delete-orphan")
    symptoms = relationship("Symptom", back_populates="user", cascade="all, delete-orphan")


class Cycle(Base):
    __tablename__ = "cycles"

    id: Mapped[int] = Column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    start_date: Mapped[date] = Column(Date, nullable=False, index=True)
    end_date: Mapped[date] = Column(Date, nullable=False)
    flow: Mapped[FlowLevel] = Column(
        SQLEnum(FlowLevel, name="flow_level", native_enum=False, validate_strings=True),
        nullable=False,
    )
    created_at: Mapped[datetime] = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    user = relationship("User", back_populates="cycles")


class Symptom(Base):
    __tablename__ = "symptoms"

    id: Mapped[int] = Column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    date: Mapped[date] = Column(Date, nullable=False, index=True)
    type: Mapped[SymptomType] = Column(
        SQLEnum(SymptomType, name="symptom_type", native_enum=False, validate_strings=True),
        nullable=False,
    )
    severity: Mapped[int] = Column(Integer, nullable=False)
    created_at: Mapped[datetime] = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="symptoms")
