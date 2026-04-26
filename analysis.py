from datetime import date, timedelta
from typing import Dict, List

import numpy as np

from app.models.tables import Cycle, Symptom


def sort_cycles_by_start(cycles: List[Cycle]) -> List[Cycle]:
    return sorted(cycles, key=lambda cycle: cycle.start_date)


def compute_cycle_lengths(cycles: List[Cycle]) -> List[int]:
    sorted_cycles = sort_cycles_by_start(cycles)
    return [
        int((sorted_cycles[i].start_date - sorted_cycles[i - 1].start_date).days)
        for i in range(1, len(sorted_cycles))
    ]


def compute_symptom_frequency(symptoms: List[Symptom]) -> Dict[str, int]:
    result: Dict[str, int] = {}
    for symptom in symptoms:
        key = symptom.type.value
        result[key] = result.get(key, 0) + 1
    return result


def predict_next_cycle_length(cycle_lengths: List[int]) -> int:
    if not cycle_lengths:
        return 28
    if len(cycle_lengths) == 1:
        return cycle_lengths[-1]
    if len(cycle_lengths) == 2:
        return int(round(0.6 * cycle_lengths[-1] + 0.4 * cycle_lengths[-2]))

    last = cycle_lengths[-1]
    prev = cycle_lengths[-2]
    older = cycle_lengths[-3]
    predicted = 0.5 * last + 0.3 * prev + 0.2 * older
    return int(round(predicted))


def compute_risk_score(
    avg_cycle_length: float,
    variation: int,
    skipped_cycles: int,
    symptom_count: int,
) -> int:
    score = 0
    if avg_cycle_length > 35:
        score += 30
    if variation > 10:
        score += 25
    if skipped_cycles > 0:
        score += 30
    if symptom_count > 0:
        score += 15
    return min(score, 100)


def compute_hormone_imbalance_score(
    avg_cycle_length: float,
    variation: int,
    skipped_cycles: int,
    symptoms: Dict[str, int],
) -> int:
    score = 0
    if avg_cycle_length > 35 or avg_cycle_length < 23:
        score += 25
    elif avg_cycle_length > 30 or avg_cycle_length < 25:
        score += 10

    if variation > 10:
        score += 25
    elif variation > 5:
        score += 10

    if skipped_cycles > 0:
        score += 20

    hormone_symptoms = ['acne', 'hirsutism', 'hair_fall', 'weight_gain']
    for symptom in hormone_symptoms:
        if symptoms.get(symptom, 0) > 0:
            score += 10

    if sum(symptoms.values()) > 4:
        score += 10

    return min(score, 100)


def risk_level(score: int) -> str:
    if score > 60:
        return "High"
    if score > 30:
        return "Medium"
    return "Low"


def detect_skipped_cycles(cycle_lengths: List[int]) -> int:
    return sum(1 for gap in cycle_lengths if gap >= 60)


def evaluate_prediction_backtest(cycle_lengths: List[int]) -> Dict[str, float]:
    if len(cycle_lengths) < 4:
        return {
            "mae": 0.0,
            "rmse": 0.0,
            "mape": 0.0,
            "backtest_samples": 0,
        }

    errors: List[float] = []
    percentage_errors: List[float] = []
    for idx in range(3, len(cycle_lengths)):
        predicted = int(round(
            0.5 * cycle_lengths[idx - 1]
            + 0.3 * cycle_lengths[idx - 2]
            + 0.2 * cycle_lengths[idx - 3]
        ))
        actual = cycle_lengths[idx]
        error = abs(predicted - actual)
        errors.append(error)
        if actual > 0:
            percentage_errors.append(error / actual)

    mae = float(np.mean(errors))
    rmse = float(np.sqrt(np.mean(np.square(errors))))
    mape = float(np.mean(percentage_errors)) * 100 if percentage_errors else 0.0

    return {
        "mae": round(mae, 1),
        "rmse": round(rmse, 1),
        "mape": round(mape, 1),
        "backtest_samples": len(errors),
    }


def generate_smart_reminder(
    predicted_date: date,
    score: int,
    variation: int,
    symptom_types: int,
) -> str:
    days_until = (predicted_date - date.today()).days
    if score > 60:
        return (
            "High risk detected. Keep logging symptoms daily and consider speaking with a healthcare provider "
            "if symptoms persist."
        )
    if score > 30:
        return (
            "Monitor your symptoms closely and revisit the analysis after your next cycle. "
            "A reminder 2-3 days before the predicted date can help you prepare."
        )
    if days_until <= 7:
        return "Your next period is coming soon — set a reminder for 2-3 days before the predicted date."
    if symptom_types > 0:
        return "You have recorded symptoms. Keep tracking mood and flow to maintain a stronger dataset."
    return "Continue logging all cycles and symptoms. The app will refine insights as more history is recorded."


def analyze_user_history(cycles: List[Cycle], symptoms: List[Symptom]) -> Dict[str, object]:
    cycle_lengths = compute_cycle_lengths(cycles)
    if cycle_lengths:
        avg_cycle = float(np.mean(cycle_lengths))
        std_dev = float(np.std(cycle_lengths, ddof=0))
        variation = int(max(cycle_lengths) - min(cycle_lengths))
        last_three_gaps = cycle_lengths[-3:]
        skipped_cycles = detect_skipped_cycles(cycle_lengths)
    else:
        avg_cycle = 0.0
        std_dev = 0.0
        variation = 0
        last_three_gaps = []
        skipped_cycles = 0

    symptom_frequency = compute_symptom_frequency(symptoms)
    predicted_length = predict_next_cycle_length(cycle_lengths)
    predicted_start_date: date = cycles[-1].start_date + timedelta(days=predicted_length) if cycles else date.today()
    evaluation = evaluate_prediction_backtest(cycle_lengths)

    pcod_score = compute_risk_score(avg_cycle, variation, skipped_cycles, sum(symptom_frequency.values()))
    pcod_level = risk_level(pcod_score)
    hormone_score = compute_hormone_imbalance_score(avg_cycle, variation, skipped_cycles, symptom_frequency)
    hormone_level = risk_level(hormone_score)
    smart_reminder = generate_smart_reminder(
        predicted_start_date,
        pcod_score,
        variation,
        len(symptom_frequency),
    )

    return {
        "cycle_lengths": cycle_lengths,
        "average_cycle_length": round(avg_cycle, 1),
        "std_deviation": round(std_dev, 1),
        "variation": variation,
        "last_3_cycle_gaps": last_three_gaps,
        "symptom_frequency": symptom_frequency,
        "predicted_cycle_length": predicted_length,
        "predicted_next_period_date": predicted_start_date.isoformat(),
        "smart_reminder": smart_reminder,
        "model_type": "Temporal Cycle Regression Model",
        "model_formula": "Weighted moving average of recent cycle lengths",
        "prediction_evaluation": evaluation,
        "hormone_imbalance_score": hormone_score,
        "hormone_risk_level": hormone_level,
        "pcod_risk_score": pcod_score,
        "risk_level": pcod_level,
        "risk_disclaimer": "This is an estimate and not a medical diagnosis.",
    }
