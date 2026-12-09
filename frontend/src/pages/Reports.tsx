import { useMemo, useState, type FormEvent } from 'react'
import { Button, Card, Field, inputClass, PageHeader } from '../components/ui.tsx'
import { CHART, buildLedger, clientStatement, profitAndLoss, supplierStatement, trialBalance, vatSummary } from '../lib/books.ts'
import { round2 } from '../lib/calc.ts'
import { formatDate, money, todayISO } from '../lib/format.ts'
import { useStore } from '../lib/store.tsx'
import type { ManualJournal } from '../lib/types.ts'

type View = 'pnl' | 'trial' | 'balance' | 'client' | 'chart' | 'supplier' | 'journals' | 'vat'

const TITLES: Record<View, [string, string]> = {
  pnl: ['Profit & Loss', 'Income, purchases, and posted expenses.'],
  trial: ['Trial Balance', 'Debit and credit totals for every account.'],
  balance: ['Balance Sheet', 'Assets, liabilities, and equity, including the current result.'],
  client: ['Client Statement', 'Invoices, credit notes, and receipts for one client.'],
  chart: ['Chart of Accounts', 'The accounts these reports post to.'],
  supplier: ['Supplier Statement', 'Purchase orders, debit notes, and payments for one supplier.'],
  journals: ['Journal Entries', 'Manual adjustments. Debits must equal credits.'],
  vat: ['VAT Returns Summary', 'Output VAT from sales minus input VAT from purchases and expenses.'],
}

export function Reports({ view }: { view: View }) {
  const { state } = useStore()
  const entries = useMemo(() => buildLedger(state), [state])
  const rows = useMemo(() => trialBalance(entries), [entries])
  const pnl = useMemo(() => profitAndLoss(entries), [entries])
  const vat = useMemo(() => vatSummary(entries), [entries])
  const [title, subtitle] = TITLES[view]

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <p className="mb-4 text-sm text-gray-500">
        Figures are calculated in this browser from issued documents, payments, and posted expenses. Nothing is filed
        with ZATCA.
      </p>
      {view === 'pnl' && <ProfitTable pnl={pnl} />}
      {view === 'trial' && <Trial rows={rows} />}
      {view === 'balance' && <Balance rows={rows} profit={pnl.profit} />}
      {view === 'chart' && <Trial rows={rows} />}
      {view === 'vat' && <Vat vat={vat} />}
      {view === 'client' && <PartyStatement mode="client" />}
      {view === 'supplier' && <PartyStatement mode="supplier" />}
      {view === 'journals' && <Journals />}
    </div>
  )
}

function MoneyRow({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-2 ${strong ? 'border-t border-gray-200 pt-3 font-semibold dark:border-gray-800' : ''}`}>
      <span>{label}</span>
      <span>{money(value)}</span>
    </div>
  )
}

function ProfitTable({ pnl }: { pnl: { income: number; purchases: number; expenses: number; profit: number } }) {
  return (
    <Card className="max-w-xl p-5 text-sm">
      <MoneyRow label="Sales" value={pnl.income} />
      <MoneyRow label="Purchases" value={pnl.purchases} />
      <MoneyRow label="Operating expenses" value={pnl.expenses} />
      <MoneyRow label="Profit" value={pnl.profit} strong />
    </Card>
  )
}

function Trial({ rows }: { rows: ReturnType<typeof trialBalance> }) {
  const debit = round2(rows.reduce((sum, row) => sum + row.debit, 0))
  const credit = round2(rows.reduce((sum, row) => sum + row.credit, 0))
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-gray-500">
            <tr>
              {['Code', 'Account', 'Type', 'Debit', 'Credit'].map((heading) => (
                <th key={heading} className="px-5 py-3 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.code} className="border-t border-gray-100 dark:border-gray-800">
                <td className="px-5 py-3">{row.code}</td>
                <td className="px-5 py-3">{row.name}</td>
                <td className="px-5 py-3 capitalize">{row.type}</td>
                <td className="px-5 py-3">{row.debit ? money(row.debit) : '—'}</td>
                <td className="px-5 py-3">{row.credit ? money(row.credit) : '—'}</td>
              </tr>
            ))}
            <tr className="border-t border-gray-200 font-semibold dark:border-gray-700">
              <td className="px-5 py-3" colSpan={3}>
                Total
              </td>
              <td className="px-5 py-3">{money(debit)}</td>
              <td className="px-5 py-3">{money(credit)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function Balance({ rows, profit }: { rows: ReturnType<typeof trialBalance>; profit: number }) {
  const assets = round2(rows.filter((row) => row.type === 'asset').reduce((sum, row) => sum + row.debit - row.credit, 0))
  const liabilities = round2(
    rows.filter((row) => row.type === 'liability').reduce((sum, row) => sum + row.credit - row.debit, 0),
  )
  const equity = round2(rows.filter((row) => row.type === 'equity').reduce((sum, row) => sum + row.credit - row.debit, 0) + profit)
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-5 text-sm">
        <h2 className="mb-2 font-semibold">Assets</h2>
        {rows
          .filter((row) => row.type === 'asset')
          .map((row) => (
            <MoneyRow key={row.code} label={row.name} value={round2(row.debit - row.credit)} />
          ))}
        <MoneyRow label="Total assets" value={assets} strong />
      </Card>
      <Card className="p-5 text-sm">
        <h2 className="mb-2 font-semibold">Liabilities and equity</h2>
        {rows
          .filter((row) => row.type === 'liability')
          .map((row) => (
            <MoneyRow key={row.code} label={row.name} value={round2(row.credit - row.debit)} />
          ))}
        <MoneyRow label="Current earnings" value={profit} />
        <MoneyRow label="Total liabilities and equity" value={round2(liabilities + equity)} strong />
      </Card>
    </div>
  )
}

function Vat({ vat }: { vat: { output: number; input: number; payable: number } }) {
  return (
    <Card className="max-w-xl p-5 text-sm">
      <MoneyRow label="Output VAT" value={vat.output} />
      <MoneyRow label="Input VAT" value={vat.input} />
      <MoneyRow label={vat.payable >= 0 ? 'VAT payable' : 'VAT refundable'} value={Math.abs(vat.payable)} strong />
    </Card>
  )
}

function PartyStatement({ mode }: { mode: 'client' | 'supplier' }) {
  const { state } = useStore()
  const people = mode === 'client' ? state.clients : state.suppliers
  const [id, setId] = useState(people[0]?.id ?? '')
  const rows = mode === 'client' ? clientStatement(state, id) : supplierStatement(state, id)
  return (
    <Card>
      <div className="border-b border-gray-200 p-4 dark:border-gray-800">
        <select className={`${inputClass} max-w-sm`} value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Select</option>
          {people.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-gray-500">
            <tr>
              {['Date', 'Reference', 'Details', 'Debit', 'Credit', 'Balance'].map((heading) => (
                <th key={heading} className="px-5 py-3 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-gray-100 dark:border-gray-800">
                <td className="px-5 py-3 whitespace-nowrap">{formatDate(row.date)}</td>
                <td className="px-5 py-3">{row.ref}</td>
                <td className="px-5 py-3">{row.memo}</td>
                <td className="px-5 py-3">{row.debit ? money(row.debit) : '—'}</td>
                <td className="px-5 py-3">{row.credit ? money(row.credit) : '—'}</td>
                <td className="px-5 py-3 font-medium">{money(row.balance)}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-gray-500">
                  No movements for this account.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function Journals() {
  const { state, saveJournal, deleteJournal } = useStore()
  const [memo, setMemo] = useState('')
  const [date, setDate] = useState(todayISO())
  const [lines, setLines] = useState<ManualJournal['lines']>([
    { account: '1100', debit: 0, credit: 0 },
    { account: '3100', debit: 0, credit: 0 },
  ])
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const message = saveJournal({
      id: crypto.randomUUID(),
      date,
      memo,
      lines: lines.map((line) => ({ ...line, debit: round2(line.debit), credit: round2(line.credit) })),
    })
    setError(message ?? '')
    if (!message) setMemo('')
  }

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <form className="space-y-4" onSubmit={submit}>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date">
              <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Memo">
              <input className={inputClass} value={memo} onChange={(e) => setMemo(e.target.value)} />
            </Field>
          </div>
          {lines.map((line, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_140px_140px]">
              <select
                className={inputClass}
                value={line.account}
                onChange={(e) => setLines(lines.map((item, i) => (i === index ? { ...item, account: e.target.value } : item)))}
              >
                {CHART.map((account) => (
                  <option key={account.code} value={account.code}>
                    {account.code} · {account.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                step="0.01"
                className={inputClass}
                placeholder="Debit"
                value={line.debit || ''}
                onChange={(e) =>
                  setLines(lines.map((item, i) => (i === index ? { ...item, debit: Number(e.target.value) } : item)))
                }
              />
              <input
                type="number"
                min={0}
                step="0.01"
                className={inputClass}
                placeholder="Credit"
                value={line.credit || ''}
                onChange={(e) =>
                  setLines(lines.map((item, i) => (i === index ? { ...item, credit: Number(e.target.value) } : item)))
                }
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => setLines([...lines, { account: '1100', debit: 0, credit: 0 }])}
            >
              Add line
            </Button>
            <Button type="submit">Save journal</Button>
          </div>
        </form>
      </Card>
      <Card>
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {state.journals.map((journal) => (
            <li key={journal.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
              <div>
                <div className="font-medium">{journal.memo || 'Journal'}</div>
                <div className="text-xs text-gray-500">
                  {formatDate(journal.date)} · {journal.lines.length} lines
                </div>
              </div>
              <button type="button" className="text-sm text-red-600" onClick={() => deleteJournal(journal.id)}>
                Delete
              </button>
            </li>
          ))}
          {!state.journals.length && <li className="px-5 py-8 text-center text-sm text-gray-500">No manual journals.</li>}
        </ul>
      </Card>
    </div>
  )
}
