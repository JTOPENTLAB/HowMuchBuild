"use client"
import { useEffect, useState } from "react"
import { api, watTime } from "@/lib/market"

const num = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

// Admin: approve or reject prices that were held for review.
export default function ReviewPage() {
  const [key, setKey] = useState("")
  const [rows, setRows] = useState<any[] | null>(null)
  const [err, setErr] = useState("")

  useEffect(() => { try { setKey(sessionStorage.getItem("admin-key") || "") } catch {} }, [])

  async function load(k = key) {
    if (!k) return
    try {
      setRows(await api<any[]>("/prices/flagged", { headers: { "x-admin-key": k } }))
      setErr(""); try { sessionStorage.setItem("admin-key", k) } catch {}
    } catch (e: any) { setErr(e.message); setRows(null) }
  }

  async function decide(id: number, status: "accepted" | "rejected") {
    try {
      await api(`/prices/${id}`, { method: "PATCH", headers: { "content-type": "application/json", "x-admin-key": key }, body: JSON.stringify({ status }) })
      load()
    } catch (e: any) { setErr(e.message) }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <h1 className="text-3xl font-extrabold tracking-tight">Review reported prices</h1>
      <p className="mt-2 text-ink-600">Prices far from the usual range wait here until an admin approves them.</p>
      <form onSubmit={e => { e.preventDefault(); load() }} className="mt-6 flex max-w-md gap-3">
        <input type="password" className="input" placeholder="Admin key" value={key} onChange={e => setKey(e.target.value)} />
        <button className="btn-primary">Open</button>
      </form>
      {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
      {rows && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b border-ink-200 bg-ink-50 text-left text-ink-500">
              <th className="px-4 py-3 font-medium">Material</th><th className="px-4 py-3 font-medium">Market</th><th className="px-4 py-3 text-right font-medium">Price (₦)</th><th className="px-4 py-3 font-medium">Why held</th><th className="px-4 py-3 font-medium">Seen</th><th className="px-4 py-3" />
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-500">Nothing waiting for review.</td></tr>}
              {rows.map(r => (
                <tr key={r.id} className="border-b border-ink-100">
                  <td className="px-4 py-3">{r.material}<div className="text-xs text-ink-500">per {r.unit}</div></td>
                  <td className="px-4 py-3">{r.market}<div className="text-xs text-ink-500">{r.city}</div></td>
                  <td className="px-4 py-3 text-right font-semibold">{num.format(r.price)}</td>
                  <td className="px-4 py-3 text-ink-700">{r.flag_reason}</td>
                  <td className="px-4 py-3 text-ink-600">{watTime(r.observed_at)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <button className="btn-primary !px-3 !py-1.5 text-sm" onClick={() => decide(r.id, "accepted")}>Approve</button>{" "}
                    <button className="btn-ghost !px-3 !py-1.5 text-sm" onClick={() => decide(r.id, "rejected")}>Reject</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
