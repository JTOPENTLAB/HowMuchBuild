"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

const NAV = [
  { href: "/estimate", label: "Cost estimator" },
  { href: "/check-quote", label: "Check a quote" },
  { href: "/prices", label: "Live prices" },
  { href: "/prices/report", label: "Report a price" },
]

export function Header() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-30 border-b border-ink-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight text-lg">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500 text-white">₦</span>
          HowMuchBuild
        </Link>
        <nav className="hidden gap-1 md:flex">
          {NAV.map(n => (
            <Link key={n.href} href={n.href}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium ${path === n.href ? "bg-ink-100 text-ink-900" : "text-ink-600 hover:text-ink-900"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/estimate" className="btn-primary hidden !py-2 text-sm md:inline-flex">Get my estimate</Link>
        <button className="md:hidden rounded-lg border border-ink-300 px-3 py-1.5 text-sm" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav className="border-t border-ink-200 bg-white px-5 py-3 md:hidden">
          {NAV.map(n => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block py-2.5 font-medium text-ink-800">{n.label}</Link>
          ))}
        </nav>
      )}
    </header>
  )
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-ink-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-sm text-ink-600 md:grid-cols-3">
        <div>
          <div className="font-bold text-ink-900">HowMuchBuild</div>
          <p className="mt-2">Know what your building should cost before you send a kobo. Built for Nigerians building at home, including from abroad.</p>
        </div>
        <div>
          <div className="font-semibold text-ink-900">Tools</div>
          <ul className="mt-2 space-y-1.5">
            {NAV.map(n => <li key={n.href}><Link className="hover:text-ink-900" href={n.href}>{n.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <div className="font-semibold text-ink-900">Important</div>
          <p className="mt-2">Estimates use market price ranges from public surveys. Every site is different, so get a quantity surveyor to confirm before you commit large sums.</p>
        </div>
      </div>
      <div className="border-t border-ink-200 py-4 text-center text-xs text-ink-500">© {new Date().getFullYear()} HowMuchBuild · howmuchbuild.ng</div>
    </footer>
  )
}
