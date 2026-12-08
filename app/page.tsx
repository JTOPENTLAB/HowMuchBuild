"use client"
import Link from "next/link"
import { useMemo, useState } from "react"
import { CITIES, City, PRICES_AS_OF, byKey, naira, nairaShort } from "@/lib/prices"
import { PRESETS, estimate } from "@/lib/estimate"

const TICKER = ["cement", "block9", "rod12", "sharpSand", "granite", "roofing"] as const

const FAQ = [
  ["How accurate is the estimate?", "It gives you a realistic range, usually within 15–20% of a quantity surveyor's figure for a standard design. Use it to set your budget and spot quotes that are way off, then get a professional bill of quantities before you build."],
  ["Does it include the cost of land?", "No. The estimate covers building materials, labour, fittings and a 10% contingency. Land, survey, approvals and architect's fees are extra."],
  ["Where do the prices come from?", `From dated dealer and market surveys published in national media and price trackers. Every price shows its source on the prices page. They are current as of ${PRICES_AS_OF}.`],
  ["I'm abroad. How do I stop my contractor overcharging me?", "Get an estimate here first so you know roughly what each stage should cost. Release money stage by stage, check every quote line with our quote checker, and where possible pay suppliers directly."],
]

export default function Home() {
  const [preset, setPreset] = useState("3bed")
  const [city, setCity] = useState<City>("Lagos")
  const p = PRESETS.find(x => x.id === preset)!
  const e = useMemo(() => estimate({ area: p.area, floors: p.floors as 1 | 2, city, finish: "standard", scope: "full" }), [p, city])

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="inline-flex rounded-full border border-white/20 bg-white/5 px-3 py-1 text-sm text-ink-200">Free · No sign-up · Prices updated {PRICES_AS_OF}</p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              Know what your house <span className="text-brand-400">should cost</span> before you send a kobo.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink-300">
              Get a full bill of materials and budget for your building in Nigeria, then check your contractor's quote line by line against real market prices.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/estimate" className="btn-primary">Estimate my build</Link>
              <Link href="/check-quote" className="btn border border-white/25 text-white hover:bg-white/10">Check a quote</Link>
            </div>
          </div>

          {/* Quick estimate */}
          <div className="rounded-2xl bg-white p-6 text-ink-900 shadow-2xl">
            <div className="text-sm font-semibold text-ink-600">Quick estimate</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {PRESETS.map(x => (
                <button key={x.id} onClick={() => setPreset(x.id)} className={preset === x.id ? "chip-on" : "chip-off"}>{x.label}</button>
              ))}
            </div>
            <select className="input mt-4" value={city} onChange={ev => setCity(ev.target.value as City)} aria-label="City">
              {CITIES.map(c => <option key={c} value={c}>{c === "Other" ? "Other state" : `Building in ${c}`}</option>)}
            </select>
            <div className="mt-5 rounded-xl bg-ink-50 p-4">
              <div className="text-sm text-ink-600">{p.label}, standard finish, move-in ready</div>
              <div className="mt-1 text-3xl font-extrabold tracking-tight">{nairaShort(e.low)} – {nairaShort(e.high)}</div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-ink-600">
                <div className="rounded-lg bg-white p-2"><b className="block text-base text-ink-900">{e.lines.find(l => l.key === "cement")?.qty}</b>bags of cement</div>
                <div className="rounded-lg bg-white p-2"><b className="block text-base text-ink-900">{((e.lines.find(l => l.key === "block9")?.qty ?? 0) + (e.lines.find(l => l.key === "block6")?.qty ?? 0)).toLocaleString()}</b>blocks</div>
                <div className="rounded-lg bg-white p-2"><b className="block text-base text-ink-900">{e.lines.find(l => l.key === "rodTonne")?.qty}t</b>iron rods</div>
              </div>
            </div>
            <Link href={`/estimate?area=${p.area}&floors=${p.floors}&city=${encodeURIComponent(city)}`} className="btn-primary mt-4 w-full">See the full breakdown</Link>
          </div>
        </div>
      </section>

      {/* Price ticker */}
      <section className="border-b border-ink-200 bg-white">
        <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-5 py-4 text-sm">
          {TICKER.map(k => (
            <div key={k} className="whitespace-nowrap">
              <span className="text-ink-500">{byKey[k].name.split(" (")[0]}:</span>{" "}
              <b>{naira(byKey[k].low)}–{naira(byKey[k].high)}</b><span className="text-ink-500">/{byKey[k].unit}</span>
            </div>
          ))}
          <Link href="/prices" className="whitespace-nowrap font-semibold text-brand-600">All prices →</Link>
        </div>
      </section>

      {/* Problem */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-extrabold tracking-tight">Building in Nigeria shouldn't feel like guessing</h2>
          <p className="mt-3 text-ink-600">Cement went from about ₦7,500 a bag in late 2025 to over ₦12,000 this year. When prices move that fast, it's hard to know what's fair, and padded quotes, missing materials and stalled sites follow. That's especially true when you're building from abroad.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            ["1", "Estimate", "Pick your house type, city and finish. Get the bags, blocks, tonnes and trips you need, and what they should cost.", "/estimate", "Open the estimator"],
            ["2", "Check the quote", "Type in your contractor's unit prices. We flag anything above market and work out how much you could save.", "/check-quote", "Check a quote"],
            ["3", "Pay by stage", "Use the stage-by-stage budget to release money only when each stage is done and you've seen proof.", "/estimate", "See stage budget"],
          ].map(([n, t, d, href, cta]) => (
            <div key={n} className="card p-6">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-100 font-bold text-brand-700">{n}</div>
              <h3 className="mt-4 text-lg font-bold">{t}</h3>
              <p className="mt-2 text-sm text-ink-600">{d}</p>
              <Link href={href} className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">{cta} →</Link>
            </div>
          ))}
        </div>
      </section>

      {/* Red flags */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">The 5 ways people get overcharged</h2>
            <p className="mt-3 text-ink-600">Most losses on Nigerian building sites come from a few common tricks. Knowing them is half the protection.</p>
          </div>
          <ol className="space-y-4">
            {[
              ["Padded unit prices", "Cement or rods quoted well above the dealer price. Check every line with the quote checker."],
              ["Inflated quantities", "Paying for 600 bags when the job needs 420. Compare with your estimate's bill of materials."],
              ["Underweight iron rods", "A 12mm rod that is really 10–11mm. Measure with a vernier caliper on delivery."],
              ["Short trips of sand and granite", "A '20-tonne' trip that's really 12. Agree the tonnage and see it offloaded."],
              ["Weak blocks", "Too many blocks from one bag of cement. Ask for 35 or fewer nine-inch blocks per bag."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">{i + 1}</span>
                <div><div className="font-bold">{t}</div><div className="text-sm text-ink-600">{d}</div></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-16">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">Questions</h2>
        <div className="mt-8 space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card group p-5">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">{q}<span className="float-right text-ink-500 group-open:rotate-45 transition">+</span></summary>
              <p className="mt-3 text-ink-600">{a}</p>
            </details>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href="/estimate" className="btn-primary">Start my estimate</Link>
        </div>
      </section>
    </>
  )
}
