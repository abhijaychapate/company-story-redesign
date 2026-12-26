import { useState } from 'react'
import { analyse } from './data'
export type Data = ReturnType<typeof analyse>
export function read(text: string): Data {
  if (!text.trim()) throw new Error('The input is empty. Choose a JSON file or paste its contents.')
  let json: unknown
  try { json = JSON.parse(text) } catch (e) { throw new Error(`This is not valid JSON. ${(e as Error).message}`) }
  return analyse(json)
}
export function longSample() {
  const filings = Array.from({ length: 2000 }, (_, i) => i < 30
    ? { id: `A${i}`, form: 'Accounts', filed: `${1997 + i}-10-30`, financial_year: `${1996 + i}-${String(1997 + i).slice(2)}`, unit: 'lakhs', revenue: 100 + i * 40, profit: i % 7 ? 8 + i : -12 }
    : { id: `E${i}`, form: 'Share allotment', filed: `${1997 + i % 30}-05-01`, shares: 1000, raised_inr: 100000 })
  return JSON.stringify({ company: 'The Extraordinarily Long Named Packaging, Printing, Logistics and Allied Industrial Services Company of Greater Western India Private Limited', filings })
}
const SAMPLES: [string, () => string][] = [
  ['Empty list', () => '{"company":"Empty Co","filings":[]}'],
  ['Broken JSON', () => '{"company":"Broken Co","filings":['],
  ['Wrong values', () => JSON.stringify({ filings: [null, { id: 'B1', form: 'Accounts', filed: '31/02/2024', financial_year: '2023-24', unit: 'dollars', revenue: 5, profit: 1 }, { id: 'B2', form: 'Accounts', filed: '2025-10-01', financial_year: '2024-25', unit: 'lakhs', revenue: 'many', profit: 1 }, { id: 'B3', form: 'Incorporation', filed: 'yesterday', directors: 'nobody' }] })],
  ['Very long', longSample],
]
const btn = 'border border-ink px-3 py-2 text-sm'
export function Loader({ load, reset, custom }: { load: (text: string) => string, reset: () => void, custom: boolean }) {
  const [text, setText] = useState(''), [msg, setMsg] = useState<[boolean, string]>([true, ''])
  const run = (t: string) => { const err = load(t); setMsg(err ? [false, `${err} The report on screen has not changed.`] : [true, 'Report updated. Scroll up to read it.']) }
  return <section id="try" className="mt-14"><h2 className="font-serif mb-2 text-2xl">Try your own filings</h2>
    <p className="text-slate text-sm">Your file is read in this browser and is not uploaded. Limit 5 MB.</p>
    <input type="file" accept=".json,application/json" aria-label="Choose a filings JSON file" className="my-3 block max-w-full text-sm" onChange={async e => {
      const f = e.target.files?.[0]; e.target.value = ''
      if (!f) return
      if (f.size > 5e6) return setMsg([false, 'That file is over 5 MB. Choose a smaller one.'])
      run(await f.text())
    }} />
    <textarea aria-label="Paste filings JSON" placeholder="Or paste JSON here" rows={4} className="border-ink/40 w-full border p-2 text-sm" value={text} onChange={e => setText(e.target.value)} />
    <button className={`${btn} bg-ink text-paper`} onClick={() => run(text)}>Read pasted JSON</button>
    <p className="mt-4 mb-2 text-sm">Or see how the page handles a problem:</p>
    <div className="flex flex-wrap gap-2">{SAMPLES.map(([n, make]) => <button key={n} className={btn} onClick={() => run(make())}>{n}</button>)}
      {custom && <button className={`${btn} bg-ink text-paper`} onClick={() => { reset(); setMsg([true, 'Back to the sample company.']) }}>Back to sample company</button>}</div>
    <p role="status" className={`mt-3 text-sm ${msg[0] ? 'text-teal' : 'text-loss'}`}>{msg[1]}</p>
  </section>
}
