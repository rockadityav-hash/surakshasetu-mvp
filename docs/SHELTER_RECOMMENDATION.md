# Calamity-aware shelter identification

SurakshaSetu screens shelters using non-satellite evidence. It is a decision-support workflow, not an automatic evacuation system.

## Decision flow

1. Select the calamity and the number of people who need accommodation.
2. Apply hard safety gates. A closed shelter, unsafe route, insufficient capacity, failed structural audit, unsafe hazard location, or missing critical evidence cannot receive a rank.
3. Score only eligible shelters: disaster safety 45%, route/access 20%, usable capacity 15%, essential services 15%, and distance 5%.
4. Return the rank, factor scores, reasons, blockers, missing evidence, and confidence.
5. Require an authorised officer to verify dated records and field conditions before using the result.

Being on higher ground is not enough for a flood. The ground must be above the recorded planning flood level and outside the recorded floodplain, while the slope, route, structure, capacity, and basic services must also be safe.

## Non-satellite evidence

| Check | Expected evidence | Example authority |
|---|---|---|
| Ground and flood levels | Total-station/DGPS survey, benchmarked reduced levels, design or historical flood level | State Irrigation/Flood Control department, Central Water Commission, authorised land survey |
| Floodplain status and drainage | Notified floodplain map, municipal/drainage inspection, waterlogging record | CWC, State/UT nodal agency, ULB or Panchayat |
| Slope and landslide safety | Susceptibility/inventory record plus site-specific geological or geotechnical check | Geological Survey of India, State geology department |
| Route safety | Dated road/bridge status and field verification | PWD, district control room, authorised field team |
| Structural safety | Signed structural audit and applicable BIS-code compliance | Competent government/empanelled structural engineer |
| Capacity and services | Usable capacity, WASH, power, ventilation, medical access, current occupancy | District shelter register, local body, IDRN/resource inventory, field audit |

Useful official references:

- [NDMA National Guidelines for Temporary Shelters](https://nidm.gov.in/PDF/pubs/NDMA/24.pdf)
- [Central Water Commission](https://cwc.gov.in/)
- [GSI Bhusanket landslide hazard portal](https://bhusanket.gsi.gov.in/LS_hazard.html)
- [India Disaster Resource Network](https://idrn.nidm.gov.in/About/Index)

## Fail-safe behaviour

- `eligible`: all required checks are present and no hard safety rule failed.
- `verification_required`: a critical record is missing or land status is not verified; the site remains unranked.
- `rejected`: at least one hard safety rule failed; the site remains unranked.

The local interface currently uses clearly labelled synthetic measurements so the workflow can be demonstrated. Those values must be replaced with authorised, dated records before operational use.
