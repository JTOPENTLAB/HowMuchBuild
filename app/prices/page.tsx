"use client"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { CITIES, City, MATERIALS, PRICES_AS_OF, naira, rangeFor } from "@/lib/prices"

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || "https://buildprice-naija-backend.onrender.com"

type Live = { name: string; price: number; city: string; market?: string; updated?: string }

// The backend returns rows from Supabase `city_prices`.
function toLive(r: any): Live | null {
  const name = r.full_material_name ?? r.material
  const price = Number(r.price_in_naira ?? r.price)
  if (!name || !price) return null
  return { name, price, city: r.city ?? r.location ?? "", market: r.source_market_name ?? r.supplier, updated: r.last_updated ?? r.updated_at }
}

export default function PricesPage() {
  const [city, setCity] = useState<City>("Lagos")
  const [q, setQ] = useState("")
  const [live, setLive] = useState<Live[]>([])

  useEffect(() => {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 8000)
    fetch(`${BACKEND}/api/prices?city=${encodeURIComponent(city === "Abuja" ? "Federal Capital Territory Abuja" : city + " State")}`, { signal: ctrl.signal })
      .then(r => (r.ok ? r.json() : []))
      .then(d => setLive(Array.isArray(d) ? (d.map(toLive).filter(Boolean) as Live[]) : []))
      .catch(() => setLive([]))
      .finally(() => clearTimeout(t))
    return () => ctrl.abort()
  }, [city])

  const rows = useMemo(() => MATERIALS.filter(m => m.name.toLowerCase().includes(q.toLowerCase()) || m.category.toLowerCase().includes(q.toLowerCase())), [q])

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Material prices</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Building material prices in {city}</h1>
      <p className="mt-3 max-w-2xl text-ink-600">Typical market price ranges for {PRICES_AS_OF}, taken from dated dealer and market surveys. Prices change often, so confirm with the seller before you pay.</p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <select className="input sm:w-56" value={city} onChange={e => setCity(e.target.value as City)} aria-label="City">
          {CITIES.map(c => <option key={c} value={c}>{c === "Other" ? "Other states" : c}</option>)}
        </select>
        <input className="input" placeholder="Search cement, blocks, rods, sand…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search materials" />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {rows.map(m => {
          const [lo, hi] = rangeFor(m.key, city)
          const local = !!m.cityRanges?.[city]
          return (
            <div key={m.key} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-ink-500">{m.category}</div>
                  <div className="mt-0.5 font-bold">{m.name}</div>
                </div>
                {local && <span className="whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{city} price</span>}
              </div>
              <div className="mt-3 text-2xl font-extrabold tracking-tight">{naira(lo)} – {naira(hi)}<span className="ml-1 text-sm font-medium text-ink-500">/ {m.unit}</span></div>
              <p className="mt-2 text-sm text-ink-600">{m.tip}</p>
              <p className="mt-3 text-xs text-ink-500">Source: {m.source}</p>
            </div>
          )
        })}
        {rows.length === 0 && <p className="text-ink-600">No materials match “{q}”.</p>}
      </div>

      {live.length > 0 && (
        <div className="card mt-10 p-6">
          <h2 className="text-lg font-bold">Prices reported by suppliers in {city}</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="border-b border-ink-200 text-left text-ink-500"><th className="py-2 font-medium">Material</th><th className="py-2 font-medium">Market</th><th className="py-2 text-right font-medium">Price</th></tr></thead>
              <tbody>
                {live.map((l, i) => (
                  <tr key={i} className="border-b border-ink-100">
                    <td className="py-2.5">{l.name}</td>
                    <td className="py-2.5 text-ink-600">{l.market}</td>
                    <td className="py-2.5 text-right font-semibold">{naira(l.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card mt-10 flex flex-col items-start gap-4 border-brand-200 bg-brand-50 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="font-bold">Turn these prices into a full budget</div>
          <div className="text-sm text-ink-700">See how many bags, blocks and tonnes your house needs, and the total cost.</div>
        </div>
        <Link href="/estimate" className="btn-primary whitespace-nowrap">Estimate my build</Link>
      </div>
    </div>
  )
}
