from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class StaticRiskInput(BaseModel):
    hazard: float = Field(ge=0, le=100)
    exposure: float = Field(ge=0, le=100)
    vulnerability: float = Field(ge=0, le=100)
    access_weakness: float = Field(ge=0, le=100)


class PriorityInput(BaseModel):
    active_warning: float = Field(ge=0, le=100)
    observed_danger: float = Field(ge=0, le=100)
    household_vulnerability: float = Field(ge=0, le=100)
    building_weakness: float = Field(ge=0, le=100)
    isolation: float = Field(ge=0, le=100)


class CapacityInput(BaseModel):
    housing: int = Field(ge=0)
    water: int = Field(ge=0)
    sanitation: int = Field(ge=0)
    health: int = Field(ge=0)
    school: int = Field(ge=0)
    road_access: int = Field(ge=0)
    current_population: int = Field(default=0, ge=0)
    allocated_relocatees: int = Field(default=0, ge=0)
    legally_available: bool = True


class RedZoneRiskInput(BaseModel):
    hazard: float = Field(ge=0, le=100)
    human_exposure: float = Field(ge=0, le=100)
    evacuation_vulnerability: float = Field(ge=0, le=100)
    critical_infrastructure: float = Field(ge=0, le=100)
    economic_assets: float = Field(ge=0, le=100)


class ConfidenceInput(BaseModel):
    source_reliability: float = Field(ge=0, le=100)
    recency: float = Field(ge=0, le=100)
    completeness: float = Field(ge=0, le=100)
    cross_source_agreement: float = Field(ge=0, le=100)
    field_verification: float = Field(ge=0, le=100)


class RiskWeightsInput(BaseModel):
    hazard: float = Field(ge=0, le=1)
    human_exposure: float = Field(ge=0, le=1)
    evacuation_vulnerability: float = Field(ge=0, le=1)
    critical_infrastructure: float = Field(ge=0, le=1)
    economic_assets: float = Field(ge=0, le=1)

    @model_validator(mode="after")
    def total_is_one(self):
        if abs(sum(self.model_dump().values()) - 1.0) > 0.0001:
            raise ValueError("weights must add up to 1.0")
        return self


class Coordinate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class RouteInput(BaseModel):
    origin: Coordinate
    destination: Coordinate
    travel_mode: Literal["DRIVE", "WALK", "BICYCLE", "TWO_WHEELER"] = "DRIVE"
    compute_alternatives: bool = True


class FieldSurveyInput(BaseModel):
    state: str = Field(min_length=2, max_length=80)
    location: str = Field(min_length=2, max_length=160)
    coordinates: Coordinate
    survey_time: datetime
    officer_identifier: str = Field(min_length=3, max_length=100)
    risk_observations: str = Field(default="", max_length=4000)
    shelter_condition: Literal["usable", "limited", "unsafe", "unknown"] = "unknown"
    road_accessibility: Literal["open", "restricted", "blocked", "unknown"] = "unknown"
    affected_population: int = Field(ge=0)
    notes: str = Field(default="", max_length=4000)
    photo_references: list[str] = Field(default_factory=list, max_length=10)
    verification_status: Literal["pending", "field_checked", "verified"] = "pending"
    consent_acknowledged: bool
