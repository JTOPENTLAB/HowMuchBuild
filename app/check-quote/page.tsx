"use client"
import { useEffect, useMemo, useState } from "react"
import { CITIES, City, MATERIALS, MaterialKey, PRICES_AS_OF, byKey, naira, nairaShort, rangeFor } from "@/lib/prices"
import { Live, liveRanges, toRange } from "@/lib/market"

type Row = { id: number; key: MaterialKey; qty: string; price: string }
type Verdict = "high" | "fair" | "low" | "empty"

const START: Row[] = [
  { id: 1, key: "cement", qty: "", price: "" },
  { id: 2, key: "block9", qty: "", price: "" },
  { id: 3, key: "rod12", qty: "", price: "" },
  { id: 4, key: "sharpSand", qty: "", price: "" },
]

const num = (s: string) => Number(String(s).replace(/[^\d.]/g, "")) || 0

function judge(price: number, [lo, hi]: [number, number]): Verdict {
  if (!price) return "empty"
  if (price > hi * 1.05) return "high"
  if (price < lo * 0.9) return "low"
  return "fair"
}

const BADGE: Record<Exclude<Verdict, "empty">, { text: string; cls: string }> = {
  high: { text: "Above market", cls: "bg-red-100 text-red-700" },
  fair: { text: "Fair price", cls: "bg-emerald-100 text-emerald-700" },
  low: { text: "Suspiciously cheap", cls: "bg-amber-100 text-amber-800" },
}

export default function CheckQuotePage() {
  const [city, setCity] = useState<City>("Lagos")
  const [rows, setRows] = useState<Row[]>(START)
  const [live, setLive] = useState<Partial<Record<MaterialKey, Live>>>({})

  useEffect(() => {
    let on = true
    liveRanges(city).then(l => on && setLive(l)).catch(() => on && setLive({}))
    return () => { on = false }
  }, [city])

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("city") as City
    if (c && CITIES.includes(c)) setCity(c)
  }, [])

  const results = useMemo(() => rows.map(r => {
    const lv = live[r.key]
    const range: [number, number] = lv ? toRange(lv) : rangeFor(r.key, city)
    const price = num(r.price), qty = num(r.qty) || 1
    const v = judge(price, range)
    const over = v === "high" ? (price - range[1]) * qty : 0
    return { ...r, range, lv, priceN: price, qtyN: qty, v, over }
  }), [rows, city, live])

  const totalOver = results.reduce((s, r) => s + r.over, 0)
  const checked = results.filter(r => r.v !== "empty")
  const update = (id: number, patch: Partial<Row>) => setRows(rs => rs.map(r => r.id === id ? { ...r, ...patch } : r))
  const add = () => setRows(rs => [...rs, { id: Date.now(), key: "cement", qty: "", price: "" }])
  const remove = (id: number) => setRows(rs => rs.filter(r => r.id !== id))

  const waText = encodeURIComponent(
    `I checked my building quote on HowMuchBuild (${city}):\n` +
    checked.map(r => `• ${byKey[r.key].name}: ${naira(r.priceN)}/${byKey[r.key].unit} → ${BADGE[r.v as Exclude<Verdict, "empty">].text} (market ${naira(r.range[0])}–${naira(r.range[1])})`).join("\n") +
    (totalOver > 0 ? `\nPossible overpayment: ${naira(totalOver)}` : "") +
    `\nhttps://howmuchbuild.ng/check-quote`
  )

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Quote checker</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Is your contractor charging you fairly?</h1>
      <p className="mt-3 max-w-2xl text-ink-600">Type in the unit prices from your contractor's or supplier's quote. We compare each one with current market prices in your city and show you where you may be overpaying.</p>

      <div className="card mt-8 p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="w-full sm:w-64">
            <label className="label" htmlFor="city">City</label>
            <select id="city" className="input" value={city} onChange={e => setCity(e.target.value as City)}>
              {CITIES.map(c => <option key={c} value={c}>{c === "Other" ? "Other state" : c}</option>)}
            </select>
          </div>
          <p className="text-xs text-ink-500">Market prices as of {PRICES_AS_OF}</p>
        </div>

        <div className="mt-6 space-y-4">
          {results.map(r => {
            const m = byKey[r.key]
            return (
              <div key={r.id} className="rounded-xl border border-ink-200 p-4">
                <div className="grid gap-3 md:grid-cols-[1.6fr_0.8fr_1fr_auto] md:items-end">
                  <div>
                    <label className="label">Material</label>
                    <select className="input" value={r.key} onChange={e => update(r.id, { key: e.target.value as MaterialKey })}>
                      {MATERIALS.map(x => <option key={x.key} value={x.key}>{x.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Quantity</label>
                    <input className="input" inputMode="decimal" placeholder="e.g. 400" value={r.qty} onChange={e => update(r.id, { qty: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Quoted price per {m.unit} (₦)</label>
                    <input className="input" inputMode="numeric" placeholder={`e.g. ${r.range[1].toLocaleString()}`} value={r.price} onChange={e => update(r.id, { price: e.target.value })} />
                  </div>
                  <button onClick={() => remove(r.id)} className="btn-ghost !px-3 !py-2.5 text-sm" aria-label="Remove line">Remove</button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="text-ink-600">{r.lv ? `Reported in ${city} markets` : "Market"}: <b className="text-ink-900">{naira(r.range[0])} – {naira(r.range[1])}</b> per {m.unit}{r.lv && <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">Live · median {naira(r.lv.median)}</span>}</span>
                  {r.v !== "empty" && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[r.v].cls}`}>{BADGE[r.v].text}</span>}
                  {r.v === "high" && <span className="font-semibold text-red-700">Up to {naira(r.over)} too much{num(r.qty) ? "" : " per " + m.unit}</span>}
                </div>
                {r.v === "low" && <p className="mt-2 text-sm text-amber-800">Much cheaper than the market usually means lower quality or less than you're paying for. {m.tip}</p>}
                {r.v === "high" && <p className="mt-2 text-sm text-ink-600">Ask for a breakdown, or get two more quotes. {m.tip}</p>}
              </div>
            )
          })}
        </div>

        <button onClick={add} className="btn-ghost mt-4 text-sm">+ Add another line</button>
      </div>

      {checked.length > 0 && (
        <div className={`card mt-6 p-6 ${totalOver > 0 ? "border-red-200 bg-red-50" : "border-emerald-200 bg-emerald-50"}`}>
          {totalOver > 0 ? (
            <>
              <div className="text-sm font-semibold uppercase tracking-wider text-red-700">Possible overpayment</div>
              <div className="mt-1 text-3xl font-extrabold">{nairaShort(totalOver)}</div>
              <p className="mt-2 text-ink-700">That's how much more than the top of the market range you'd pay on the lines above. Use it to negotiate, or buy those materials yourself and pay only for labour.</p>
            </>
          ) : (
            <>
              <div className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Looks fair</div>
              <p className="mt-1 text-ink-800">None of the prices you entered are above the market range for {city}.</p>
            </>
          )}
          <a className="btn mt-4 bg-[#25D366] text-white hover:brightness-95" href={`https://wa.me/?text=${waText}`} target="_blank" rel="noreferrer">Share the result on WhatsApp</a>
        </div>
      )}

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          ["Pay suppliers directly", "Where you can, pay the block maker or cement dealer yourself and pay the contractor for labour only. It's the easiest way to stop padded prices."],
          ["Ask for proof", "Ask for receipts and a short video of every delivery being offloaded, showing the count. Honest contractors don't mind."],
          ["Check the gauge", "Underweight iron rods and thin roofing sheets are the most common ways people are cheated. Check sizes on site."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <div className="font-bold">{t}</div>
            <p className="mt-1.5 text-sm text-ink-600">{d}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
