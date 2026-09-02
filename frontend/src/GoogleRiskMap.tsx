import { useEffect, useMemo, useRef, useState } from 'react'
import type { Shelter, Village } from './data'
import { useI18n } from './i18n'

declare global {
  interface Window { google?: any; __surakshaMapsReady?: () => void }
}

let mapsPromise: Promise<any> | null = null

function loadGoogleMaps(apiKey: string) {
  if (window.google?.maps) return Promise.resolve(window.google.maps)
  if (mapsPromise) return mapsPromise
  mapsPromise = new Promise((resolve, reject) => {
    window.__surakshaMapsReady = () => resolve(window.google.maps)
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&libraries=marker,geometry&callback=__surakshaMapsReady`
    script.async = true
    script.defer = true
    script.onerror = () => reject(new Error('Google Maps could not be loaded'))
    document.head.appendChild(script)
  })
  return mapsPromise
}

const riskColour = (score: number) => score >= 75 ? '#ba3434' : score >= 50 ? '#d87532' : score >= 25 ? '#c49a2f' : '#2e7d59'
const DEFAULT_LAYERS = { risk: true, habitations: true, shelters: true }
const EMPTY_ROUTES: string[] = []

export default function GoogleRiskMap({ locations, shelters, selectedName, onSelect, className = '', visibleLayers = DEFAULT_LAYERS, routePolylines = EMPTY_ROUTES }: { locations: Village[]; shelters: Shelter[]; selectedName?: string; onSelect: (name: string) => void; className?: string; visibleLayers?: { risk?: boolean; habitations?: boolean; shelters?: boolean }; routePolylines?: string[] }) {
  const { t } = useI18n()
  const host = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const markerRef = useRef<Map<string, any>>(new Map())
  const onSelectRef = useRef(onSelect)
  const [mode, setMode] = useState<'loading' | 'google' | 'fallback' | 'error'>(() => import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? 'loading' : 'fallback')
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined

  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])

  useEffect(() => {
    if (!apiKey || !host.current || locations.length === 0) return
    let disposed = false
    loadGoogleMaps(apiKey).then((maps) => {
      if (disposed || !host.current) return
      const center = { lat: locations.reduce((sum, item) => sum + item.lat, 0) / locations.length, lng: locations.reduce((sum, item) => sum + item.lng, 0) / locations.length }
      const map = new maps.Map(host.current, { center, zoom: 10, mapTypeControl: false, streetViewControl: false, fullscreenControl: true, zoomControl: true, gestureHandling: 'greedy' })
      const bounds = new maps.LatLngBounds()
      const info = new maps.InfoWindow()
      markerRef.current.clear()
      locations.forEach((location) => {
        const position = { lat: location.lat, lng: location.lng }
        bounds.extend(position)
        if (visibleLayers.risk) new maps.Circle({ map, center: position, radius: 1700 + location.score * 12, fillColor: riskColour(location.score), fillOpacity: .18, strokeColor: riskColour(location.score), strokeOpacity: .75, strokeWeight: 1.5 })
        const marker = new maps.Marker({ map: visibleLayers.habitations ? map : null, position, title: location.name, label: { text: String(location.score), color: '#ffffff', fontSize: '10px', fontWeight: '700' }, icon: { path: maps.SymbolPath.CIRCLE, scale: selectedName === location.name ? 16 : 13, fillColor: riskColour(location.score), fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 2 } })
        marker.addListener('click', () => { onSelectRef.current(location.name); info.setContent(`<div style="font:13px Arial;min-width:170px"><strong>${location.name}</strong><br>${location.district}<br><span style="color:${riskColour(location.score)};font-weight:700">${location.priority} · ${location.score}/100</span></div>`); info.open({ map, anchor: marker }) })
        markerRef.current.set(location.name, marker)
      })
      if (visibleLayers.shelters) shelters.filter(shelter => shelter.status !== 'Closed').forEach((shelter) => new maps.Marker({ map, position: { lat: shelter.lat, lng: shelter.lng }, title: shelter.name, label: { text: 'S', color: '#ffffff', fontSize: '10px', fontWeight: '800' }, icon: { path: maps.SymbolPath.BACKWARD_CLOSED_ARROW, scale: 5, fillColor: '#17705f', fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 1.5 } }))
      routePolylines.forEach((encoded, index) => new maps.Polyline({ map, path: maps.geometry.encoding.decodePath(encoded), strokeColor: index === 0 ? '#155f91' : '#7d8790', strokeOpacity: index === 0 ? .95 : .7, strokeWeight: index === 0 ? 6 : 4, zIndex: 20 - index }))
      map.fitBounds(bounds, 45)
      mapRef.current = map
      setMode('google')
    }).catch(() => setMode('error'))
    return () => { disposed = true }
  }, [apiKey, locations, shelters, visibleLayers, routePolylines])

  useEffect(() => {
    if (!selectedName || !mapRef.current) return
    const location = locations.find(item => item.name === selectedName)
    if (!location) return
    mapRef.current.panTo({ lat: location.lat, lng: location.lng })
    mapRef.current.setZoom(13)
  }, [selectedName, locations])

  const projected = useMemo(() => {
    if (!locations.length) return []
    const lats = locations.map(item => item.lat); const lngs = locations.map(item => item.lng)
    const minLat = Math.min(...lats) - .015; const maxLat = Math.max(...lats) + .015; const minLng = Math.min(...lngs) - .02; const maxLng = Math.max(...lngs) + .02
    return locations.map(item => ({ ...item, x: 6 + ((item.lng - minLng) / (maxLng - minLng)) * 88, y: 94 - ((item.lat - minLat) / (maxLat - minLat)) * 88 }))
  }, [locations])

  return <div className={`google-map-shell ${className}`}>
    <div ref={host} className={`google-map-host ${mode === 'google' ? 'visible' : ''}`} />
    {mode !== 'google' && <div className="coordinate-map" role="img" aria-label={t('Coordinate-based map preview')}>
      <div className="coordinate-grid" />
      {visibleLayers.habitations && projected.map(location => <button key={location.name} className={`coordinate-marker ${selectedName === location.name ? 'selected' : ''}`} style={{ left: `${location.x}%`, top: `${location.y}%`, background: riskColour(location.score) }} onClick={() => onSelect(location.name)} aria-label={`${location.name} ${location.score}`}><span>{location.score}</span><em>{location.name}</em></button>)}
      {visibleLayers.shelters && shelters.filter(shelter => shelter.status !== 'Closed').map(shelter => {
        const lats = locations.map(item => item.lat); const lngs = locations.map(item => item.lng); const minLat = Math.min(...lats) - .015; const maxLat = Math.max(...lats) + .015; const minLng = Math.min(...lngs) - .02; const maxLng = Math.max(...lngs) + .02
        const x = 6 + ((shelter.lng - minLng) / (maxLng - minLng)) * 88; const y = 94 - ((shelter.lat - minLat) / (maxLat - minLat)) * 88
        return <span key={shelter.id} className="coordinate-shelter" style={{ left: `${x}%`, top: `${y}%` }} title={shelter.name}>S</span>
      })}
      {!visibleLayers.habitations && !visibleLayers.risk && !visibleLayers.shelters && <div className="map-empty-state"><strong>{t('No visible data layers')}</strong><span>{t('Turn on a layer from the Layers panel.')}</span></div>}
      <div className="map-mode-note">{mode === 'loading' ? t('Loading Google Maps') : mode === 'error' ? t('Google Maps unavailable — coordinate preview shown') : t('Coordinate preview · Configure Google Maps key for interactive basemap')}</div>
    </div>}
  </div>
}
