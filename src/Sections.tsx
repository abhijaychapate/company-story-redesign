import { useState } from 'react'
import { isoDate } from './data'
import { KIND, day, filed, type D } from './Chapters'
type P = { d: D }
const H = ({ children }: { children: string }) => <h2 className="font-serif mt-20 mb-4 text-4xl">{children}</h2>
const field = 'border border-ink/40 bg-transparent px-3 py-2 text-sm min-w-0'
export function Filings({ d }: P) {
  const [q, setQ] = useState(''), [form, setForm] = useState(''), [year, setYear] = useState(''), [flag, setFlag] = useState(''), [newest, setNewest] = useState(false), [n, setN] = useState(50)
  const first = new Map<unknown, number>()
  d.raw.forEach((f, i) => { if (!first.has(f.id)) first.set(f.id, i) })
  const rows = d.raw.map((f, i) => ({ f, i, date: isoDate(f.filed) ?? '',
    status: first.get(f.id)! < i ? 'Duplicate ID' : d.years.some(y => y.was?.id === f.id) ? 'Replaced' : d.records.some(r => r.id === f.id) ? 'Used' : 'Skipped',
    flagged: d.issues.some(x => x.open && (x.id === f.id || x.text.includes(String(f.id)))) }))
  const shown = rows.filter(r => String(r.f.id ?? '').toLowerCase().includes(q.trim().toLowerCase()) && (!form || r.f.form === form) && (!year || r.f.financial_year === year) && (!flag || r.flagged === (flag === 'yes')))
    .sort((a, b) => (newest ? -1 : 1) * a.date.localeCompare(b.date))
  const pick = (label: string, value: string, set: (v: string) => void, options: string[][]) =>
    <select aria-label={label} className={field} value={value} onChange={e => set(e.target.value)}><option value="">{label}</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
  const uniq = (k: string) => [...new Set(d.raw.map(f => f[k]).filter(Boolean).map(String))].sort().map(v => [v, v])
  return <section id="filings"><H>All filings</H>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      <input aria-label="Search by filing ID" placeholder="Search filing ID" className={field} value={q} onChange={e => setQ(e.target.value)} />
      {pick('All forms', form, setForm, uniq('form'))}{pick('All years', year, setYear, uniq('financial_year'))}{pick('Any status', flag, setFlag, [['yes', 'Open question'], ['no', 'No open question']])}
      <button className={field} onClick={() => setNewest(!newest)}>{newest ? 'Newest first' : 'Oldest first'}</button>
    </div>
    <p aria-live="polite" className="text-slate my-2 text-sm">{shown.length} of {rows.length} records</p>
    <div aria-hidden className="border-ink hidden grid-cols-6 gap-x-3 border-b pb-2 text-xs font-semibold sm:grid"><span>Filing ID</span><span>Form</span><span>Filed on</span><span>Report year</span><span>Category, use</span><span>Check</span></div>
    {!shown.length && <p className="text-sm">No filings match. Clear the search or a filter.</p>}
    {shown.slice(0, n).map(r => <details key={r.i} className="border-ink/15 border-b py-2 text-sm">
      <summary className="grid cursor-pointer grid-cols-2 gap-x-3 sm:grid-cols-6"><b>{String(r.f.id ?? 'No ID')}</b><span>{String(r.f.form ?? 'Unknown form')}</span><span>{day(r.date)}</span><span>{r.f.financial_year ? `FY ${r.f.financial_year}` : 'No year'}</span><span>{KIND[r.f.form]?.[0] ?? 'Other'}, {r.status.toLowerCase()}</span><span className={r.flagged ? 'text-doubt' : 'text-slate'}>{r.flagged ? 'Open question' : '–'}</span></summary>
      <p className="text-slate mt-2">{filed(r.f)}</p>
    </details>)}
    {shown.length > n && <button className={`${field} mt-3`} onClick={() => setN(n + 100)}>Show more</button>}
  </section>
}
