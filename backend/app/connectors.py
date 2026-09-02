from dataclasses import asdict, dataclass
from datetime import datetime, timezone


@dataclass(frozen=True)
class ConnectorStatus:
    id: str
    organisation: str
    dataset: str
    adapter_type: str
    status: str
    label: str
    state_scope: str
    update_frequency: str
    source_url: str
    last_checked: str


def connector_catalogue() -> list[dict]:
    checked = datetime.now(timezone.utc).isoformat()
    rows = [
        ConnectorStatus("ndma-sachet", "NDMA", "SACHET CAP alerts", "CAP/API", "not_configured", "Reference connector", "India", "event-driven", "https://sachet.ndma.gov.in/", checked),
        ConnectorStatus("imd", "India Meteorological Department", "Warnings and nowcasts", "authorised API", "not_configured", "Reference connector", "India", "15 minutes", "https://mausam.imd.gov.in/", checked),
        ConnectorStatus("cwc", "Central Water Commission", "Flood forecasts", "authorised feed", "not_configured", "Reference connector", "India", "15 minutes", "https://ffs.india-water.gov.in/", checked),
        ConnectorStatus("bhuvan", "ISRO Bhuvan", "Administrative and thematic layers", "WMS/WFS", "not_configured", "Reference connector", "India", "source-defined", "https://bhuvan.nrsc.gov.in/", checked),
        ConnectorStatus("incois", "INCOIS", "Ocean hazard advisories", "authorised feed", "not_configured", "Reference connector", "Coastal states", "event-driven", "https://incois.gov.in/", checked),
        ConnectorStatus("demo-rudraprayag", "SurakshaSetu", "Synthetic Rudraprayag demonstration", "bundled JSON", "available", "Demonstration data", "Uttarakhand", "static snapshot", "local://sample-data", checked),
    ]
    return [asdict(row) for row in rows]


def demo_import_jobs(state: str | None = None) -> list[dict]:
    if state and state != "Uttarakhand":
        return []
    return [
        {"id": "job-demo-003", "source": "Government shelters Q2", "state": "Uttarakhand", "dataset": "shelters", "status": "completed", "started_at": "2026-09-01T08:10:00+05:30", "finished_at": "2026-09-01T08:10:03+05:30", "imported": 12, "updated": 0, "failed": 0, "error": None, "synthetic": True},
        {"id": "job-demo-002", "source": "PMGSY road status", "state": "Uttarakhand", "dataset": "roads", "status": "needs_review", "started_at": "2026-09-01T08:05:00+05:30", "finished_at": "2026-09-01T08:05:07+05:30", "imported": 421, "updated": 17, "failed": 2, "error": "Two demonstration geometries require manual review.", "synthetic": True},
        {"id": "job-demo-001", "source": "GP population update", "state": "Uttarakhand", "dataset": "population", "status": "completed", "started_at": "2026-09-01T08:00:00+05:30", "finished_at": "2026-09-01T08:00:05+05:30", "imported": 1284, "updated": 0, "failed": 0, "error": None, "synthetic": True},
    ]
