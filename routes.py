from datetime import date
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.config import MINIMUM_HISTORY_MONTHS
from app.db import SessionLocal
from app.models.tables import Cycle, Symptom, User
from app.schemas.analysis import AnalyzeRequest, AnalysisResult
from app.schemas.cycle import CycleCreate, CycleRead
from app.schemas.symptom import SymptomCreate, SymptomRead, VALID_SYMPTOM_TYPES
from app.schemas.user import UserCreate, UserRead
from app.services.analysis import analyze_user_history

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/users", response_model=UserRead)
def create_user(user_create: UserCreate, db: Session = Depends(get_db)) -> User:
    new_user = User(name=user_create.name)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.get("/users", response_model=List[UserRead])
def list_users(db: Session = Depends(get_db)) -> List[User]:
    return db.query(User).all()


@router.post("/add-cycle", response_model=CycleRead)
def add_cycle(cycle_create: CycleCreate, db: Session = Depends(get_db)) -> Cycle:
    user = db.query(User).filter(User.id == cycle_create.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if cycle_create.end_date < cycle_create.start_date:
        raise HTTPException(status_code=400, detail="End date must be after start date")

    new_cycle = Cycle(
        user_id=cycle_create.user_id,
        start_date=cycle_create.start_date,
        end_date=cycle_create.end_date,
        flow=cycle_create.flow,
    )
    db.add(new_cycle)
    db.commit()
    db.refresh(new_cycle)
    return new_cycle


@router.post("/add-symptom", response_model=SymptomRead)
def add_symptom(symptom_create: SymptomCreate, db: Session = Depends(get_db)) -> Symptom:
    user = db.query(User).filter(User.id == symptom_create.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if symptom_create.type not in VALID_SYMPTOM_TYPES:
        raise HTTPException(status_code=400, detail="Invalid symptom type")

    new_symptom = Symptom(
        user_id=symptom_create.user_id,
        date=symptom_create.date,
        type=symptom_create.type,
        severity=symptom_create.severity,
    )
    db.add(new_symptom)
    db.commit()
    db.refresh(new_symptom)
    return new_symptom


@router.delete("/delete-last-cycle")
def delete_last_cycle(user_id: int = Query(...), db: Session = Depends(get_db)) -> dict:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    last_cycle = (
        db.query(Cycle)
        .filter(Cycle.user_id == user_id)
        .order_by(Cycle.start_date.desc())
        .first()
    )
    if not last_cycle:
        raise HTTPException(status_code=404, detail="No cycles found for this user")

    db.delete(last_cycle)
    db.commit()
    return {"detail": "Last cycle deleted", "cycle_id": last_cycle.id}


@router.delete("/cycle/{cycle_id}")
def delete_cycle(cycle_id: int, db: Session = Depends(get_db)) -> dict:
    cycle = db.query(Cycle).filter(Cycle.id == cycle_id).first()
    if not cycle:
        raise HTTPException(status_code=404, detail="Cycle not found")

    db.delete(cycle)
    db.commit()
    return {"detail": "Cycle deleted", "cycle_id": cycle_id}


@router.get("/get-cycles")
def get_cycles(user_id: int = Query(...), db: Session = Depends(get_db)) -> dict:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    cycles = db.query(Cycle).filter(Cycle.user_id == user_id).order_by(Cycle.start_date).all()
    symptoms = db.query(Symptom).filter(Symptom.user_id == user_id).order_by(Symptom.date).all()
    return {
        "user": {"id": user.id, "name": user.name},
        "cycles": [
            {
                "id": cycle.id,
                "start_date": cycle.start_date.isoformat(),
                "end_date": cycle.end_date.isoformat(),
                "flow": cycle.flow.value,
            }
            for cycle in cycles
        ],
        "symptoms": [
            {
                "id": symptom.id,
                "date": symptom.date.isoformat(),
                "type": symptom.type.value,
                "severity": symptom.severity,
            }
            for symptom in symptoms
        ],
    }


@router.post("/analyze", response_model=AnalysisResult)
def analyze(request: AnalyzeRequest, db: Session = Depends(get_db)) -> dict:
    user_id = request.user_id
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    cycles = db.query(Cycle).filter(Cycle.user_id == user_id).order_by(Cycle.start_date).all()
    symptoms = db.query(Symptom).filter(Symptom.user_id == user_id).order_by(Symptom.date).all()

    if len(cycles) < 2:
        raise HTTPException(
            status_code=400,
            detail="At least 12 months of cycle history is required for meaningful analysis.",
        )

    first_date = cycles[0].start_date
    last_date = cycles[-1].start_date
    days_of_history = (last_date - first_date).days
    if days_of_history < MINIMUM_HISTORY_MONTHS * 30:
        raise HTTPException(
            status_code=400,
            detail=f"User needs at least {MINIMUM_HISTORY_MONTHS} months of cycle history for analysis.",
        )

    return analyze_user_history(cycles, symptoms)
