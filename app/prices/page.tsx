"use client"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { CITIES, City, MATERIALS, PRICES_AS_OF, naira, rangeFor } from "@/lib/prices"
import { BoardMarket, BoardMaterial, HistoryRow, LatestRow, MARKET_API, SummaryRow, agoText, api, watTime } from "@/lib/market"

const COLORS = ["#f57a0b", "#2a78d6", "#0f9d6b", "#d1495b", "#7b5cd6", "#1aa3b8", "#c65a9b", "#6b7d2e"]
const num = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

function Chart({ rows }: { rows: HistoryRow[] }) {
  if (!rows.length) return <p className="text-sm text-ink-500">No history yet.</p>
  const W = 900, H = 260, L = 80, R = 16, T = 12, B = 28
  const xs = rows.map(r => +new Date(r.observed_at)), ys = rows.map(r => r.price)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  let [y0, y1] = [Math.min(...ys), Math.max(...ys)]
  const pad = (y1 - y0) * 0.1 || y0 * 0.05; y0 -= pad; y1 += pad
  const sx = (x: number) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R)
  const sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B)
  const series = new Map<number, { name: string; pts: number[][] }>()
  for (const r of rows) {
    if (!series.has(r.market_id)) series.set(r.market_id, { name: `${r.market} (${r.city})`, pts: [] })
    series.get(r.market_id)!.pts.push([sx(+new Date(r.observed_at)), sy(r.price)])
  }
  const fmt = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short" })
  const dates = x1 > x0 ? [x0, (x0 + x1) / 2, x1] : [x0]
  const list = [...series.values()]
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-3 text-xs text-ink-600">
        {list.map((s, i) => <span key={s.name} className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />{s.name}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Price history">
        {[0, 0.25, 0.5, 0.75, 1].map(f => { const t = y0 + f * (y1 - y0); return (
          <g key={f}><line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke="#e2e8f0" /><text x={L - 8} y={sy(t) + 4} textAnchor="end" fontSize="12" fill="#64748b">₦{num.format(t)}</text></g>) })}
        {dates.map((t, i) => <text key={i} x={sx(t)} y={H - 8} fontSize="12" fill="#64748b" textAnchor={(dates.length === 1 ? "start" : ["start", "middle", "end"][i]) as "start" | "middle" | "end"}>{fmt.format(new Date(t))}</text>)}
        {list.map((s, i) => s.pts.length > 1
          ? <polyline key={s.name} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="2.5" strokeLinejoin="round" points={s.pts.map(p => p.join(",")).join(" ")} />
          : <circle key={s.name} cx={s.pts[0][0]} cy={s.pts[0][1]} r="5" fill={COLORS[i % COLORS.length]} />)}
      </svg>
    </div>
  )
}

export default function PricesPage() {
  const [materials, setMaterials] = useState<BoardMaterial[]>([])
  const [markets, setMarkets] = useState<BoardMarket[]>([])
  const [f, setF] = useState({ state: "", category: "", material: "", at: "" })
  const [latest, setLatest] = useState<LatestRow[]>([])
  const [summary, setSummary] = useState<SummaryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState("")
  const [hist, setHist] = useState<{ title: string; rows: HistoryRow[] } | null>(null)
  const [guideCity, setGuideCity] = useState<City>("Lagos")

  const qs = useMemo(() => {
    const p = new URLSearchParams()
    Object.entries(f).forEach(([k, v]) => v && p.set(k, k === "at" ? new Date(v).toISOString() : v))
    return p.toString()
  }, [f])

  useEffect(() => {
    Promise.all([api<BoardMaterial[]>("/materials"), api<BoardMarket[]>("/markets")])
      .then(([m, k]) => { setMaterials(m); setMarkets(k) })
      .catch(e => setErr(e.message))
  }, [])

  useEffect(() => {
    setLoading(true)
    Promise.all([api<{ prices: LatestRow[] }>(`/prices/latest?${qs}`), api<{ materials: SummaryRow[] }>(`/prices/summary?${qs}`)])
      .then(([l, s]) => { setLatest(l.prices ?? []); setSummary(s.materials ?? []); setErr("") })
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false))
  }, [qs])

  const showHistory = useCallback(async (materialId: number, marketId?: number) => {
    const p = new URLSearchParams(qs); p.delete("at"); p.set("material", String(materialId))
    if (marketId) p.set("market", String(marketId)); else p.delete("market")
    try {
      const rows = await api<HistoryRow[]>(`/prices/history?${p}`)
      const mat = materials.find(m => m.id === materialId), mkt = markets.find(m => m.id === marketId)
      setHist({ title: `${mat?.name ?? "Material"} — ${mkt ? `${mkt.name}, ${mkt.city}` : "all markets"} (per ${mat?.unit ?? "unit"})`, rows })
      setTimeout(() => document.getElementById("history")?.scrollIntoView({ behavior: "smooth" }), 50)
    } catch (e: any) { setErr(e.message) }
  }, [qs, materials, markets])

  const states = [...new Set(markets.map(m => m.state))].sort()
  const categories = [...new Set(materials.map(m => m.category))].sort()
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Live price board</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Building material prices, timestamped</h1>
          <p className="mt-3 max-w-2xl text-ink-600">Prices reported by builders, vendors and market agents across Nigerian markets, each with the date and time it was seen (WAT). Pick a date to see prices as they were then.</p>
        </div>
        <Link href="/prices/report" className="btn-primary whitespace-nowrap">Report a price</Link>
      </div>

      {/* Filters */}
      <div className="card mt-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_1.2fr_auto_auto] lg:items-end">
        <div><label className="label">State</label><select className="input" value={f.state} onChange={set("state")}><option value="">All states</option>{states.map(s => <option key={s}>{s}</option>)}</select></div>
        <div><label className="label">Category</label><select className="input" value={f.category} onChange={set("category")}><option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select></div>
        <div><label className="label">Material</label><select className="input" value={f.material} onChange={set("material")}><option value="">All materials</option>{materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
        <div><label className="label">Prices as of</label><input type="datetime-local" className="input" value={f.at} onChange={set("at")} /></div>
        <button className="btn-ghost !py-2.5" onClick={() => setF({ ...f, at: "" })}>Now</button>
        <a className="btn-ghost !py-2.5" href={`${MARKET_API}/prices/latest.csv?${qs}`}>Download CSV</a>
      </div>

      {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}

      {/* Summary cards */}
      {summary.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summary.slice(0, 8).map(m => (
            <button key={m.material_id} onClick={() => showHistory(m.material_id)} className="card p-4 text-left transition hover:border-brand-300">
              <div className="text-sm font-semibold text-ink-700">{m.material}</div>
              <div className="mt-1 text-2xl font-extrabold">{naira(m.national.median)}<span className="ml-1 text-xs font-medium text-ink-500">median / {m.unit}</span></div>
              <div className="mt-1 text-xs text-ink-500">{naira(m.national.min)} – {naira(m.national.max)} across {m.national.markets} market{m.national.markets === 1 ? "" : "s"}</div>
              <div className="text-xs text-ink-500">Cheapest: {m.national.cheapest_market}</div>
            </button>
          ))}
        </div>
      )}

      {/* Latest table */}
      <div className="card mt-6 overflow-hidden">
        {loading ? <p className="p-6 text-ink-500">Loading prices…</p> : latest.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-semibold">{qs ? "No prices reported for this selection yet." : "No prices reported yet."}</p>
            <p className="mt-1 text-sm text-ink-600">Seen a price in the market today? Add it and help everyone building in Nigeria.</p>
            <Link href="/prices/report" className="btn-primary mt-4">Report a price</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-ink-200 bg-ink-50 text-left text-ink-500">
                <th className="px-4 py-3 font-medium">Material</th><th className="px-4 py-3 font-medium">Market</th>
                <th className="px-4 py-3 text-right font-medium">Price (₦)</th><th className="px-4 py-3 text-right font-medium">Change</th><th className="px-4 py-3 font-medium">Last seen</th>
              </tr></thead>
              <tbody>
                {latest.map(r => (
                  <tr key={`${r.material_id}-${r.market_id}`} onClick={() => showHistory(r.material_id, r.market_id)} className="cursor-pointer border-b border-ink-100 hover:bg-brand-50/50">
                    <td className="px-4 py-3"><div className="font-medium">{r.material}</div><div className="text-xs text-ink-500">per {r.unit}</div></td>
                    <td className="px-4 py-3"><div>{r.market}</div><div className="text-xs text-ink-500">{r.city}, {r.state}</div></td>
                    <td className="px-4 py-3 text-right font-semibold">{num.format(r.price)}</td>
                    <td className="px-4 py-3 text-right">{r.change_pct == null ? <span className="text-xs text-ink-500">new</span> : r.change_pct === 0 ? "0%" : <span className={r.change_pct > 0 ? "text-red-600" : "text-emerald-600"}>{r.change_pct > 0 ? "▲" : "▼"} {Math.abs(r.change_pct)}%</span>}</td>
                    <td className="px-4 py-3"><span title={watTime(r.observed_at)} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.stale ? "bg-amber-100 text-amber-800" : "bg-ink-100 text-ink-700"}`}>{r.stale ? "Stale · " : ""}{agoText(r.age_hours)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {hist && (
        <div id="history" className="card mt-6 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-lg font-bold">{hist.title}</h2>
            <button className="btn-ghost !px-3 !py-1.5 text-sm" onClick={() => setHist(null)}>Close</button>
          </div>
          <div className="mt-4"><Chart rows={hist.rows} /></div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-ink-200 text-left text-ink-500"><th className="py-2 font-medium">Seen at</th><th className="py-2 font-medium">Market</th><th className="py-2 text-right font-medium">Price (₦)</th><th className="py-2 pl-4 font-medium">Source</th></tr></thead>
              <tbody>{hist.rows.slice(-50).reverse().map((r, i) => (
                <tr key={i} className="border-b border-ink-100"><td className="py-2">{watTime(r.observed_at)}</td><td className="py-2">{r.market}<span className="text-xs text-ink-500"> · {r.city}</span></td><td className="py-2 text-right font-medium">{num.format(r.price)}</td><td className="py-2 pl-4 text-ink-600">{r.source}{r.vendor ? ` · ${r.vendor}` : ""}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}

      {/* Survey guide */}
      <section className="mt-16">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Market survey guide</h2>
            <p className="mt-1 max-w-2xl text-ink-600">Typical price ranges from dated dealer and market surveys ({PRICES_AS_OF}). Used wherever there aren't enough reported prices yet.</p>
          </div>
          <select className="input md:w-56" value={guideCity} onChange={e => setGuideCity(e.target.value as City)} aria-label="City">
            {CITIES.map(c => <option key={c} value={c}>{c === "Other" ? "Other states" : c}</option>)}
          </select>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {MATERIALS.map(m => {
            const [lo, hi] = rangeFor(m.key, guideCity)
            return (
              <div key={m.key} className="card p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-ink-500">{m.category}</div>
                <div className="mt-0.5 font-bold">{m.name}</div>
                <div className="mt-2 text-xl font-extrabold">{naira(lo)} – {naira(hi)}<span className="ml-1 text-sm font-medium text-ink-500">/ {m.unit}</span></div>
                <p className="mt-2 text-sm text-ink-600">{m.tip}</p>
                <p className="mt-2 text-xs text-ink-500">Source: {m.source}</p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
