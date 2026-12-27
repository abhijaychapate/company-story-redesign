import { Component, useEffect, useState, type ReactNode } from 'react'
import { Loader, read } from './Loader'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/newsreader/500.css'
import { createRoot } from 'react-dom/client'
import { inr, analyse, type Year } from './data'
import { Filings } from './Sections'
import { Chapters, Behind, day, type D } from './Chapters'
import './index.css'

function Report({ d, custom }: { d: D, custom: boolean }) {
  const [unit, setUnit] = useState('auto')
  const [alt, setAlt] = useState(false)
  const m = (n?: number) => unit === 'auto' || n == null ? inr(n) : `${n < 0 ? '−' : ''}₹${(Math.abs(n) / (unit === 'lakh' ? 1e5 : 1e7)).toLocaleString('en-IN', { maximumFractionDigits: unit === 'lakh' ? 2 : 4 })}\u00a0${unit}`
  const years = d.years.map(y => alt && y.suspect ? { ...y, rev: y.rev! * 100, profit: y.profit! * 100 } : y)
  const have = years.filter(y => y.rev != null), first = have[0], last = have.at(-1)
  const losses = have.filter(y => y.profit! < 0), gaps = years.filter(y => y.rev == null)
  const list = (a: Year[]) => a.length > 3 ? `${a.length} years` : a.map(y => 'FY ' + y.fy).join(' and ')
  const top = Math.max(1, ...have.map(y => y.rev!)), far = Math.max(1, ...have.map(y => Math.abs(y.profit!)))
  const open = d.issues.filter(x => x.open).length
  const health = [
    ['Growth', first ? `Reported revenue was ${m(first.rev)} in FY ${first.fy} and ${m(last!.rev)} in FY ${last!.fy}.` : 'No usable accounts.'],
    ['Profitability', `${have.length - losses.length} of ${have.length} reported years show a profit.`],
    ['Watch', losses.length ? `Losses in ${list(losses)}.` : 'No reported losses.'],
    ['Unclear', `${gaps.length ? `No accounts for ${list(gaps)}. ` : ''}${open} open ${open === 1 ? 'question' : 'questions'} below.`],
  ]
  return <main id="overview" className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
    <header className="border-ink flex flex-wrap items-center justify-between gap-3 border-b-4 pb-3">
      <strong className="font-serif text-2xl">FileSure</strong>
      <nav className="order-last flex w-full gap-4 overflow-x-auto text-sm sm:order-none sm:w-auto">{[['overview', 'Overview'], ['journey', 'Journey'], ['behind', 'Questions'], ['filings', 'Filings'], ['try', 'Try a file']].map(([h, t]) => <a key={h} href={`#${h}`} className="shrink-0 py-1 hover:underline">{t}</a>)}</nav>
      <a className="bg-ink text-paper px-3 py-2 text-sm" href={`${import.meta.env.BASE_URL}filings.json`} download="filesure-original-filings.json">Download {custom ? 'sample' : 'the'} filings (JSON)</a>
    </header>
    <section className="py-10 sm:py-16">
      <p className="text-sm font-semibold">{d.name}</p>
      <p className="text-slate text-sm">{d.incorporated && `Incorporated ${day(d.incorporated)}. `}{d.note}</p>
      {first ? <h1 className="font-serif mt-6 text-5xl leading-none sm:text-8xl">{m(first.rev)}<span className="text-teal"> → </span><br />{m(last!.rev)}</h1> : <h1 className="font-serif mt-6 text-4xl">No revenue story yet</h1>}
      {first && <p className="mt-5 max-w-xl text-lg">Reported revenue, FY {first.fy} to FY {last!.fy}. The path was not unbroken{losses.length ? `: ${list(losses)} ended in a loss` : ''}.</p>}
      <dl className="mt-10 grid gap-x-10 sm:grid-cols-2">{health.map(([k, v]) => <div key={k} className="border-ink/20 border-t py-4"><dt className="font-serif text-2xl italic">{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
    <div className="flex flex-wrap items-center gap-2 text-sm"><span>Show money as</span>{['auto', 'lakh', 'crore'].map(u => <button key={u} aria-pressed={unit === u} onClick={() => setUnit(u)} className={`border-ink border px-3 py-1.5 capitalize ${unit === u ? 'bg-ink text-paper' : ''}`}>{u}</button>)}
      {d.years.some(y => y.suspect) && <label className="flex gap-2 sm:ml-4"><input type="checkbox" checked={alt} onChange={e => setAlt(e.target.checked)} />Read the doubtful year as 100 times larger (unconfirmed)</label>}</div>
    {have.length > 0 && <section className="mt-8" aria-label="Revenue and profit chart">
      <h2 className="font-serif text-3xl">The shape of it (₹)</h2>
      <div className="text-slate mt-3 grid grid-cols-[3.5rem_1fr_1fr] gap-3 text-xs"><span>Year</span><span>Revenue</span><span>Loss | Profit</span></div>
      {years.map(y => <a key={y.fy} href={`#fy${y.fy}`} className="hover:bg-ink/5 border-ink/10 grid grid-cols-[3.5rem_1fr_1fr] items-center gap-3 border-b py-2 text-xs">
        <b>{y.fy}</b>{y.rev == null ? <span className="text-doubt col-span-2 border border-dashed p-1">No accounts supplied</span> : <>
          <span><span className={`grow block h-3 ${y.suspect ? 'hatch' : 'bg-ink'}`} style={{ width: `${Math.max(1, y.rev / top * 100)}%` }} />{m(y.rev)}{y.suspect && ' ?'}</span>
          <span><span className="relative block h-3"><span className="bg-ink absolute left-1/2 h-4 w-px" /><span className={`grow absolute h-3 ${y.profit! < 0 ? 'bg-loss right-1/2' : 'bg-teal left-1/2'}`} style={{ width: `${Math.max(1, Math.abs(y.profit!) / far * 50)}%` }} /></span><span className={`block ${y.profit! < 0 ? 'text-loss text-left' : 'text-right'}`}>{m(y.profit)}</span></span></>}
      </a>)}
    </section>}
    <Chapters d={d} years={years} m={m} />
    <Behind d={d} />
    <Filings d={d} />
  </main>
}

function App() {
  const [sample, setSample] = useState<ReturnType<typeof analyse>>()
  const [own, setOwn] = useState<{ d: ReturnType<typeof analyse>, n: number }>()
  const [error, setError] = useState('')
 useEffect(() => {
  fetch(`${import.meta.env.BASE_URL}filings.json`)
    .then(r => {
      if (!r.ok) throw new Error('Failed to load filings.json')
      return r.text()
    })
    .then(t => setSample(read(t)))
    .catch(e => setError(e.message))
}, [])
  const load = (text: string) => { try { const d = read(text); setOwn(o => ({ d, n: (o?.n ?? 0) + 1 })); return '' } catch (e) { return (e as Error).message } }
  const d = own?.d ?? sample
  if (error) return <p role="alert" className="p-6">Could not read the filings. {error}</p>
  if (!d) return <p className="p-6">Reading filings…</p>
  return <><Safe key={own ? "own" : "sample"}><Report key={own?.n ?? 0} d={d} custom={!!own} /></Safe>
    <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-8"><Loader load={load} reset={() => setOwn(undefined)} custom={!!own} /></div></>
}
class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <p role="alert" className="p-6">This file has a structure the page cannot show. Reload to return to the sample company.</p> : this.props.children }
}
createRoot(document.getElementById('root')!).render(<App />)
 