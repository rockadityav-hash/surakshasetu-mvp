import os

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .capacity import calculate_capacity
from .models import CapacityInput, PriorityInput, StaticRiskInput
from .sample_data import ALERTS, DATA_SOURCES, VILLAGES
from .scoring import calculate_immediate_priority, calculate_static_risk

app = FastAPI(
    title="SurakshaSetu API",
    version="1.0.0",
    description="Explainable hazard, capacity and official-review prioritisation API. Outputs are decision support only.",
)
app.add_middleware(CORSMiddleware, allow_origins=[origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


def demo_role(x_demo_role: str = Header(default="district_officer")) -> str:
    allowed = {"public", "field_surveyor", "district_officer", "data_manager", "administrator"}
    if x_demo_role not in allowed:
        raise HTTPException(status_code=403, detail="Unknown demo role")
    return x_demo_role


@app.get("/health")
def health() -> dict:
    return {"status":"ok","service":"surakshasetu-api","synthetic_data":True}


@app.get("/api/v1/dashboard")
def dashboard(_: str = Depends(demo_role)) -> dict:
    return {"district":"Rudraprayag","state":"Uttarakhand","synthetic_data":True,"population_exposed":18420,"high_very_high_habitations":8,"critical_cases":4,"shelter_spaces":2760,"data_confidence":87,"alerts":ALERTS,"official_verification_required":True}


@app.get("/api/v1/villages")
def list_villages(_: str = Depends(demo_role)) -> dict:
    return {"items":VILLAGES,"count":len(VILLAGES),"synthetic_data":True}


@app.get("/api/v1/villages/{lgd_code}")
def get_village(lgd_code: str, _: str = Depends(demo_role)) -> dict:
    village = next((item for item in VILLAGES if item["lgd_code"] == lgd_code), None)
    if not village:
        raise HTTPException(status_code=404, detail="Village not found")
    return {**village,"source_lineage":DATA_SOURCES,"official_verification_required":True}


@app.get("/api/v1/alerts")
def alerts(_: str = Depends(demo_role)) -> dict:
    return {"items":[item for item in ALERTS if item["is_active"]],"expired_alerts_excluded":True}


@app.get("/api/v1/data-sources")
def data_sources(_: str = Depends(demo_role)) -> dict:
    return {"items":DATA_SOURCES,"count":len(DATA_SOURCES)}


@app.post("/api/v1/scoring/static-risk")
def static_risk(payload: StaticRiskInput, _: str = Depends(demo_role)) -> dict:
    return calculate_static_risk(**payload.model_dump()).to_dict()


@app.post("/api/v1/scoring/immediate-priority")
def immediate_priority(payload: PriorityInput, _: str = Depends(demo_role)) -> dict:
    result = calculate_immediate_priority(**payload.model_dump()).to_dict()
    result["notice"] = "Official verification required. This is not an evacuation order."
    return result


@app.post("/api/v1/capacity")
def capacity(payload: CapacityInput, _: str = Depends(demo_role)) -> dict:
    values = payload.model_dump()
    current = values.pop("current_population")
    allocated = values.pop("allocated_relocatees")
    legal = values.pop("legally_available")
    return calculate_capacity(values, current, allocated, legal).to_dict()
