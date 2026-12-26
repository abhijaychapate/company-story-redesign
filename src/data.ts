const MULT: Record<string, number> = { rupees: 1, lakhs: 1e5, crores: 1e7 }
export type Year = { fy: string; id?: string; rev?: number; profit?: number; was?: { id: string; rev: number; profit: number }; suspect?: boolean; filed?: string }
export type Issue = { id: string; text: string; level?: 'Critical' | 'Warning' | 'Note'; action?: string; effect?: string; open?: boolean }
export const inr = (n?: number) => n == null ? 'No data' : `${n < 0 ? '−' : ''}₹${(Math.abs(n) / (Math.abs(n) < 1e7 ? 1e5 : 1e7)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}\u00a0${Math.abs(n) < 1e7 ? 'lakh' : 'crore'}`
export const fyOf = (date: string) => { const y = +date.slice(0, 4) - (+date.slice(5, 7) < 4 ? 1 : 0); return `${y}-${String(y + 1).slice(2)}` }
const RULES: [RegExp, NonNullable<Issue['level']>, string, string, boolean][] = [
  [/^Date/, 'Note', 'Converted to one date format.', 'No figure changes.', false],
  [/^Duplicate/, 'Note', 'Second copy excluded.', 'The year is not counted twice.', false],
  [/^Later/, 'Note', 'Later filing used. Original kept for comparison.', 'Charts and growth use the revised figures.', false],
  [/^No accounts/, 'Warning', 'Left blank, not zero.', 'No growth is calculated across the gap.', true],
  [/revenue is out of line/, 'Critical', 'Filed value kept and marked. Confirm against the original AOC-4.', 'Growth into and out of this year is doubtful.', true],
  [/repaid before/, 'Critical', 'Both filings kept as supplied.', 'The loan’s history cannot be confirmed.', true],
  [/^No annual return/, 'Warning', 'Not filled in.', 'Shareholder changes cannot be dated.', true],
  [/part year/, 'Note', 'Growth after it is marked.', 'That comparison overstates growth.', false],
]

export function isoDate(s: unknown): string | null {
  if (typeof s !== 'string') return null
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  const v = m ? `${m[3]}-${m[2]}-${m[1]}` : s
  const d = new Date(v + 'T00:00:00Z')
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(+d) && d.toISOString().startsWith(v) ? v : null
}

export function analyse(raw: any) {
  if (!raw || !Array.isArray(raw.filings)) throw new Error('This file has no "filings" list.')
  if (!raw.filings.length) throw new Error('The filings list is empty.')
  const issues: Issue[] = [], seen = new Map<string, string>(), records: any[] = []
  raw.filings.forEach((f: any, i: number) => {
    const id = f?.id
    if (typeof id !== 'string' || typeof f.form !== 'string') return issues.push({ id: `row ${i + 1}`, text: 'Skipped: no filing ID or form type.' })
    const filed = isoDate(f.filed)
    if (!filed) issues.push({ id, text: `Unreadable filing date: ${f.filed}` })
    else if (filed !== f.filed) issues.push({ id, text: `Date ${f.filed} read as ${filed}.` })
    const rec = { ...f, filed: filed ?? '' }
    const key = JSON.stringify(Object.entries(rec).sort())
    if (seen.has(id)) return issues.push({ id, text: seen.get(id) === key ? 'Duplicate filing, counted once.' : 'Same ID with different contents. First copy used.' })
    seen.set(id, key); records.push(rec)
  })

  const byFy = new Map<number, Year>()
  records.filter(f => f.form === 'Accounts').sort((a, b) => a.filed.localeCompare(b.filed)).forEach(f => {
    const start = Number(String(f.financial_year).match(/^(\d{4})-\d{2}$/)?.[1]), m = MULT[f.unit]
    if (!(start > 1950 && start < 2100) || !m || !Number.isFinite(f.revenue) || !Number.isFinite(f.profit))
      return issues.push({ id: f.id, text: 'Accounts left out: missing figure, year or supported unit.' })
    const old = byFy.get(start)
    const next: Year = { fy: f.financial_year, id: f.id, filed: f.filed, rev: Math.round(f.revenue * m), profit: Math.round(f.profit * m) }
    if (old) { next.was = { id: old.id!, rev: old.rev!, profit: old.profit! }; issues.push({ id: f.id, text: `Later accounts replace ${old.id} for FY ${next.fy}.` }) }
    byFy.set(start, next)
  })

  const starts = [...byFy.keys()], years: Year[] = []
  if (starts.length) for (let y = Math.min(...starts); y <= Math.max(...starts); y++) {
    const fy = `${y}-${String(y + 1).slice(2)}`
    if (!byFy.has(y)) issues.push({ id: `FY ${fy}`, text: 'No accounts supplied.' })
    years.push(byFy.get(y) ?? { fy })
  }
  years.forEach((y, i) => {
    const a = years[i - 1]?.rev, b = years[i + 1]?.rev, r = y.rev
    if (r && a && b && r < a / 20 && r < b / 20 && r * 100 > a / 3 && r * 100 < b * 3) {
      y.suspect = true
      issues.push({ id: y.id!, text: `FY ${y.fy} revenue is out of line with both neighbours. The unit may be wrong (unconfirmed).` })
    }
  })
  const near = (p: any) => {
    const byId = [...records].sort((a, b) => a.id.localeCompare(b.id)), i = byId.indexOf(p), a = byId[i - 1]?.filed, b = byId[i + 1]?.filed
    return a > p.filed && b > p.filed ? ` Its ID sits between filings dated ${a} and ${b}, so the date may be wrong (IDs are not always in date order).` : ''
  }
  const loan = (form: string) => records.filter(f => f.form === form)
  loan('Loan repaid').forEach(p => {
    const reg = loan('Loan registered').find(l => l.lender === p.lender && l.amount_inr === p.amount_inr)
    if (reg && p.filed && p.filed < reg.filed) issues.push({ id: p.id, text: `Loan shows as repaid before it was registered (${reg.id}). Unresolved.${near(p)}` })
  })

  const inc = records.find(f => f.form === 'Incorporation' && f.filed)
  const part = inc && inc.filed.slice(5) !== '04-01' ? years.find(y => y.id && y.fy === fyOf(inc.filed)) : undefined
  if (part) issues.push({ id: part.id!, text: `FY ${part.fy} is a part year, from incorporation on ${inc.filed}.` })
  const returns = new Set(records.filter(f => f.form === 'Annual return').map(f => f.financial_year))
  const none = years.filter(y => !returns.has(y.fy)).map(y => y.fy)
  if (none.length) issues.push({ id: 'Annual returns', text: `No annual return supplied for FY ${none.join(', ')}.` })
  issues.forEach(x => { const r = RULES.find(r => r[0].test(x.text)); Object.assign(x, r ? { level: r[1], action: r[2], effect: r[3], open: r[4] } : { level: 'Warning', action: 'Kept aside or read with care. Check the source file.', effect: 'Figures may be incomplete.', open: true }) })

  const directors = new Set<string>()
  ;[...records].sort((a, b) => a.filed.localeCompare(b.filed)).forEach(f => {
    if (f.form === 'Incorporation') (Array.isArray(f.directors) ? f.directors : []).forEach((d: unknown) => directors.add(String(d)))
    if (f.form === 'Director joined') directors.add(String(f.name))
    if (f.form === 'Director left') directors.delete(f.name)
  })
  return {
    name: String(raw.company || 'Unnamed company'), note: typeof raw.note === 'string' ? raw.note : undefined,
    incorporated: records.find(f => f.form === 'Incorporation')?.filed as string | undefined,
    directors: [...directors], records, part: part?.fy, raw: raw.filings.filter((f: any) => f && typeof f === 'object') as any[], total: raw.filings.length, years, issues,
  }
}
export const change = (now?: number, before?: number) => now == null || !before || before < 0 ? null : (now - before) / before * 100
