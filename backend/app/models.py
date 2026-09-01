from pydantic import BaseModel, Field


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
