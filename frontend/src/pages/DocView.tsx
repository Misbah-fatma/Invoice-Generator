import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Copy, Pencil, Printer } from 'lucide-react'
import { Paper } from '../components/Paper.tsx'
import { Banner, Button, buttonClass, PageHeader, StatusBadge } from '../components/ui.tsx'
import { calcDocument } from '../lib/calc.ts'
import { money, STATUS_LABEL } from '../lib/format.ts'
import { DOC_META, manualStatuses } from '../lib/meta.ts'
import { qrImage, zatcaTlvBase64 } from '../lib/qr.ts'
import { useStore } from '../lib/store.tsx'
import type { DocKind, DocStatus } from '../lib/types.ts'
import { invoiceBalance, isEditable } from '../lib/workflow.ts'

export function DocView({ kind }: { kind: DocKind }) {
  const { id } = useParams()
  return <DocScreen key={`${kind}:${id ?? ''}`} kind={kind} />
}

function DocScreen({ kind }: { kind: DocKind }) {
  const meta = DOC_META[kind]
  const { id } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { state, setStatus, setPayment, duplicate, convert, creditFrom } = useStore()
  const doc = state.documents.find((item) => item.id === id && item.kind === kind)
  const client = state.clients.find((item) => item.id === doc?.clientId)
  const supplier = state.suppliers.find((item) => item.id === doc?.supplierId)
  const party = meta.party === 'supplier' ? supplier : client
  const source = state.documents.find((item) => item.id === doc?.sourceId)
  const children = state.documents.filter((item) => item.sourceId === doc?.id)
  const totals = doc ? calcDocument(doc) : null
  const grand = totals?.grand ?? 0
  const vatTotal = totals?.vat ?? 0
  const [qr, setQr] = useState('')
  const [qrReady, setQrReady] = useState(kind !== 'invoice' && kind !== 'credit')
  const [paid, setPaid] = useState(doc?.amountPaid ?? 0)
  const printed = useRef(false)

  useEffect(() => {
    if (!doc || (doc.kind !== 'invoice' && doc.kind !== 'credit')) return
    let cancel = false
    const payload = zatcaTlvBase64({
      seller: state.company.nameAr || state.company.name,
      vat: state.company.vatNumber,
      time: doc.issuedAt || `${doc.date}T00:00:00Z`,
      total: grand.toFixed(2),
      vatTotal: vatTotal.toFixed(2),
    })
    qrImage(payload)
      .then((url) => {
        if (!cancel) setQr(url)
      })
      .catch(() => {
        if (!cancel) setQr('')
      })
      .finally(() => {
        if (!cancel) setQrReady(true)
      })
    return () => {
      cancel = true
    }
  }, [
    doc,
    grand,
    vatTotal,
    state.company.name,
    state.company.nameAr,
    state.company.vatNumber,
  ])

  useEffect(() => {
    if (printed.current || params.get('print') !== '1' || !doc || !qrReady) return
    printed.current = true
    const timer = window.setTimeout(() => window.print(), 300)
    return () => window.clearTimeout(timer)
  }, [params, doc, qrReady])

  if (!doc || !totals) {
    return (
      <PageHeader
        title="Document not found"
        subtitle="It may have been deleted from this browser."
        back={
          <Link to={meta.path} className="inline-flex items-center gap-1 text-sm text-gray-500">
            <ArrowLeft size={16} /> Back to {meta.title}
          </Link>
        }
      />
    )
  }

  const balance = doc.kind === 'invoice' ? invoiceBalance(doc, state.documents) : 0
  const statuses = manualStatuses(doc.kind, doc.status)
  const canConvert = doc.status !== 'rejected' && doc.status !== 'expired' && doc.status !== 'converted'

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title={doc.number}
          subtitle={doc.subject || meta.singular}
          back={
            <Link to={meta.path} className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-800">
              <ArrowLeft size={16} /> Back to {meta.title}
            </Link>
          }
          action={
            <div className="flex flex-wrap gap-2">
              {isEditable(doc) && (
                <Link to={`${meta.path}/${doc.id}/edit`} className={buttonClass('secondary')}>
                  <Pencil size={16} /> Edit
                </Link>
              )}
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer size={16} /> Print
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  const copy = duplicate(doc.id)
                  if (copy) navigate(`${DOC_META[copy.kind].path}/${copy.id}/edit`)
                }}
              >
                <Copy size={16} /> Duplicate
              </Button>
            </div>
          }
        />
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <StatusBadge status={doc.status} />
          <span className="text-sm text-gray-500">Total {money(totals.grand)}</span>
          {doc.kind === 'invoice' && doc.status !== 'draft' && (
            <span className="text-sm text-gray-500">Balance {money(balance)}</span>
          )}
        </div>
        {(doc.kind === 'invoice' || doc.kind === 'credit') && (
          <div className="mb-4">
            <Banner>
              This QR is a local Phase 1 TLV preview. Invoice Generator does not sign the invoice or send it to the
              ZATCA FATOORA portal.
            </Banner>
          </div>
        )}
        <div className="mb-4 flex flex-wrap gap-2">
          {statuses.length > 1 && (
            <label className="flex items-center gap-2 text-sm text-gray-600">
              Status
              <select
                className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                value={doc.status}
                onChange={(event) => setStatus(doc.id, event.target.value as DocStatus)}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABEL[status]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {doc.kind === 'invoice' && doc.status === 'draft' && (
            <Button onClick={() => setStatus(doc.id, 'issued')}>Issue invoice</Button>
          )}
          {doc.kind === 'credit' && doc.status === 'draft' && (
            <Button onClick={() => setStatus(doc.id, 'issued')}>Issue credit note</Button>
          )}
          {doc.kind === 'purchase' && doc.status === 'draft' && (
            <Button onClick={() => setStatus(doc.id, 'issued')}>Issue purchase order</Button>
          )}
          {doc.kind === 'debit' && doc.status === 'draft' && (
            <Button onClick={() => setStatus(doc.id, 'issued')}>Issue debit note</Button>
          )}
          {doc.kind === 'delivery' && doc.status === 'draft' && (
            <Button onClick={() => setStatus(doc.id, 'issued')}>Mark delivered</Button>
          )}
          {canConvert && (doc.kind === 'quotation' || doc.kind === 'proforma') && (
            <Button
              onClick={() => {
                const created = convert(doc.id, 'invoice')
                if (created) navigate(`/invoices/${created.id}`)
              }}
            >
              Convert to invoice
            </Button>
          )}
          {canConvert && doc.kind === 'quotation' && !children.some((item) => item.kind === 'proforma') && (
            <Button
              variant="secondary"
              onClick={() => {
                const created = convert(doc.id, 'proforma')
                if (created) navigate(`/proforma/${created.id}`)
              }}
            >
              Create proforma
            </Button>
          )}
          {doc.kind === 'invoice' && doc.status !== 'draft' && (
            <Button
              variant="secondary"
              onClick={() => {
                const created = creditFrom(doc.id)
                if (created) navigate(`/credit-notes/${created.id}/edit`)
              }}
            >
              Create credit note
            </Button>
          )}
        </div>
        {doc.kind === 'invoice' && doc.status !== 'draft' && (
          <form
            className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]"
            onSubmit={(event) => {
              event.preventDefault()
              setPayment(doc.id, paid)
            }}
          >
            <label className="text-sm">
              <span className="mb-1.5 block font-medium">Amount received</span>
              <input
                className="h-11 w-40 rounded-lg border border-gray-300 px-3 dark:border-gray-700 dark:bg-gray-900"
                type="number"
                min={0}
                step="0.01"
                value={paid}
                onChange={(event) => setPaid(Number(event.target.value))}
              />
            </label>
            <Button type="submit">Save receipt</Button>
          </form>
        )}
        {(source || children.length > 0) && (
          <div className="mb-4 flex flex-wrap gap-3 text-sm">
            {source && (
              <Link className="font-medium text-brand-600" to={`${DOC_META[source.kind].path}/${source.id}`}>
                From {source.number}
              </Link>
            )}
            {children.map((child) => (
              <Link key={child.id} className="font-medium text-brand-600" to={`${DOC_META[child.kind].path}/${child.id}`}>
                {DOC_META[child.kind].singular} {child.number}
              </Link>
            ))}
          </div>
        )}
        {doc.notes && (
          <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
            Internal note: {doc.notes}
          </p>
        )}
      </div>
      <Paper
        doc={doc}
        party={party}
        company={state.company}
        totals={totals}
        qr={qr}
        sourceNumber={source?.number}
      />
    </div>
  )
}
