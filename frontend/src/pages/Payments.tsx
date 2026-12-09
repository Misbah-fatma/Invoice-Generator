import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Trash } from 'lucide-react'
import { Button, Card, Field, iconButtonClass, inputClass, PageHeader } from '../components/ui.tsx'
import { calcDocument } from '../lib/calc.ts'
import { formatDate, money, todayISO } from '../lib/format.ts'
import { useStore } from '../lib/store.tsx'
import type { DocKind } from '../lib/types.ts'

export function Payments({ direction }: { direction: 'in' | 'out' }) {
  const { state, recordPayment, deletePayment } = useStore()
  const [params] = useSearchParams()
  const incoming = direction === 'in'
  const kind: DocKind = incoming ? 'invoice' : 'purchase'
  const preset = params.get('invoice') ?? ''
  const [documentId, setDocumentId] = useState(preset)
  const [date, setDate] = useState(todayISO())
  const [method, setMethod] = useState('Bank transfer')
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const openDocs = state.documents.filter((doc) => doc.kind === kind && doc.status !== 'draft' && doc.status !== 'paid')
  const selected = state.documents.find((doc) => doc.id === documentId)
  const room = selected ? Math.max(0, calcDocument(selected).grand - (selected.amountPaid || 0)) : 0
  const payments = useMemo(
    () => state.payments.filter((item) => item.direction === direction),
    [direction, state.payments],
  )

  function partyName(id: string) {
    if (incoming) return state.clients.find((item) => item.id === id)?.name || '—'
    return state.suppliers.find((item) => item.id === id)?.name || '—'
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!selected) {
      setError(incoming ? 'Choose an invoice.' : 'Choose a purchase order.')
      return
    }
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    const saved = recordPayment({
      direction,
      date,
      partyId: incoming ? selected.clientId : selected.supplierId,
      documentId: selected.id,
      method,
      reference,
      amount: value,
      notes,
    })
    if (!saved) {
      setError('Nothing left to allocate on that document.')
      return
    }
    setError('')
    setAmount('')
    setReference('')
    setNotes('')
  }

  return (
    <div>
      <PageHeader
        title={incoming ? 'Payments Receivable' : 'Payments'}
        subtitle={
          incoming
            ? 'Record money received against issued invoices.'
            : 'Record money paid against issued purchase orders.'
        }
      />
      <div className="grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold">{incoming ? 'Record receipt' : 'Record payment'}</h2>
          <form className="space-y-4" onSubmit={submit}>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Field label={incoming ? 'Invoice' : 'Purchase order'} required>
              <select className={inputClass} value={documentId} onChange={(e) => setDocumentId(e.target.value)}>
                <option value="">Select</option>
                {openDocs.map((doc) => {
                  const name = incoming ? partyName(doc.clientId) : partyName(doc.supplierId)
                  const due = calcDocument(doc).grand - (doc.amountPaid || 0)
                  return (
                    <option key={doc.id} value={doc.id}>
                      {doc.number} · {name} · {money(due)}
                    </option>
                  )
                })}
              </select>
            </Field>
            <Field label="Date" required>
              <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Method">
              <select className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>
                {['Bank transfer', 'Cash', 'Card', 'Cheque'].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="Reference">
              <input className={inputClass} value={reference} onChange={(e) => setReference(e.target.value)} />
            </Field>
            <Field label="Amount" hint={selected ? `Open balance ${money(room)}` : undefined} required>
              <input
                type="number"
                min={0}
                step="0.01"
                className={inputClass}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Notes">
              <input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            <Button type="submit">{incoming ? 'Save receipt' : 'Save payment'}</Button>
          </form>
        </Card>
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="text-left text-gray-500">
                <tr>
                  {['Number', incoming ? 'Client' : 'Supplier', 'Date', 'Method', 'Amount', ''].map((heading) => (
                    <th key={heading} className="px-5 py-3 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-t border-gray-100 dark:border-gray-800">
                    <td className="px-5 py-3">
                      <div className="font-medium">{payment.number}</div>
                      <div className="text-xs text-gray-500">
                        {state.documents.find((doc) => doc.id === payment.documentId)?.number || payment.reference || '—'}
                      </div>
                    </td>
                    <td className="px-5 py-3">{partyName(payment.partyId)}</td>
                    <td className="px-5 py-3 whitespace-nowrap">{formatDate(payment.date)}</td>
                    <td className="px-5 py-3">{payment.method}</td>
                    <td className="px-5 py-3 font-medium whitespace-nowrap">{money(payment.amount)}</td>
                    <td className="px-5 py-3">
                      <button type="button" className={iconButtonClass} aria-label="Delete payment" onClick={() => deletePayment(payment.id)}>
                        <Trash size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {!payments.length && (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-gray-500">
                      No payments recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
