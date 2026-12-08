// Client for the timestamped price board (crowd/vendor/agent reports).
// Requests go through /api/market/* which netlify.toml proxies to the price-board service.
import { City, MaterialKey } from "./prices"

export const MARKET_API = "/api/market"

export type BoardMaterial = { id: number; name: string; category: string; unit: string }
export type BoardMarket = { id: number; name: string; city: string; state: string }
export type LatestRow = {
  material_id: number; material: string; unit: string
  market_id: number; market: string; city: string; state: string
  price: number; change_pct: number | null; observed_at: string; age_hours: number; stale: boolean
}
export type SummaryRow = {
  material_id: number; material: string; unit: string
  national: { median: number; min: number; max: number; markets: number; cheapest_market: string }
}
export type HistoryRow = { observed_at: string; price: number; market_id: number; market: string; city: string; state: string; source: string; vendor?: string }

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${MARKET_API}${path}`, opts)
  const body = res.headers.get("content-type")?.includes("json") ? await res.json() : await res.text()
  if (!res.ok) throw new Error((body as any)?.error || (res.status === 429 ? "Too many requests. Wait a minute and try again." : res.statusText))
  return body as T
}

// City in the estimator → state used by the price board.
export const CITY_STATE: Partial<Record<City, string>> = {
  Lagos: "Lagos", Abuja: "FCT", "Port Harcourt": "Rivers", Ibadan: "Oyo", Kano: "Kano", Benin: "Edo",
}

// Price-board material names → estimator material keys (same unit only).
const MATCH: [RegExp, MaterialKey][] = [
  [/cement/i, "cement"],
  [/block 9/i, "block9"],
  [/block 6/i, "block6"],
  [/iron rod 12/i, "rod12"],
  [/iron rod 16/i, "rod16"],
  [/sharp sand/i, "sharpSand"],
  [/granite/i, "granite"],
]

export type Live = { median: number; min: number; max: number; markets: number }

// Reported price ranges per estimator material for a city (all cement brands merged).
export async function liveRanges(city: City): Promise<Partial<Record<MaterialKey, Live>>> {
  const state = CITY_STATE[city]
  if (!state) return {}
  const s = await api<{ materials: SummaryRow[] }>(`/prices/summary?state=${encodeURIComponent(state)}`)
  const out: Partial<Record<MaterialKey, Live>> = {}
  for (const m of s.materials ?? []) {
    const key = MATCH.find(([re]) => re.test(m.material))?.[1]
    if (!key || !m.national) continue
    const prev = out[key]
    out[key] = prev
      ? { median: (prev.median + m.national.median) / 2, min: Math.min(prev.min, m.national.min), max: Math.max(prev.max, m.national.max), markets: Math.max(prev.markets, m.national.markets) }
      : { ...m.national }
  }
  return out
}

export const agoText = (hours: number) =>
  hours < 1 ? `${Math.max(1, Math.round(hours * 60))} min ago` : hours < 48 ? `${Math.round(hours)} h ago` : `${Math.round(hours / 24)} days ago`

export const watTime = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) + " WAT"

// Turn reported prices into a cost range (at least ±5% around the median).
export function toRange(l: Live): [number, number] {
  return [Math.min(l.min, l.median * 0.95), Math.max(l.max, l.median * 1.05)]
}
