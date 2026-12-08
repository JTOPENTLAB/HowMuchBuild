import { City, MaterialKey, rangeFor } from "./prices"

export type Finish = "basic" | "standard" | "premium"
export type Scope = "carcass" | "full"

export const PRESETS = [
  { id: "2bed", label: "2-bedroom bungalow", area: 100, floors: 1 },
  { id: "3bed", label: "3-bedroom bungalow", area: 150, floors: 1 },
  { id: "4bed", label: "4-bedroom bungalow", area: 200, floors: 1 },
  { id: "4dup", label: "4-bedroom duplex", area: 280, floors: 2 },
  { id: "5dup", label: "5-bedroom duplex", area: 360, floors: 2 },
] as const

// Local labour and fittings cost relative to Lagos.
const CITY_FACTOR: Record<City, number> = {
  Lagos: 1, Abuja: 1, "Port Harcourt": 1, Ibadan: 0.85, Kano: 0.88, Enugu: 0.88, Benin: 0.88, Other: 0.85,
}

const OTHER_WORKS: Record<Finish, [number, number]> = {
  basic: [45000, 70000], standard: [80000, 120000], premium: [160000, 250000],
}
const TILE_RANGE: Record<Finish, [number, number]> = {
  basic: [5000, 7000], standard: [7000, 12000], premium: [12000, 25000],
}

export type Line = {
  key: string
  label: string
  qty: number
  unit: string
  low: number
  high: number
  note?: string
  materialKey?: MaterialKey
  kind: "material" | "labour" | "works" | "contingency"
  live?: boolean
}

export type EstimateInput = { area: number; floors: 1 | 2; city: City; finish: Finish; scope: Scope }

// Reported market prices that replace the survey range for a material.
export type Overrides = Partial<Record<MaterialKey, [number, number]>>

export type Estimate = { lines: Line[]; low: number; high: number; mid: number; perM2: number; input: EstimateInput }

const ceil = (n: number, step = 1) => Math.ceil(n / step) * step

export function estimate(input: EstimateInput, overrides: Overrides = {}): Estimate {
  const { area, floors, city, finish, scope } = input
  const A = Math.max(30, area)
  const footprint = A / floors
  const upper = A - footprint // suspended slab area
  const lines: Line[] = []

  const mat = (key: MaterialKey, label: string, qty: number, unit: string, note?: string) => {
    const [lo, hi] = overrides[key] ?? rangeFor(key, city)
    lines.push({ key, label, qty, unit, low: qty * lo, high: qty * hi, note, materialKey: key, kind: "material", live: !!overrides[key] })
  }

  const blocks = ceil(A * (floors === 1 ? 25 : 22), 50)
  mat("block9", "9-inch blocks", ceil(blocks * 0.85, 50), "blocks", "External and load-bearing walls")
  mat("block6", "6-inch blocks", ceil(blocks * 0.15, 50), "blocks", "Internal partitions")
  mat("cement", "Cement (50kg)", ceil(A * 2.8 + upper * 1.2, 10), "bags", "Foundation, columns, mortar, plastering" + (upper ? ", decking" : ""))
  mat("rodTonne", "Iron rods", Math.round((A * 0.012 + upper * 0.03) * 10) / 10, "tonnes", "Mix of 10mm, 12mm and 16mm")
  mat("sharpSand", "Sharp sand (20t)", ceil(A / 25 + upper / 60), "trips")
  mat("granite", "Granite (30t)", Math.max(1, ceil(footprint / 100 + upper / 50)), "trips", "Foundation, columns" + (upper ? ", slab" : ""))
  const roofArea = ceil(footprint * 1.3, 5)
  mat("roofing", "Roofing sheets", roofArea, "m²", "0.55mm long-span aluminium")
  lines.push({ key: "timber", label: "Roof timber & fixings", qty: roofArea, unit: "m²", low: roofArea * 4000, high: roofArea * 5500, note: "Hardwood trusses, nails, ridge caps", kind: "material" })

  if (scope === "full") {
    const tileArea = ceil(A * 1.1, 5)
    const [tl, th] = TILE_RANGE[finish]
    lines.push({ key: "tiles", label: "Floor tiles", qty: tileArea, unit: "m²", low: tileArea * tl, high: tileArea * th, note: "Includes 10% for cuts and breakage", materialKey: "tiles", kind: "material" })
  }

  const matLow = lines.reduce((s, l) => s + l.low, 0)
  const matHigh = lines.reduce((s, l) => s + l.high, 0)
  const f = CITY_FACTOR[city]
  lines.push({ key: "labour", label: "Labour (masons, iron benders, carpenters)", qty: 1, unit: "lot", low: matLow * 0.3 * f, high: matHigh * 0.4 * f, note: "Typically 30–40% of the materials cost", kind: "labour" })

  if (scope === "full") {
    const [ol, oh] = OTHER_WORKS[finish]
    lines.push({ key: "works", label: "Doors, windows, plumbing, electrical, ceiling, paint", qty: A, unit: "m²", low: A * ol * f, high: A * oh * f, note: "Fittings and installation", kind: "works" })
  }

  const subLow = lines.reduce((s, l) => s + l.low, 0)
  const subHigh = lines.reduce((s, l) => s + l.high, 0)
  lines.push({ key: "contingency", label: "Contingency (10%)", qty: 1, unit: "lot", low: subLow * 0.1, high: subHigh * 0.1, note: "Price rises, waste and surprises", kind: "contingency" })

  const low = subLow * 1.1
  const high = subHigh * 1.1
  const mid = (low + high) / 2
  return { lines, low, high, mid, perM2: mid / A, input }
}

// Typical share of the total spent at each stage. Useful for planning when to send money.
export const STAGES = [
  { name: "Foundation", share: 0.15, what: "Setting out, excavation, footing, DPC" },
  { name: "Walls to lintel", share: 0.2, what: "Blockwork, columns, lintel" + "" },
  { name: "Roofing", share: 0.15, what: "Trusses, roofing sheets, fascia" },
  { name: "Plumbing & electrical", share: 0.15, what: "Piping, wiring, fittings" },
  { name: "Finishing", share: 0.35, what: "Plastering, tiles, ceiling, doors, windows, paint" },
]
