"use client"
import Link from "next/link"
import { useEffect, useState } from "react"
import { BoardMarket, BoardMaterial, api, watTime } from "@/lib/market"

const num = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

export default function ReportPrice() {
  const [materials, setMaterials] = useState<BoardMaterial[]>([])
  const [markets, setMarkets] = useState<BoardMarket[]>([])
  const [form, setForm] = useState({ material_id: "", market_id: "", price: "", observed_at: "", source: "crowd", vendor: "", reporter: "", notes: "" })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [csvMsg, setCsvMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    Promise.all([api<BoardMaterial[]>("/materials"), api<BoardMarket[]>("/markets")])
      .then(([m, k]) => { setMaterials(m); setMarkets(k); setForm(f => ({ ...f, material_id: String(m[0]?.id ?? ""), market_id: String(k[0]?.id ?? "") })) })
      .catch(e => setMsg({ ok: false, text: e.message }))
  }, [])

  const unit = materials.find(m => String(m.id) === form.material_id)?.unit ?? ""
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value })

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null)
    const data: Record<string, any> = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ""))
    data.material_id = Number(data.material_id); data.market_id = Number(data.market_id); data.price = Number(data.price)
    if (data.observed_at) data.observed_at = new Date(data.observed_at).toISOString()
    try {
      const r = await api("/prices", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) })
      setMsg(r.status === "flagged"
        ? { ok: false, text: `Saved, but held for review: ${r.flag_reason}. Check the price and unit (per ${r.unit}).` }
        : { ok: true, text: `Saved ₦${num.format(r.price)} for ${r.material} at ${r.market} (${watTime(r.observed_at)}). Thank you!` })
      setForm(f => ({ ...f, price: "" }))
    } catch (e: any) { setMsg({ ok: false, text: e.message }) } finally { setBusy(false) }
  }

  async function importCsv(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setCsvMsg(null)
    const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement).files?.[0]
    if (!file) return
    try {
      const rows = await api<any[]>("/prices/import", { method: "POST", headers: { "content-type": "text/csv" }, body: await file.text() })
      const held = rows.filter(r => r.status === "flagged").length
      setCsvMsg({ ok: true, text: `Imported ${rows.length} prices${held ? `, ${held} held for review` : ""}.` })
    } catch (e: any) { setCsvMsg({ ok: false, text: e.message }) }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/prices" className="text-sm font-medium text-ink-600 hover:text-ink-900">← Price board</Link>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Report a price</h1>
      <p className="mt-2 text-ink-600">Saw a price in the market today? Add it here. Everyone sees it on the price board, and it updates the cost estimator for that city. Prices far from the usual range are held for review.</p>

      <form onSubmit={submit} className="card mt-8 grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Material</label>
          <select required className="input" value={form.material_id} onChange={set("material_id")}>{materials.map(m => <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label">Market</label>
          <select required className="input" value={form.market_id} onChange={set("market_id")}>{markets.map(m => <option key={m.id} value={m.id}>{m.name}, {m.city}</option>)}</select></div>
        <div><label className="label">Price (₦) <span className="font-normal text-ink-500">per {unit}</span></label>
          <input required type="number" min={1} step="any" className="input" value={form.price} onChange={set("price")} placeholder="e.g. 12500" /></div>
        <div><label className="label">When did you see it? <span className="font-normal text-ink-500">(blank = now)</span></label>
          <input type="datetime-local" className="input" value={form.observed_at} onChange={set("observed_at")} /></div>
        <div><label className="label">You are a</label>
          <select className="input" value={form.source} onChange={set("source")}><option value="crowd">Buyer / builder</option><option value="vendor">Vendor / shop</option><option value="agent">Market agent</option></select></div>
        <div><label className="label">Shop or vendor <span className="font-normal text-ink-500">(optional)</span></label><input className="input" value={form.vendor} onChange={set("vendor")} /></div>
        <div><label className="label">Your name <span className="font-normal text-ink-500">(optional)</span></label><input className="input" value={form.reporter} onChange={set("reporter")} /></div>
        <div><label className="label">Notes <span className="font-normal text-ink-500">(optional)</span></label><input className="input" value={form.notes} onChange={set("notes")} placeholder="e.g. delivered price, bulk discount" /></div>
        <div className="sm:col-span-2">
          <button disabled={busy} className="btn-primary w-full sm:w-auto">{busy ? "Saving…" : "Submit price"}</button>
          {msg && <p className={`mt-3 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{msg.text}</p>}
        </div>
      </form>

      <form onSubmit={importCsv} className="card mt-6 p-6">
        <h2 className="font-bold">Upload many prices (CSV)</h2>
        <p className="mt-1 text-sm text-ink-600">For market agents and vendors. Upload a CSV file of prices in one go.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input name="file" type="file" accept=".csv,text/csv" required className="input" />
          <button className="btn-ghost whitespace-nowrap">Upload</button>
        </div>
        {csvMsg && <p className={`mt-3 rounded-xl px-4 py-3 text-sm ${csvMsg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{csvMsg.text}</p>}
      </form>
    </div>
  )
}
