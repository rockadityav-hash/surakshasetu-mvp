import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Shelter, Village } from './data'
import { useI18n } from './i18n'

const riskColour = (score: number) => score >= 75 ? '#ba3434' : score >= 50 ? '#d87532' : score >= 25 ? '#c49a2f' : '#2e7d59'
const DEFAULT_LAYERS = { risk: true, habitations: true, shelters: true }
const EMPTY_ROUTES: string[] = []

function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = []
  let index = 0; let latitude = 0; let longitude = 0
  while (index < encoded.length) {
    let result = 0; let shift = 0; let byte: number
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5 } while (byte >= 0x20)
    latitude += result & 1 ? ~(result >> 1) : result >> 1
    result = 0; shift = 0
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5 } while (byte >= 0x20)
    longitude += result & 1 ? ~(result >> 1) : result >> 1
    points.push([latitude / 1e5, longitude / 1e5])
  }
  return points
}

export default function GoogleRiskMap({ locations, shelters, selectedName, onSelect, className = '', visibleLayers = DEFAULT_LAYERS, routePolylines = EMPTY_ROUTES }: { locations: Village[]; shelters: Shelter[]; selectedName?: string; onSelect: (name: string) => void; className?: string; visibleLayers?: { risk?: boolean; habitations?: boolean; shelters?: boolean }; routePolylines?: string[] }) {
  const { t, text } = useI18n()
  const host = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const onSelectRef = useRef(onSelect)

  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])

  useEffect(() => {
    if (!host.current || locations.length === 0) return
    if (mapRef.current) { mapRef.current.remove(); mapRef.current = null }
    const map = L.map(host.current, { zoomControl: true, attributionControl: true, preferCanvas: true })
    mapRef.current = map
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19, crossOrigin: true }).addTo(map)
    const bounds = L.latLngBounds([])

    locations.forEach(location => {
      const position = L.latLng(location.lat, location.lng); bounds.extend(position)
      if (visibleLayers.risk && location.score > 0) {
        L.circle(position, { radius: 900 + location.score * 24, color: riskColour(location.score), weight: location.score >= 75 ? 3 : 2, opacity: .95, fillColor: riskColour(location.score), fillOpacity: location.score >= 75 ? .34 : .24, className: `risk-zone-circle risk-${location.priority.toLowerCase()}` })
          .bindTooltip(`${text(location.name)} · ${text(location.priority)} ${location.score}/100`, { sticky: true }).addTo(map)
      }
      if (visibleLayers.habitations) {
        const selected = selectedName === location.name
        L.circleMarker(position, { radius: selected ? 15 : 12, color: '#ffffff', weight: 3, fillColor: location.score > 0 ? riskColour(location.score) : '#155f91', fillOpacity: 1 })
          .bindTooltip(String(location.score > 0 ? location.score : 'i'), { permanent: true, direction: 'center', className: 'risk-score-label' })
          .bindPopup(`<div class="leaflet-profile"><strong>${text(location.name)}</strong><span>${text(location.district)}</span><b style="color:${location.score > 0 ? riskColour(location.score) : '#155f91'}">${location.score > 0 ? `${text(location.priority)} · ${location.score}/100` : t('Reference location')}</b></div>`)
          .on('click', () => onSelectRef.current(location.name)).addTo(map)
      }
    })

    if (visibleLayers.shelters) shelters.filter(shelter => shelter.status !== 'Closed').forEach(shelter => {
      const position = L.latLng(shelter.lat, shelter.lng); bounds.extend(position)
      L.marker(position, { icon: L.divIcon({ className: 'shelter-map-icon', html: '<span>S</span>', iconSize: [28,28], iconAnchor: [14,14] }) })
        .bindPopup(`<div class="leaflet-profile"><strong>${text(shelter.name)}</strong><span>${shelter.availableCapacity} ${t('spaces available')}</span><b>${text(shelter.routeSafety)} ${t('route')}</b></div>`).addTo(map)
    })

    routePolylines.forEach((encoded, index) => {
      try { L.polyline(decodePolyline(encoded), { color: index === 0 ? '#155f91' : '#687986', weight: index === 0 ? 6 : 4, opacity: index === 0 ? .95 : .7 }).addTo(map) } catch { /* Invalid geometry is ignored. */ }
    })
    if (bounds.isValid()) {
      if (locations.length === 1 && shelters.length === 0) map.setView(bounds.getCenter(), 8)
      else map.fitBounds(bounds.pad(.18), { maxZoom: 12 })
    } else map.setView([22.5, 79], 5)
    window.setTimeout(() => map.invalidateSize(), 50)
    return () => { map.remove(); if (mapRef.current === map) mapRef.current = null }
  }, [locations, shelters, selectedName, visibleLayers, routePolylines, text])

  return <div className={`google-map-shell leaflet-map-shell ${className}`}>
    <div ref={host} className="leaflet-map-host" />
    <div className="map-mode-note osm-note">{t('OpenStreetMap interactive map · no API key required')}</div>
    {visibleLayers.risk && locations.some(location => location.score > 0) && <div className="red-zone-map-note"><span />{t('Coloured circles show demonstration risk zones')}</div>}
  </div>
}
