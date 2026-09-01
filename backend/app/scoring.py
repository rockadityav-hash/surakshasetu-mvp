from dataclasses import asdict, dataclass
from typing import Mapping


def clamp(value: float) -> float:
    return round(max(0.0, min(100.0, float(value))), 2)


def classify_risk(score: float) -> str:
    if score >= 75:
        return "Very High"
    if score >= 50:
        return "High"
    if score >= 25:
        return "Moderate"
    return "Low"


@dataclass(frozen=True)
class ScoreResult:
    score: float
    classification: str
    contributions: dict[str, float]
    official_verification_required: bool = True

    def to_dict(self) -> dict:
        return asdict(self)


STATIC_WEIGHTS = {
    "hazard": 0.40,
    "exposure": 0.25,
    "vulnerability": 0.20,
    "access_weakness": 0.15,
}

PRIORITY_WEIGHTS = {
    "active_warning": 0.25,
    "observed_danger": 0.25,
    "household_vulnerability": 0.20,
    "building_weakness": 0.15,
    "isolation": 0.15,
}


def weighted_score(inputs: Mapping[str, float], weights: Mapping[str, float]) -> ScoreResult:
    missing = set(weights) - set(inputs)
    if missing:
        raise ValueError(f"Missing score inputs: {', '.join(sorted(missing))}")
    contributions = {key: round(clamp(inputs[key]) * weight, 2) for key, weight in weights.items()}
    score = clamp(sum(contributions.values()))
    return ScoreResult(score, classify_risk(score), contributions)


def calculate_static_risk(hazard: float, exposure: float, vulnerability: float, access_weakness: float) -> ScoreResult:
    """Explainable 0–100 static risk using district-configurable default weights."""
    return weighted_score(locals(), STATIC_WEIGHTS)


def calculate_immediate_priority(active_warning: float, observed_danger: float, household_vulnerability: float, building_weakness: float, isolation: float) -> ScoreResult:
    """Immediate official-review priority; never an automatic evacuation instruction."""
    return weighted_score(locals(), PRIORITY_WEIGHTS)
