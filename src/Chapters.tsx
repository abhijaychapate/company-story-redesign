import { useState } from 'react'
import { analyse, change, fyOf, type Year } from './data'
export type D = ReturnType<typeof analyse>
export type M = (n?: number) => string
export const day = (s: string) => s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Date unreadable'
export const KIND: Record<string, [string, string]> = { 'Incorporation': ['Incorporation', 'bg-ink'], 'Accounts': ['Accounts', 'bg-slate'], 'Annual return': ['Ownership', 'bg-violet-700'], 'Share allotment': ['Ownership', 'bg-violet-700'], 'Loan registered': ['Borrowing', 'bg-teal'], 'Loan repaid': ['Borrowing', 'bg-teal'], 'Director left': ['Management', 'bg-sky-700'], 'Director joined': ['Management', 'bg-sky-700'] }
export function filed(f: any) {
  if (f.form === 'Accounts') return `Filed as revenue ${f.revenue}, profit ${f.profit} (${f.unit})`
  return Object.entries(f).filter(([k]) => !['id', 'form', 'filed', 'financial_year'].includes(k)).map(([k, v]) => `${k.replace('_inr', ' (₹)').replace('_', ' ')}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'number' ? v.toLocaleString('en-IN') : String(v)}`).join(' · ')
}
const what = (f: any, m: M) => f.lender ? `${f.lender}, ${m(f.amount_inr)}` : f.form === 'Share allotment' ? `${Number(f.shares).toLocaleString('en-IN')} shares for ${m(f.raised_inr)}` : f.form === 'Annual return' ? `${f.shareholders} shareholders` : f.form === 'Incorporation' ? `Directors: ${[f.directors].flat().join(', ')}. Capital ${m(f.capital_inr)}` : f.form === 'Accounts' ? `Accounts for FY ${f.financial_year}` : String(f.name ?? '')

function title(years: Year[], i: number) {
  const y = years[i], p = years[i - 1]
  if (y.rev == null) return 'The missing year'
  if (y.suspect) return 'A number that needs a second look'
  if (i === 0) return 'The beginning'
  if (y.profit! < 0) return p?.profit! >= 0 ? 'Back to a loss' : 'A loss year'
  if (p?.rev == null) return 'After the gap'
  if (p.profit! < 0) return 'Back in profit'
  if (i === years.length - 1) return 'The latest chapter'
  return y.rev > p.rev ? 'Momentum' : 'Revenue eases'
}
function story(years: Year[], i: number, m: M) {
  const y = years[i], p = years[i - 1], g = change(y.rev, p?.rev)
  if (y.rev == null) return 'No accounts were supplied. We cannot say how the business did, so no growth is drawn across this year.'
  const rev = g == null ? `Reported revenue was ${m(y.rev)}` : `Reported revenue ${g >= 0 ? 'rose' : 'fell'} ${Math.abs(g).toFixed(1)}% to ${m(y.rev)}`
  const res = `${y.profit! < 0 ? 'a loss' : 'a profit'} of ${m(Math.abs(y.profit!))}`
  return `${rev}, with ${res}${p?.profit != null ? `, against ${p.profit < 0 ? 'a loss' : 'a profit'} of ${m(Math.abs(p.profit))} the year before` : ''}.${y.suspect || p?.suspect ? ' Treat this movement with caution: a unit is in doubt.' : ''}`
}

export function Chapters({ d, years, m }: { d: D, years: Year[], m: M }) {
  const [only, setOnly] = useState('All')
  const top = Math.max(1, ...years.map(y => y.rev ?? 0))
  const when = (f: any) => ['Accounts', 'Annual return'].includes(f.form) ? String(f.financial_year) : f.filed ? fyOf(f.filed) : ''
  return <section id="journey" className="mt-20">
    <h2 className="font-serif text-4xl sm:text-6xl">The journey, year by year</h2>
    <p className="text-slate mt-3 max-w-xl text-sm">The filings show what changed, not why. Dates are filing dates. Accounts and returns sit in the year they report on.</p>
    <nav aria-label="Years" className="bg-paper border-ink sticky top-0 z-10 mt-4 flex gap-1 overflow-x-auto border-b py-2 text-sm">{years.map(y => <a key={y.fy} href={`#fy${y.fy}`} className="hover:bg-ink hover:text-paper shrink-0 px-3 py-2">{y.fy}</a>)}</nav>
    <div className="mt-3 flex flex-wrap gap-2">{['All', 'Accounts', 'Ownership', 'Borrowing', 'Management'].map(k => <button key={k} aria-pressed={only === k} onClick={() => setOnly(k)} className={`rounded-full px-3 py-1.5 text-sm ${only === k ? 'bg-ink text-paper' : 'bg-ink/5'}`}>{k}</button>)}</div>
    {years.map((y, i) => {
      const events = d.records.filter(f => when(f) === y.fy && (only === 'All' || KIND[f.form]?.[0] === only)).sort((a, b) => a.filed.localeCompare(b.filed))
      const tone = y.rev == null ? 'border-2 border-dashed border-doubt' : y.suspect ? 'bg-amber-100/60' : y.profit! < 0 ? 'bg-red-100/50' : ''
      return <article key={y.fy} id={`fy${y.fy}`} className={`reveal border-ink/20 mt-6 scroll-mt-16 border-t px-3 py-10 lg:flex lg:gap-12 ${i % 2 ? 'lg:flex-row-reverse' : ''} ${tone}`}>
        <div className="lg:w-5/12">
          <p className="font-serif text-ink/25 text-6xl leading-none sm:text-8xl">{y.fy.slice(0, 4)}<span className="text-3xl">–{y.fy.slice(5)}</span></p>
          {y.rev != null && <><p className={`font-serif mt-4 text-5xl ${y.suspect ? 'text-doubt' : ''}`}>{m(y.rev)}</p>
            <div className="bg-ink/10 mt-2 h-3"><div className={`grow h-full ${y.suspect ? 'hatch' : 'bg-ink'}`} style={{ width: `${Math.max(1, y.rev / top * 100)}%` }} /></div>
            <p className="mt-3 text-sm"><b className={y.profit! < 0 ? 'text-loss' : 'text-teal'}>{y.profit! < 0 ? 'Loss' : 'Profit'} {m(Math.abs(y.profit!))}</b> · margin {y.rev > 0 ? `${(y.profit! / y.rev * 100).toFixed(1)}% (calculated)` : 'not available'} · filing {y.id}{y.was && `, replaces ${y.was.id} (revenue ${m(y.was.rev)})`}</p></>}
        </div>
        <div className="mt-5 lg:mt-0 lg:flex-1">
          <h3 className="font-serif text-3xl">{title(years, i)}</h3>
          <p className="mt-2 text-lg leading-relaxed">{story(years, i, m)}</p>
          <ol className="mt-5">{events.slice(0, 30).map((f, j) => <li key={j}><details className="border-ink/15 border-t py-3 text-sm">
            <summary className="flex cursor-pointer gap-3"><time className="w-24 shrink-0 font-semibold">{day(f.filed)}</time><span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${KIND[f.form]?.[1] ?? 'bg-slate'}`} /><span><b>{f.form}</b> · {what(f, m)} <span className="text-slate">({f.id})</span>{d.issues.some(x => x.open && (x.id === f.id || x.text.includes(f.id))) && <b className="text-doubt"> · Open question</b>}</span></summary>
            <p className="text-slate mt-2 sm:pl-32">{filed(f)}</p>
            {d.issues.filter(x => x.open && (x.id === f.id || x.text.includes(f.id))).map((x, k) => <a key={k} href="#behind" className="text-doubt block underline sm:pl-32">Open question: see Behind the numbers</a>)}
          </details></li>)}</ol>
          {events.length > 30 && <p className="text-slate text-sm">{events.length - 30} more in Filings.</p>}
        </div>
      </article>
    })}
  </section>
}

const ASK: [RegExp, string][] = [[/repaid before/, 'Ask for the bank’s closure letter and check the repayment date.'], [/out of line/, 'Ask for the signed AOC-4 and confirm the unit.'], [/^No accounts/, 'Ask for the audited accounts, or why there are none.'], [/annual return/, 'Ask for the missing returns or the shareholder register.']]
export function Behind({ d }: { d: D }) {
  const list = (open: boolean) => d.issues.filter(x => !!x.open === open).slice(0, 50)
  return <section id="behind" className="bg-ink text-paper mt-20 p-5 sm:p-10">
    <h2 className="font-serif text-4xl sm:text-5xl">Behind the numbers</h2>
    <div className="mt-8 grid gap-10 lg:grid-cols-[3fr_2fr]">
      <div><h3 className="text-lg font-semibold">Ask the company</h3>{!list(true).length && <p className="mt-3 text-sm">No open questions found.</p>}
        {list(true).map((x, i) => <div key={i} className={`mt-4 border-l-4 pl-4 ${x.level === 'Critical' ? 'border-red-400' : 'border-amber-300'}`}>
          <p className="text-xs">{x.level === 'Critical' ? 'Check first' : 'Gap'} · {x.id}</p><p className="font-serif text-xl">{x.text}</p>
          {d.raw.filter(r => r.id === x.id).slice(0, 1).map((r, k) => <p key={k} className="text-paper/70 text-sm">{filed(r)}, on {day(d.records.find(f => f.id === r.id)?.filed ?? '')}</p>)}
          <p className="text-sm">Why it matters: {x.effect}</p><p className="mt-1 text-sm font-semibold">Next step: {ASK.find(a => a[0].test(x.text))?.[1] ?? 'Check the source file.'}</p></div>)}</div>
      <div className="text-paper/75"><h3 className="text-lg font-semibold">Already handled</h3>
        {list(false).map((x, i) => <p key={i} className="border-paper/20 border-b py-3 text-sm"><b>{x.id}</b> · {x.text} {x.action}</p>)}</div>
    </div>
  </section>
}
