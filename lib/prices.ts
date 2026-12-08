// Benchmark market prices for core building materials in Nigeria.
// Ranges come from dated public market reports (see `source`). Update PRICES_AS_OF
// and the ranges when new surveys come out, or let live supplier data from the
// backend override them.

export const PRICES_AS_OF = "December 2026"

export type MaterialKey =
  | "cement" | "block9" | "block6" | "rod10" | "rod12" | "rod16" | "rodTonne"
  | "sharpSand" | "granite" | "roofing" | "tiles"

export type City = "Lagos" | "Abuja" | "Port Harcourt" | "Ibadan" | "Kano" | "Enugu" | "Benin" | "Other"
export const CITIES: City[] = ["Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Enugu", "Benin", "Other"]

export type Material = {
  key: MaterialKey
  name: string
  unit: string
  low: number
  high: number
  category: "Cement" | "Blocks" | "Iron rods" | "Sand & granite" | "Roofing" | "Finishing"
  tip: string
  source: string
  cityRanges?: Partial<Record<City, [number, number]>>
}

export const MATERIALS: Material[] = [
  { key: "cement", name: "Cement (50kg bag)", unit: "bag", low: 11500, high: 13500, category: "Cement",
    tip: "Dangote 3X sits at the top of the range; BUA and HBM are usually ₦300–₦500 cheaper per bag.",
    source: "Legit.ng dealer survey, Dec 2026",
    cityRanges: { Abuja: [12600, 13100] } },
  { key: "block9", name: "9-inch hollow block", unit: "block", low: 600, high: 800, category: "Blocks",
    tip: "Ask how many blocks the maker gets from one bag of cement. Fewer than 35 nine-inch blocks per bag is a good sign of strength.",
    source: "Awajis block price guide, 2026" },
  { key: "block6", name: "6-inch hollow block", unit: "block", low: 450, high: 600, category: "Blocks",
    tip: "Used for internal partitions. Not for load-bearing or fence walls.",
    source: "Awajis block price guide, 2026" },
  { key: "rod10", name: "10mm iron rod (12m length)", unit: "length", low: 5900, high: 8100, category: "Iron rods",
    tip: "Mostly used for stirrups. Check the diameter with a vernier caliper; underweight rods are common.",
    source: "Finelib price guide, Oct 2026" },
  { key: "rod12", name: "12mm iron rod (12m length)", unit: "length", low: 8500, high: 11700, category: "Iron rods",
    tip: "TMT rods cost more than local rods but are stronger. A full-gauge 12mm rod weighs about 10.7kg.",
    source: "Finelib price guide, Oct 2026" },
  { key: "rod16", name: "16mm iron rod (12m length)", unit: "length", low: 15200, high: 20900, category: "Iron rods",
    tip: "Used in columns and beams. A full-gauge 16mm rod weighs about 19kg.",
    source: "Finelib price guide, Oct 2026" },
  { key: "rodTonne", name: "Iron rods, bulk (per tonne)", unit: "tonne", low: 800000, high: 1100000, category: "Iron rods",
    tip: "Buying by the tonne is usually 5–10% cheaper than buying by the length.",
    source: "NaijaSabi Price Index, Oct 2026" },
  { key: "sharpSand", name: "Sharp sand (20-tonne tipper)", unit: "trip", low: 160000, high: 300000, category: "Sand & granite",
    tip: "Confirm the tonnage before offloading. 'A trip' means different sizes to different suppliers.",
    source: "Finelib price guide, Aug–Oct 2026",
    cityRanges: { Lagos: [180000, 350000], Abuja: [200000, 380000], Kano: [220000, 400000], Ibadan: [100000, 200000] } },
  { key: "granite", name: "Granite ½\"–¾\" (30-tonne, delivered)", unit: "trip", low: 600000, high: 860000, category: "Sand & granite",
    tip: "Smaller chippings cost more. Make sure you're not paying for quarry dust mixed in.",
    source: "Finelib price guide, Jul 2026",
    cityRanges: { Lagos: [810000, 860000] } },
  { key: "roofing", name: "Long-span aluminium roofing (0.55mm)", unit: "m²", low: 5800, high: 8100, category: "Roofing",
    tip: "Check the gauge printed on the sheet. 0.45mm sheets are often sold as 0.55mm.",
    source: "Finelib price guide, Oct 2026" },
  { key: "tiles", name: "Floor tiles", unit: "m²", low: 5000, high: 12000, category: "Finishing",
    tip: "Buy 10% extra for cuts and breakages, and buy it all from the same batch so the shades match.",
    source: "Finelib price guide, Oct 2026" },
]

export const byKey = Object.fromEntries(MATERIALS.map(m => [m.key, m])) as Record<MaterialKey, Material>

export function rangeFor(key: MaterialKey, city: City): [number, number] {
  const m = byKey[key]
  return m.cityRanges?.[city] ?? [m.low, m.high]
}

export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG")
export const nairaShort = (n: number) =>
  n >= 1e6 ? `₦${(n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.0+$/, "")}M` : n >= 1e3 ? `₦${Math.round(n / 1e3)}k` : naira(n)
