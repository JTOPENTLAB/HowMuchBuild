"use client"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { CITIES, City, PRICES_AS_OF, naira, nairaShort } from "@/lib/prices"
import { Finish, Overrides, PRESETS, STAGES, Scope, estimate } from "@/lib/estimate"
import { liveRanges, toRange } from "@/lib/market"

const FINISHES: { id: Finish; label: string; hint: string }[] = [
  { id: "basic", label: "Basic", hint: "Local tiles, flush doors, standard fittings" },
  { id: "standard", label: "Standard", hint: "Good tiles, POP ceiling, quality fittings" },
  { id: "premium", label: "Premium", hint: "Imported tiles, high-end doors and fittings" },
]

export default function EstimatePage() {
  const [preset, setPreset] = useState<string>("3bed")
  const [area, setArea] = useState(150)
  const [floors, setFloors] = useState<1 | 2>(1)
  const [city, setCity] = useState<City>("Lagos")
  const [finish, setFinish] = useState<Finish>("standard")
  const [scope, setScope] = useState<Scope>("full")
  const [copied, setCopied] = useState(false)
  const [overrides, setOverrides] = useState<Overrides>({})

  // Use prices reported in local markets where we have them.
  useEffect(() => {
    let on = true
    liveRanges(city)
      .then(l => { if (on) setOverrides(Object.fromEntries(Object.entries(l).map(([k, v]) => [k, toRange(v!)]))) })
      .catch(() => on && setOverrides({}))
    return () => { on = false }
  }, [city])

  // Load a shared estimate from the URL.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    if (p.get("area")) { setArea(Math.max(30, Number(p.get("area")) || 150)); setPreset("custom") }
    if (p.get("floors") === "2") setFloors(2)
    const c = p.get("city") as City; if (c && CITIES.includes(c)) setCity(c)
    const f = p.get("finish") as Finish; if (f && ["basic", "standard", "premium"].includes(f)) setFinish(f)
    if (p.get("scope") === "carcass") setScope("carcass")
  }, [])

  const e = useMemo(() => estimate({ area, floors, city, finish, scope }, overrides), [area, floors, city, finish, scope, overrides])
  const liveCount = e.lines.filter(l => l.live).length
  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/estimate?area=${area}&floors=${floors}&city=${encodeURIComponent(city)}&finish=${finish}&scope=${scope}`
    : ""
  const houseLabel = PRESETS.find(p => p.id === preset)?.label ?? `${area}m² ${floors === 2 ? "duplex" : "bungalow"}`
  const waText = encodeURIComponent(
    `HowMuchBuild estimate: ${houseLabel} in ${city}, ${finish} finish${scope === "carcass" ? " (up to roofing)" : ""}.\n` +
    `Expected cost: ${nairaShort(e.low)} – ${nairaShort(e.high)}\n` +
    `Cement: ${e.lines.find(l => l.key === "cement")?.qty} bags · Blocks: ${(e.lines.find(l => l.key === "block9")?.qty ?? 0) + (e.lines.find(l => l.key === "block6")?.qty ?? 0)} · Iron rods: ${e.lines.find(l => l.key === "rodTonne")?.qty} tonnes\n` +
    `See the full breakdown: ${shareUrl}`
  )

  const pick = (id: string) => {
    setPreset(id)
    const p = PRESETS.find(x => x.id === id)
    if (p) { setArea(p.area); setFloors(p.floors as 1 | 2) }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="no-print">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Building cost estimator</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">What will your house cost to build?</h1>
        <p className="mt-3 max-w-2xl text-ink-600">Choose your house, city and finish. You get the materials you need, what they should cost at today's market prices, and how much to budget at each stage.</p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
        {/* Inputs */}
        <section className="card h-fit min-w-0 p-6 no-print lg:sticky lg:top-24">
          <div>
            <span className="label">House type</span>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map(p => (
                <button key={p.id} onClick={() => pick(p.id)} className={preset === p.id ? "chip-on" : "chip-off"}>{p.label}</button>
              ))}
              <button onClick={() => setPreset("custom")} className={preset === "custom" ? "chip-on" : "chip-off"}>Custom size</button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="area">Floor area (m²)</label>
              <input id="area" type="number" min={30} max={2000} className="input" value={area}
                onChange={ev => { setArea(Math.max(0, Number(ev.target.value))); setPreset("custom") }} />
            </div>
            <div>
              <label className="label" htmlFor="floors">Floors</label>
              <select id="floors" className="input" value={floors} onChange={ev => { setFloors(Number(ev.target.value) as 1 | 2); setPreset("custom") }}>
                <option value={1}>Bungalow (1)</option>
                <option value={2}>Duplex (2)</option>
              </select>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-ink-500">Total of all floors. Not sure? A typical 3-bedroom bungalow is about 150m².</p>

          <div className="mt-5">
            <label className="label" htmlFor="city">Where are you building?</label>
            <select id="city" className="input" value={city} onChange={ev => setCity(ev.target.value as City)}>
              {CITIES.map(c => <option key={c} value={c}>{c === "Other" ? "Other state" : c}</option>)}
            </select>
          </div>

          <div className="mt-5">
            <span className="label">Finish</span>
            <div className="grid gap-2">
              {FINISHES.map(f => (
                <button key={f.id} onClick={() => setFinish(f.id)}
                  className={`rounded-xl border px-4 py-2.5 text-left transition ${finish === f.id ? "border-brand-500 bg-brand-50" : "border-ink-300 hover:border-ink-500"}`}>
                  <div className="font-semibold">{f.label}</div>
                  <div className="text-xs text-ink-600">{f.hint}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <span className="label">How far are you going?</span>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setScope("full")} className={scope === "full" ? "chip-on" : "chip-off"}>Move-in ready</button>
              <button onClick={() => setScope("carcass")} className={scope === "carcass" ? "chip-on" : "chip-off"}>Up to roofing only</button>
            </div>
          </div>
        </section>

        {/* Results */}
        <section className="min-w-0 space-y-6">
          <div className="card overflow-hidden">
            <div className="bg-ink-900 p-6 text-white md:p-8">
              <div className="text-sm text-ink-300">{houseLabel} · {city} · {finish} finish{scope === "carcass" ? " · up to roofing" : ""}</div>
              <div className="mt-2 text-4xl font-extrabold tracking-tight md:text-5xl">{nairaShort(e.low)} – {nairaShort(e.high)}</div>
              <div className="mt-2 text-ink-300">About {naira(Math.round(e.perM2 / 1000) * 1000)} per m², excluding land and approvals</div>
              <div className="mt-6 flex flex-wrap gap-3 no-print">
                <a className="btn bg-[#25D366] text-white hover:brightness-95" href={`https://wa.me/?text=${waText}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
                <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => window.print()}>Save as PDF</button>
                <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => { navigator.clipboard?.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2000) }}>
                  {copied ? "Link copied" : "Copy link"}
                </button>
              </div>
            </div>

            <div className="p-6 md:p-8">
              <h2 className="text-lg font-bold">Bill of materials and costs</h2>
              <p className="text-sm text-ink-600">Quantities are typical for this size of building. {liveCount > 0 ? <>Items marked <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">Live</span> use prices recently reported in {city} markets; the rest use market survey ranges as of {PRICES_AS_OF}.</> : <>Prices are market survey ranges as of {PRICES_AS_OF}.</>}</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-ink-200 text-left text-ink-500">
                      <th className="py-2 font-medium">Item</th>
                      <th className="py-2 font-medium text-right">Quantity</th>
                      <th className="py-2 font-medium text-right">Expected cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {e.lines.map(l => (
                      <tr key={l.key} className={`border-b border-ink-100 align-top ${l.kind !== "material" ? "bg-ink-50" : ""}`}>
                        <td className="py-3 pr-3">
                          <div className="font-medium">{l.label}{l.live && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">Live</span>}</div>
                          {l.note && <div className="text-xs text-ink-500">{l.note}</div>}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap text-ink-700">{l.unit === "lot" ? "—" : `${l.qty.toLocaleString()} ${l.unit}`}</td>
                        <td className="py-3 text-right whitespace-nowrap font-medium">{nairaShort(l.low)} – {nairaShort(l.high)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="pt-4 font-bold" colSpan={2}>Total</td>
                      <td className="pt-4 text-right font-extrabold whitespace-nowrap">{nairaShort(e.low)} – {nairaShort(e.high)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {scope === "full" && (
            <div className="card p-6 md:p-8">
              <h2 className="text-lg font-bold">Budget by stage</h2>
              <p className="text-sm text-ink-600">Release money stage by stage, and only after you've seen photos or a video of the finished stage.</p>
              <div className="mt-5 space-y-4">
                {STAGES.map((s, i) => (
                  <div key={s.name}>
                    <div className="flex items-baseline justify-between gap-3">
                      <div><span className="mr-2 text-ink-500">{i + 1}.</span><span className="font-semibold">{s.name}</span> <span className="text-xs text-ink-500">· {s.what}</span></div>
                      <div className="whitespace-nowrap font-semibold">{nairaShort(e.mid * s.share)}</div>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-ink-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${s.share * 100 / 0.35}%`, maxWidth: "100%" }} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card flex flex-col items-start gap-4 border-brand-200 bg-brand-50 p-6 md:flex-row md:items-center md:justify-between no-print">
            <div>
              <div className="font-bold">Got a quote from your contractor?</div>
              <div className="text-sm text-ink-700">Check each line against market prices and see where you could be overpaying.</div>
            </div>
            <Link href={`/check-quote?city=${encodeURIComponent(city)}`} className="btn-primary whitespace-nowrap">Check my quote</Link>
          </div>

          <p className="text-xs text-ink-500">This is a planning estimate, not a quotation. Soil conditions, design, site access and inflation can move the final cost. Have a quantity surveyor confirm before you commit large sums.</p>
        </section>
      </div>
    </div>
  )
}
