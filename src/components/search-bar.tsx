"use client"

import { Search, MapPin, ArrowRight } from "lucide-react"
import { categories, cities } from "@/lib/data"

export function SearchBar({ query, onSearch, onCategoryChange, onCityChange, activeCategory, activeCity, counts }: {
  query: string
  onSearch: (q: string) => void
  onCategoryChange: (cat: string) => void
  onCityChange: (city: string) => void
  activeCategory: string
  activeCity: string
  counts?: Record<string, number>
}) {
  return <div>
    <div className="grid gap-2 rounded-[24px] border border-[#e4e2d8] bg-white p-2 shadow-[0_10px_40px_rgba(48,56,40,0.05)] sm:grid-cols-[1fr_240px_auto] sm:items-center sm:rounded-full">
      <label className="flex min-h-12 items-center gap-3 px-4"><Search className="h-5 w-5 shrink-0 text-[#89907e]" /><span className="sr-only">Rechercher une prestation</span><input value={query} onChange={(e) => onSearch(e.target.value)} placeholder="Salle, traiteur, photographe..." className="w-full bg-transparent text-sm text-[#292a24] placeholder:text-[#a2a59b] focus:outline-none" /></label>
      <label className="flex min-h-12 items-center gap-3 border-t border-[#eeeee8] px-4 sm:border-l sm:border-t-0"><MapPin className="h-5 w-5 shrink-0 text-[#89907e]" /><span className="sr-only">Ville</span><select value={activeCity} onChange={(e) => onCityChange(e.target.value)} className="w-full bg-transparent text-sm text-[#4a5043] focus:outline-none"><option value="all">Toutes les villes</option>{cities.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></label>
      <a href="#catalogue-results" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#2a4231] px-6 text-sm font-semibold text-white transition hover:bg-[#3d5b43]">Voir les résultats <ArrowRight className="h-4 w-4" /></a>
    </div>
    <div className="mt-6 flex gap-2 overflow-x-auto pb-3 scrollbar-none" aria-label="Filtrer par catégorie">{categories.map((cat) => <button key={cat.id} type="button" onClick={() => onCategoryChange(cat.id)} aria-pressed={activeCategory === cat.id} className={`flex min-h-11 shrink-0 touch-manipulation items-center gap-2 rounded-full border px-4 py-3 text-xs font-semibold transition ${activeCategory === cat.id ? "border-[#2c4332] bg-[#2c4332] text-white" : "border-[#e2e2d7] bg-white text-[#62675a] hover:border-[#aeb9a3]"}`}><span aria-hidden="true">{cat.icon}</span>{cat.name}<span className={activeCategory === cat.id ? "text-white/65" : "text-[#a4a89b]"}>{counts?.[cat.id] ?? 0}</span></button>)}</div>
  </div>
}
