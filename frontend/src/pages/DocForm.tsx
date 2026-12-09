import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash } from 'lucide-react'
import { blankClient, blankProduct, ClientEditor, ProductEditor } from '../components/editors.tsx'
import {
  Banner,
  Button,
  Card,
  Field,
  inputClass,
  Modal,
  PageHeader,
  SectionTitle,
} from '../components/ui.tsx'
import { calcDocument } from '../lib/calc.ts'
import { blankDocument, blankLine, nextNumber } from '../lib/factory.ts'
import { addDays, money, moneyPlain } from '../lib/format.ts'
import { DOC_META } from '../lib/meta.ts'
import { useStore } from '../lib/store.tsx'
import type { DocKind, Line, SalesDoc } from '../lib/types.ts'
import { isEditable } from '../lib/workflow.ts'

export function DocForm({ kind }: { kind: DocKind }) {
  const { id } = useParams()
  return <DocEditor key={`${kind}:${id ?? 'new'}`} kind={kind} id={id} />
}

function DocEditor({ kind, id }: { kind: DocKind; id?: string }) {
  const meta = DOC_META[kind]
  const navigate = useNavigate()
  const { state, saveDocument, saveClient, saveProduct, saveSupplier, setStatus } = useStore()
  const existing = id ? state.documents.find((doc) => doc.id === id && doc.kind === kind) : undefined
  const [doc, setDoc] = useState<SalesDoc | null>(() => {
    if (!id) return blankDocument(kind, nextNumber(state.documents, kind), state.company)
    return existing ? structuredClone(existing) : null
  })
  const [error, setError] = useState('')
  const [clientOpen, setClientOpen] = useState(false)
  const [supplierOpen, setSupplierOpen] = useState(false)
  const [supplierName, setSupplierName] = useState('')
  const [productFor, setProductFor] = useState<string | null>(null)

  const totals = useMemo(() => (doc ? calcDocument(doc) : null), [doc])
  const client = state.clients.find((item) => item.id === doc?.clientId)
  const invoices = state.documents.filter((item) => item.kind === 'invoice' && item.status !== 'draft')

  useEffect(() => {
    if (existing && !isEditable(existing)) {
      navigate(`${meta.path}/${existing.id}`, { replace: true })
    }
  }, [existing, meta.path, navigate])

  if (existing && !isEditable(existing)) return null

  if (!doc || !totals) {
    return (
      <PageHeader
        title="Document not found"
        subtitle="It may have been deleted from this browser."
        back={<BackLink to={meta.path} label={meta.title} />}
      />
    )
  }

  function update(patch: Partial<SalesDoc>) {
    setDoc((current) => (current ? { ...current, ...patch } : current))
  }

  function updateLine(lineId: string, patch: Partial<Line>) {
    setDoc((current) =>
      current
        ? { ...current, lines: current.lines.map((line) => (line.id === lineId ? { ...line, ...patch } : line)) }
        : current,
    )
  }

  function applyProduct(lineId: string, productId: string) {
    const product = state.products.find((item) => item.id === productId)
    updateLine(
      lineId,
      product
        ? {
            productId,
            sku: product.sku,
            description: product.name,
            descriptionAr: product.nameAr,
            uom: product.uom,
            unitPrice: meta.party === 'supplier' ? product.purchasePrice || product.price : product.price,
            vatRate: product.vatRate,
          }
        : { productId: '' },
    )
  }

  function addLine() {
    setDoc((current) => (current ? { ...current, lines: [...current.lines, blankLine()] } : current))
  }

  function removeLine(lineId: string) {
    setDoc((current) => {
      if (!current) return current
      const lines = current.lines.filter((line) => line.id !== lineId)
      return { ...current, lines: lines.length ? lines : [blankLine()] }
    })
  }

  function selectSource(invoiceId: string) {
    if (!doc) return
    const invoice = state.documents.find((item) => item.id === invoiceId)
    if (!invoice) {
      update({ sourceId: '' })
      return
    }
    const hasLines = doc.lines.some((line) => line.description.trim())
    if (hasLines && doc.sourceId && doc.sourceId !== invoiceId) {
      const ok = window.confirm('Replace the current items with the lines from this invoice?')
      if (!ok) return
    }
    update({
      sourceId: invoice.id,
      clientId: invoice.clientId,
      supplierId: invoice.supplierId,
      attention: invoice.attention,
      subject: doc.subject || `${kind === 'debit' ? 'Debit' : 'Credit'} for ${invoice.number}`,
      overallDiscountPct: invoice.overallDiscountPct,
      invoiceType: invoice.invoiceType,
      lines: invoice.lines.map((line) => ({ ...line, id: crypto.randomUUID() })),
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!doc) return
    const issue = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('data-issue') === '1'
    if (meta.party === 'supplier') {
      if (!doc.supplierId) {
        setError('Choose a supplier.')
        return
      }
    } else if (!doc.clientId) {
      setError('Choose a client.')
      return
    }
    if (meta.hasSource && !doc.sourceId) {
      setError(kind === 'debit' ? 'Choose the purchase order this debit note adjusts.' : 'Choose the invoice this credit note adjusts.')
      return
    }
    const lines = doc.lines.filter((line) => line.description.trim())
    if (!lines.length) {
      setError('Add at least one item with a description.')
      return
    }
    const saved: SalesDoc = {
      ...doc,
      lines,
      subject: doc.subject.trim(),
      updatedAt: new Date().toISOString(),
    }
    saveDocument(saved)
    if (issue) setStatus(saved.id, 'issued')
    navigate(`${meta.path}/${saved.id}`)
  }

  return (
    <form onSubmit={submit}>
      <PageHeader
        title={existing ? `Edit ${meta.singular}` : meta.create}
        subtitle={meta.prepare}
        back={<BackLink to={meta.path} label={meta.title} />}
      />
      {error && (
        <div className="mb-4">
          <Banner tone="error">{error}</Banner>
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <Card className="p-5">
            <SectionTitle>{meta.singular} information</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={meta.numberLabel}>
                <input className={inputClass} value={doc.number} onChange={(e) => update({ number: e.target.value })} />
              </Field>
              {meta.hasRevision && (
                <Field label="Revision Number">
                  <input
                    className={inputClass}
                    value={doc.revision}
                    onChange={(e) => update({ revision: e.target.value })}
                  />
                </Field>
              )}
              <Field label={kind === 'credit' ? 'Credit Note Date' : `${meta.singular} Date`} required>
                <input
                  type="date"
                  className={inputClass}
                  value={doc.date}
                  onChange={(e) => update({ date: e.target.value })}
                />
              </Field>
              {meta.hasValidity && (
                <Field label="Valid Until">
                  <input
                    type="date"
                    className={inputClass}
                    value={doc.validUntil}
                    onChange={(e) => update({ validUntil: e.target.value })}
                  />
                </Field>
              )}
              {meta.hasSupply && (
                <Field label="Supply Date">
                  <input
                    type="date"
                    className={inputClass}
                    value={doc.supplyDate}
                    onChange={(e) => update({ supplyDate: e.target.value })}
                  />
                </Field>
              )}
              {meta.hasEnquiry && (
                <Field label="Enquiry Number">
                  <input
                    className={inputClass}
                    placeholder="Enter enquiry number"
                    value={doc.enquiryNumber}
                    onChange={(e) => update({ enquiryNumber: e.target.value })}
                  />
                </Field>
              )}
              {meta.hasInvoiceType && (
                <Field label="Invoice type">
                  <select
                    className={inputClass}
                    value={doc.invoiceType}
                    onChange={(e) => update({ invoiceType: e.target.value as SalesDoc['invoiceType'] })}
                  >
                    <option value="standard">Standard tax invoice (B2B)</option>
                    <option value="simplified">Simplified tax invoice (B2C)</option>
                  </select>
                </Field>
              )}
              {meta.hasPo && (
                <>
                  <Field label="P.O. Number">
                    <input
                      className={inputClass}
                      value={doc.poNumber}
                      onChange={(e) => update({ poNumber: e.target.value })}
                    />
                  </Field>
                  <Field label="P.O. Date">
                    <input
                      type="date"
                      className={inputClass}
                      value={doc.poDate}
                      onChange={(e) => update({ poDate: e.target.value })}
                    />
                  </Field>
                </>
              )}
              {meta.hasPayment && (
                <Field label="Mode / Terms of Payment">
                  <input
                    className={inputClass}
                    value={doc.paymentTerms}
                    onChange={(e) => update({ paymentTerms: e.target.value })}
                  />
                </Field>
              )}
              {meta.hasDueDate && (
                <Field label="Due date">
                  <input
                    type="date"
                    className={inputClass}
                    value={doc.dueDate}
                    onChange={(e) => update({ dueDate: e.target.value })}
                  />
                </Field>
              )}
              {meta.hasDeliveryFields && (
                <>
                  <Field label="Delivery Note No.">
                    <input
                      className={inputClass}
                      value={doc.deliveryNoteNumber}
                      onChange={(e) => update({ deliveryNoteNumber: e.target.value })}
                    />
                  </Field>
                  <Field label="Delivery Date">
                    <input
                      type="date"
                      className={inputClass}
                      value={doc.deliveryDate}
                      onChange={(e) => update({ deliveryDate: e.target.value })}
                    />
                  </Field>
                  <Field label="Invoice Period">
                    <input
                      className={inputClass}
                      value={doc.invoicePeriod}
                      onChange={(e) => update({ invoicePeriod: e.target.value })}
                    />
                  </Field>
                  <Field label="Client Ref. No.">
                    <input
                      className={inputClass}
                      value={doc.clientRef}
                      onChange={(e) => update({ clientRef: e.target.value })}
                    />
                  </Field>
                  <Field label="Terms of Delivery">
                    <input
                      className={inputClass}
                      value={doc.deliveryTerms}
                      onChange={(e) => update({ deliveryTerms: e.target.value })}
                    />
                  </Field>
                </>
              )}
              {meta.hasSource && (
                <Field label={kind === 'debit' ? 'Original purchase order' : 'Original invoice'} required className="sm:col-span-2">
                  <select
                    className={inputClass}
                    value={doc.sourceId}
                    onChange={(e) => selectSource(e.target.value)}
                  >
                    <option value="">{kind === 'debit' ? 'Select an issued purchase order' : 'Select an issued invoice'}</option>
                    {(kind === 'debit'
                      ? state.documents.filter((item) => item.kind === 'purchase' && item.status !== 'draft')
                      : invoices
                    ).map((invoice) => (
                      <option key={invoice.id} value={invoice.id}>
                        {invoice.number} · {money(calcDocument(invoice).grand)}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <SectionTitle>{meta.party === 'supplier' ? 'Supplier information' : 'Client information'}</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              {meta.party === 'supplier' ? (
                <Field label="Supplier" required className="sm:col-span-2">
                  <div className="flex gap-2">
                    <select
                      className={inputClass}
                      value={doc.supplierId}
                      onChange={(e) => update({ supplierId: e.target.value })}
                    >
                      <option value="">Select a supplier</option>
                      {state.suppliers.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.code ? `${item.code} · ` : ''}
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <Button variant="secondary" onClick={() => setSupplierOpen(true)}>
                      New
                    </Button>
                  </div>
                </Field>
              ) : (
              <Field label="Client" required className="sm:col-span-2">
                <div className="flex gap-2">
                  <select
                    className={inputClass}
                    value={doc.clientId}
                    onChange={(e) => {
                      const next = state.clients.find((item) => item.id === e.target.value)
                      const days = next?.paymentTermsDays || 0
                      update({
                        clientId: e.target.value,
                        attention: doc.attention || next?.contact || '',
                        dueDate: doc.dueDate || (meta.hasDueDate && days ? addDays(doc.date, days) : doc.dueDate),
                      })
                    }}
                  >
                    <option value="">Select a client</option>
                    {state.clients.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.code ? `${item.code} · ` : ''}
                        {item.name}
                        {item.vatNumber ? ` · ${item.vatNumber}` : ''}
                      </option>
                    ))}
                  </select>
                  <Button variant="secondary" onClick={() => setClientOpen(true)}>
                    New
                  </Button>
                </div>
              </Field>
              )}
              <Field label="Attention">
                <input
                  className={inputClass}
                  placeholder="Enter attention/contact person"
                  value={doc.attention}
                  onChange={(e) => update({ attention: e.target.value })}
                />
              </Field>
              {meta.hasSubject && (
                <Field label={meta.subjectLabel}>
                  <input
                    className={inputClass}
                    placeholder={kind === 'credit' || kind === 'debit' ? 'Reason' : 'Enter subject'}
                    value={doc.subject}
                    onChange={(e) => update({ subject: e.target.value })}
                  />
                </Field>
              )}
              {meta.hasSubject && (
                <Field label={`${meta.subjectLabel} (Arabic)`}>
                  <input
                    className={inputClass}
                    dir="rtl"
                    value={doc.subjectAr}
                    onChange={(e) => update({ subjectAr: e.target.value })}
                  />
                </Field>
              )}
            </div>
            {doc.invoiceType === 'standard' && client && !client.vatNumber && kind === 'invoice' && (
              <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
                Standard tax invoices usually include the buyer VAT number.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{meta.singular} items</h2>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={addLine}>
                  <Plus size={16} />
                  Add item
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead className="text-left text-xs text-gray-500">
                  <tr>
                    {['Product', 'Description', 'UOM', 'Qty', 'Unit Price', 'Discount %', 'VAT %', 'Total', ''].map(
                      (heading) => (
                        <th key={heading || 'remove'} className="px-2 py-2 font-medium">
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {doc.lines.map((line) => {
                    const calculated = totals.lines.find((item) => item.id === line.id)
                    return (
                      <tr key={line.id} className="border-t border-gray-100 align-top dark:border-gray-800">
                        <td className="px-2 py-2">
                          <select
                            className={inputClass}
                            value={line.productId}
                            onChange={(e) => applyProduct(line.id, e.target.value)}
                          >
                            <option value="">Custom</option>
                            {state.products.map((product) => (
                              <option key={product.id} value={product.id}>
                                {product.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="mt-1 text-xs font-medium text-brand-600"
                            onClick={() => setProductFor(line.id)}
                          >
                            New product
                          </button>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            className={inputClass}
                            placeholder="Description"
                            value={line.description}
                            onChange={(e) => updateLine(line.id, { description: e.target.value })}
                          />
                          <input
                            className={`${inputClass} mt-1`}
                            dir="rtl"
                            placeholder="الوصف بالعربية"
                            value={line.descriptionAr}
                            onChange={(e) => updateLine(line.id, { descriptionAr: e.target.value })}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            className={inputClass}
                            list="line-uom"
                            value={line.uom}
                            onChange={(e) => updateLine(line.id, { uom: e.target.value })}
                          />
                        </td>
                        <td className="w-24 px-2 py-2">
                          <Num value={line.qty} onChange={(qty) => updateLine(line.id, { qty })} />
                        </td>
                        <td className="w-28 px-2 py-2">
                          <Num value={line.unitPrice} onChange={(unitPrice) => updateLine(line.id, { unitPrice })} />
                        </td>
                        <td className="w-24 px-2 py-2">
                          <Num
                            value={line.discountPct}
                            max={100}
                            onChange={(discountPct) => updateLine(line.id, { discountPct })}
                          />
                        </td>
                        <td className="w-24 px-2 py-2">
                          <Num
                            value={line.vatRate}
                            max={100}
                            onChange={(vatRate) => updateLine(line.id, { vatRate })}
                          />
                        </td>
                        <td className="px-2 py-3 text-right font-medium whitespace-nowrap">
                          <div>{moneyPlain(calculated?.total ?? 0)}</div>
                          <div className="text-xs font-normal text-gray-400">VAT {moneyPlain(calculated?.vat ?? 0)}</div>
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Remove item"
                            onClick={() => removeLine(line.id)}
                          >
                            <Trash size={16} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <datalist id="line-uom">
                {state.units.map((unit) => (
                  <option key={unit} value={unit} />
                ))}
              </datalist>
            </div>
          </Card>

          {meta.hasScope && (
            <Card className="p-5">
              <Field label="Scope of Work">
                <textarea
                  className={`${inputClass} h-28 py-3`}
                  placeholder="Enter scope of work..."
                  value={doc.scope}
                  onChange={(e) => update({ scope: e.target.value })}
                />
              </Field>
            </Card>
          )}
          <Card className="p-5">
            <Field label="Terms & Conditions">
              <textarea
                className={`${inputClass} h-32 py-3`}
                placeholder="Enter quotation terms and conditions"
                value={doc.terms}
                onChange={(e) => update({ terms: e.target.value })}
              />
            </Field>
          </Card>
          <Card className="p-5">
            <Field label="Internal note" hint="Kept in the workspace. It is not printed.">
              <textarea
                className={`${inputClass} h-20 py-3`}
                value={doc.notes}
                onChange={(e) => update({ notes: e.target.value })}
              />
            </Field>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5 xl:sticky xl:top-20">
            <SectionTitle>Totals</SectionTitle>
            <Field label="Overall discount %" hint="Applied after individual item discounts.">
              <Num
                value={doc.overallDiscountPct}
                max={100}
                onChange={(overallDiscountPct) => update({ overallDiscountPct })}
              />
            </Field>
            <div className="mt-4 space-y-2 text-sm">
              <Row label="Subtotal" value={totals.subtotal} />
              <Row label="Individual item discounts" value={totals.itemDiscounts} />
              <Row label="After item discounts" value={totals.afterItem} />
              <Row label="Overall discount" value={totals.overall} />
              <Row label="Total discount" value={totals.totalDiscount} />
              <Row label="VAT" value={totals.vat} />
              <div className="flex items-center justify-between border-t border-gray-200 pt-3 text-base font-semibold dark:border-gray-800">
                <span>Grand total</span>
                <span>{money(totals.grand)}</span>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              {meta.canIssue ? (
                <>
                  <Button type="submit" variant="secondary">
                    {meta.save}
                  </Button>
                  <Button type="submit" data-issue="1">
                    {meta.issueLabel}
                  </Button>
                </>
              ) : (
                <Button type="submit">{meta.save}</Button>
              )}
              <Link to={meta.path} className="text-center text-sm font-medium text-gray-500 hover:text-gray-800">
                Cancel
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {clientOpen && (
        <Modal title="New client" onClose={() => setClientOpen(false)}>
          <ClientEditor
            initial={blankClient()}
            onCancel={() => setClientOpen(false)}
            onSave={(client) => {
              saveClient(client)
              update({ clientId: client.id, attention: doc.attention || client.contact })
              setClientOpen(false)
            }}
          />
        </Modal>
      )}
      {supplierOpen && (
        <Modal title="New supplier" onClose={() => setSupplierOpen(false)}>
          <div className="space-y-4">
            <Field label="Supplier name" required>
              <input className={inputClass} value={supplierName} onChange={(e) => setSupplierName(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setSupplierOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!supplierName.trim()) return
                  const supplier = {
                    id: crypto.randomUUID(),
                    code: '',
                    name: supplierName.trim(),
                    nameAr: '',
                    vatNumber: '',
                    phone: '',
                    email: '',
                    address: '',
                    city: '',
                    country: 'Saudi Arabia',
                  }
                  saveSupplier(supplier)
                  update({ supplierId: supplier.id })
                  setSupplierName('')
                  setSupplierOpen(false)
                }}
              >
                Save supplier
              </Button>
            </div>
          </div>
        </Modal>
      )}
      {productFor && (
        <Modal title="New product" onClose={() => setProductFor(null)}>
          <ProductEditor
            initial={blankProduct(state.units[0] ?? 'Pcs')}
            units={state.units}
            onCancel={() => setProductFor(null)}
            onSave={(product) => {
              saveProduct(product)
              updateLine(productFor, {
                productId: product.id,
                sku: product.sku,
                description: product.name,
                descriptionAr: product.nameAr,
                uom: product.uom,
                unitPrice: meta.party === 'supplier' ? product.purchasePrice || product.price : product.price,
                vatRate: product.vatRate,
              })
              setProductFor(null)
            }}
          />
        </Modal>
      )}
    </form>
  )
}

function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-800">
      <ArrowLeft size={16} />
      Back to {label}
    </Link>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-gray-600 dark:text-gray-300">
      <span>{label}</span>
      <span>{money(value)}</span>
    </div>
  )
}

function Num({
  value,
  onChange,
  max,
}: {
  value: number
  onChange: (value: number) => void
  max?: number
}) {
  return (
    <input
      className={`${inputClass} px-2 text-right`}
      type="number"
      min={0}
      max={max}
      step="0.01"
      value={Number.isFinite(value) ? value : 0}
      onChange={(event) => {
        const next = event.target.value === '' ? 0 : Number(event.target.value)
        const safe = Number.isFinite(next) ? Math.max(0, next) : 0
        onChange(max === undefined ? safe : Math.min(max, safe))
      }}
    />
  )
}

