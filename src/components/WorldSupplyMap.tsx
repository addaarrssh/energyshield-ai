import { useEffect, useMemo, useState } from "react"
import { geoNaturalEarth1, geoPath } from "d3-geo"
import { feature } from "topojson-client"
import { Anchor, MapPin } from "lucide-react"
import type { FeatureCollection, Geometry } from "geojson"
import type { NetworkData, SimulationResponse } from "../types"

interface WorldSupplyMapProps {
  network: NetworkData
  simulation: SimulationResponse
}

type CountryFeature = FeatureCollection<Geometry>["features"][number]

const width = 980
const height = 460
const indiaHub: [number, number] = [77.3, 20.6]

const maritimeWaypoints: Record<string, [number, number][]> = {
  "Nigeria": [
    [7.17, 4.43],
    [3.0, 3.0],
    [8.0, -5.0],
    [18.4, -34.4],
    [35.0, -28.0],
    [50.0, -20.0],
    [60.0, -5.0],
    [68.0, 12.0],
  ],
  "United States": [
    [-94.80, 29.27],
    [-82.0, 24.0],
    [-55.0, 10.0],
    [-25.0, 5.0],
    [3.0, 3.0],
    [18.4, -34.4],
    [50.0, -20.0],
    [60.0, -5.0],
    [68.0, 12.0],
  ],
  "Brazil": [
    [-43.60, -24.40],
    [-30.0, -28.0],
    [18.4, -34.4],
    [35.0, -28.0],
    [50.0, -20.0],
    [60.0, -5.0],
    [68.0, 12.0],
  ],
  "Guyana": [
    [-57.10, 7.40],
    [-45.0, 5.0],
    [-25.0, 0.0],
    [3.0, 3.0],
    [18.4, -34.4],
    [50.0, -20.0],
    [60.0, -5.0],
    [68.0, 12.0],
  ],
  "Russia": [
    [28.60, 60.37],
    [12.0, 57.0],
    [-5.6, 35.9],
    [20.0, 33.0],
    [32.5, 29.9],
    [35.5, 22.0],
    [43.3, 12.6],
    [52.0, 10.0],
    [63.0, 14.0],
  ],
  "Saudi Arabia (East-West bypass)": [
    [38.06, 24.09],
    [36.0, 20.0],
    [43.3, 12.6],
    [52.0, 10.0],
    [63.0, 14.0],
  ],
  "UAE (Fujairah bypass)": [
    [56.34, 25.13],
    [60.0, 22.0],
    [66.0, 20.0],
  ],
}

function point(projection: ReturnType<typeof geoNaturalEarth1>, lon: number, lat: number): [number, number] {
  const projected = projection([lon, lat])
  return projected ? [projected[0], projected[1]] : [0, 0]
}

function nauticalPath(
  projection: ReturnType<typeof geoNaturalEarth1>,
  waypoints: [number, number][],
  destination: [number, number],
): string {
  const allPoints = [...waypoints, destination]
  const projected = allPoints
    .map(([lon, lat]) => projection([lon, lat]))
    .filter((p): p is [number, number] => p !== null)

  if (projected.length < 2) {
    return ""
  }

  let d = `M ${projected[0][0]} ${projected[0][1]}`

  if (projected.length === 2) {
    const midX = (projected[0][0] + projected[1][0]) / 2
    const midY = (projected[0][1] + projected[1][1]) / 2 - 20
    d += ` Q ${midX} ${midY} ${projected[1][0]} ${projected[1][1]}`
  } else {
    for (let i = 1; i < projected.length; i++) {
      const prev = projected[i - 1]
      const curr = projected[i]
      const midX = (prev[0] + curr[0]) / 2
      const midY = (prev[1] + curr[1]) / 2
      d += ` Q ${prev[0]} ${prev[1]} ${midX} ${midY}`
    }
    const last = projected[projected.length - 1]
    d += ` L ${last[0]} ${last[1]}`
  }

  return d
}

function routeArc(
  projection: ReturnType<typeof geoNaturalEarth1>,
  start: [number, number],
  end: [number, number],
): string {
  const startPoint = projection(start)
  const endPoint = projection(end)
  if (!startPoint || !endPoint) {
    return ""
  }
  const midX = (startPoint[0] + endPoint[0]) / 2
  const midY = (startPoint[1] + endPoint[1]) / 2 - Math.max(26, Math.abs(startPoint[0] - endPoint[0]) * 0.12)
  return `M ${startPoint[0]} ${startPoint[1]} Q ${midX} ${midY} ${endPoint[0]} ${endPoint[1]}`
}

export function WorldSupplyMap({ network, simulation }: WorldSupplyMapProps) {
  const [countries, setCountries] = useState<CountryFeature[]>([])
  const projection = useMemo(() => geoNaturalEarth1().scale(168).translate([width / 2, height / 2 + 26]), [])
  const path = useMemo(() => geoPath(projection), [projection])

  useEffect(() => {
    let mounted = true
    fetch("/demo/countries-110m.json")
      .then((response) => response.json())
      .then((topology) => {
        const collection = feature(topology, topology.objects.countries) as unknown as FeatureCollection<Geometry>
        if (mounted) {
          setCountries(collection.features)
        }
      })
      .catch(() => {
        if (mounted) {
          setCountries([])
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const usedSources = new Set(
    simulation.actions
      .filter((action) => action.action_type === "reroute")
      .map((action) => action.source),
  )
  const hormuz = network.chokepoints.find((item) => item.id === "hormuz")
  const hormuzPoint = hormuz ? point(projection, hormuz.lon, hormuz.lat) : [0, 0]
  const indiaPoint = point(projection, indiaHub[0], indiaHub[1])

  return (
    <section className="panel map-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Geospatial twin</p>
          <h2>Supply routes into India</h2>
        </div>
        <div className="map-key">
          <span className="map-key__item map-key__item--risk">Disrupted flow</span>
          <span className="map-key__item map-key__item--safe">Alternative flow</span>
        </div>
      </div>

      <div className="map-canvas">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="World map showing disrupted Hormuz route and alternative cargo routes">
          <rect width={width} height={height} className="map-bg" />
          {countries.map((country, index) => (
            <path className="country" d={path(country) ?? ""} key={`${country.id ?? "country"}-${index}`} />
          ))}

          {hormuz && (
            <path
              className="route route--risk"
              d={routeArc(projection, [hormuz.lon, hormuz.lat], indiaHub)}
            />
          )}

          {network.alternative_suppliers.map((supplier) => {
            const active = usedSources.has(supplier.name)
            const supplierPoint = point(projection, supplier.lon, supplier.lat)
            const waypoints = maritimeWaypoints[supplier.name]
            const routePath = waypoints
              ? nauticalPath(projection, waypoints, indiaHub)
              : routeArc(projection, [supplier.lon, supplier.lat], indiaHub)

            return (
              <g className={active ? "supplier supplier--active" : "supplier"} key={supplier.id}>
                <path className="route route--safe" d={routePath} />
                <circle cx={supplierPoint[0]} cy={supplierPoint[1]} r={active ? 5.8 : 3.8} />
                <text x={supplierPoint[0] + 8} y={supplierPoint[1] + 4}>
                  {supplier.name.replace(" (East-West bypass)", "").replace(" (Fujairah bypass)", "")}
                </text>
              </g>
            )
          })}

          <g className="map-marker map-marker--hormuz" transform={`translate(${hormuzPoint[0]} ${hormuzPoint[1]})`}>
            <circle r="8" />
            <text x="12" y="4">Hormuz</text>
          </g>
          <g className="map-marker map-marker--india" transform={`translate(${indiaPoint[0]} ${indiaPoint[1]})`}>
            <circle r="10" />
            <text x="14" y="5">India refinery network</text>
          </g>
        </svg>
      </div>

      <div className="map-footer">
        <div>
          <Anchor size={16} />
          <span>{network.chokepoints[0]?.flow_mbd_1h25.toFixed(1)} mb/d through Hormuz</span>
        </div>
        <div>
          <MapPin size={16} />
          <span>{simulation.national_exposure_kbpd.toFixed(0)} kbpd exposed in scenario</span>
        </div>
      </div>
    </section>
  )
}
