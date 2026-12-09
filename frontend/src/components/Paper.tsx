import { formatDate, initials, moneyPlain, qty } from '../lib/format.ts'
import { DOC_META } from '../lib/meta.ts'
import type { DocTotals } from '../lib/calc.ts'
import type { Company, SalesDoc } from '../lib/types.ts'

export function Paper({
  doc,
  party,
  company,
  totals,
  qr,
  sourceNumber,
}: {
  doc: SalesDoc
  party?: {
    name: string
    nameAr: string
    vatNumber: string
    crNumber?: string
    email: string
    phone: string
    address: string
    city: string
    country: string
  }
  company: Company
  totals: DocTotals
  qr?: string
  sourceNumber?: string
}) {
  const meta = DOC_META[doc.kind]
  const titleEn =
    doc.kind === 'invoice'
      ? doc.invoiceType === 'simplified'
        ? 'Simplified Tax Invoice'
        : 'Tax Invoice'
      : meta.titleEn
  const titleAr =
    doc.kind === 'invoice'
      ? doc.invoiceType === 'simplified'
        ? 'فاتورة ضريبية مبسطة'
        : 'فاتورة ضريبية'
      : meta.titleAr
  const showQr = doc.kind === 'invoice' || doc.kind === 'credit'

  const facts = [
    ['Document no. / الرقم', doc.number],
    ['Date / التاريخ', formatDate(doc.date)],
    doc.validUntil ? ['Valid until / صالح حتى', formatDate(doc.validUntil)] : null,
    doc.supplyDate ? ['Supply date / تاريخ التوريد', formatDate(doc.supplyDate)] : null,
    doc.revision ? ['Revision / المراجعة', doc.revision] : null,
    doc.enquiryNumber ? ['Enquiry / الاستفسار', doc.enquiryNumber] : null,
    doc.poNumber ? ['P.O. number / أمر الشراء', doc.poNumber] : null,
    doc.poDate ? ['P.O. date / تاريخ الأمر', formatDate(doc.poDate)] : null,
    doc.dueDate ? ['Due date / تاريخ الاستحقاق', formatDate(doc.dueDate)] : null,
    doc.deliveryNoteNumber ? ['Delivery note / إشعار التسليم', doc.deliveryNoteNumber] : null,
    doc.deliveryDate ? ['Delivery date / تاريخ التسليم', formatDate(doc.deliveryDate)] : null,
    doc.invoicePeriod ? ['Period / الفترة', doc.invoicePeriod] : null,
    doc.clientRef ? ['Client ref. / مرجع العميل', doc.clientRef] : null,
    doc.deliveryTerms ? ['Delivery terms / شروط التسليم', doc.deliveryTerms] : null,
    doc.paymentTerms ? ['Payment / الدفع', doc.paymentTerms] : null,
    doc.kind === 'invoice'
      ? ['Type / النوع', doc.invoiceType === 'simplified' ? 'Simplified / مبسطة' : 'Standard / قياسية']
      : null,
    sourceNumber ? ['Reference / المرجع', sourceNumber] : null,
  ].filter((item): item is [string, string] => Boolean(item))

  return (
    <article className="paper mx-auto max-w-[920px] overflow-hidden rounded-2xl border border-gray-200 bg-white text-[13px] leading-5 text-slate-800 shadow-xl print:rounded-none">
      <div className="h-1.5 bg-brand-500" />
      <div className="p-6 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex min-w-0 gap-4">
            {company.logo ? (
              <img src={company.logo} alt="" className="size-16 rounded-xl object-contain" />
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#143d2e] text-lg font-semibold text-white">
                {initials(company.name)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl font-semibold text-slate-900">{company.name}</h1>
              <p className="mt-1 max-w-md text-slate-500">
                {[company.address, company.city, company.country].filter(Boolean).join(', ')}
              </p>
              <p className="mt-1 text-slate-500">
                {[company.phone, company.email].filter(Boolean).join(' · ')}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                VAT {company.vatNumber || '—'}
                {company.crNumber ? ` · CR ${company.crNumber}` : ''}
              </p>
            </div>
          </div>
          <div className="max-w-xs text-right" dir="rtl">
            <div className="text-lg font-semibold text-slate-900">{company.nameAr || company.name}</div>
            <p className="mt-1 text-slate-500">
              {[company.addressAr, company.cityAr].filter(Boolean).join('، ') || company.city}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              الرقم الضريبي {company.vatNumber || '—'}
              {company.crNumber ? ` · السجل ${company.crNumber}` : ''}
            </p>
          </div>
        </header>

        <div className="mt-6 border-y border-slate-200 py-4 text-center">
          <div className="text-[11px] font-semibold tracking-[0.22em] text-brand-600 uppercase">
            {meta.singular}
          </div>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{titleEn}</h2>
          <div className="text-lg text-slate-600" dir="rtl">
            {titleAr}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <section className="rounded-xl bg-slate-50 p-4">
            <div className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              {DOC_META[doc.kind].party === 'supplier' ? 'Supplier / المورد' : 'Customer / العميل'}
            </div>
            <div className="mt-2 text-base font-semibold text-slate-900">
              {party?.name || 'No party selected'}
            </div>
            {party?.nameAr && (
              <div className="text-slate-600" dir="rtl">
                {party.nameAr}
              </div>
            )}
            <div className="mt-2 space-y-1 text-slate-600">
              <div>{[party?.address, party?.city, party?.country].filter(Boolean).join(', ') || '—'}</div>
              <div>VAT / الرقم الضريبي: {party?.vatNumber || '—'}</div>
              {party?.crNumber && <div>CR / السجل: {party.crNumber}</div>}
              {doc.attention && <div>Attention / عناية: {doc.attention}</div>}
              {(party?.phone || party?.email) && (
                <div>{[party.phone, party.email].filter(Boolean).join(' · ')}</div>
              )}
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 p-4">
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
              {facts.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-right font-medium text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {doc.subject && (
          <div className="mt-4 rounded-xl border border-slate-200 px-4 py-3">
            <span className="text-slate-500">{meta.subjectLabel} / الموضوع: </span>
            <span className="font-medium text-slate-900">{doc.subject}</span>
            {doc.subjectAr && (
              <span className="mt-1 block font-medium text-slate-700" dir="rtl">
                {doc.subjectAr}
              </span>
            )}
          </div>
        )}

        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead className="bg-[#143d2e] text-white">
              <tr>
                {[
                  ['#', 'text-left'],
                  ['Description / الوصف', 'text-left'],
                  ['Qty', 'text-right'],
                  ['Price', 'text-right'],
                  ['Disc.', 'text-right'],
                  ['VAT', 'text-right'],
                  ['Amount', 'text-right'],
                ].map(([heading, align]) => (
                  <th key={heading} className={`px-3 py-2 text-[11px] font-medium ${align}`}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {totals.lines.map((line, index) => (
                <tr key={line.id} className="border-t border-slate-200 align-top">
                  <td className="px-3 py-2.5 text-slate-400">{index + 1}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-slate-900">{line.description || '—'}</div>
                    {line.descriptionAr && (
                      <div className="text-slate-500" dir="rtl">
                        {line.descriptionAr}
                      </div>
                    )}
                    {line.sku && <div className="text-[11px] text-slate-400">{line.sku}</div>}
                    <div className="text-[11px] text-slate-400">{line.uom}</div>
                  </td>
                  <td className="px-3 py-2.5 text-right">{qty(line.qty)}</td>
                  <td className="px-3 py-2.5 text-right">{moneyPlain(line.unitPrice)}</td>
                  <td className="px-3 py-2.5 text-right">
                    {line.discountPct ? `${qty(line.discountPct)}%` : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div>{qty(line.vatRate)}%</div>
                    <div className="text-[11px] text-slate-400">{moneyPlain(line.vat)}</div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium">{moneyPlain(line.total)}</td>
                </tr>
              ))}
              {totals.lines.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-slate-400">
                    No items
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_280px]">
          <div>
            {totals.buckets.length > 0 && (
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  VAT summary / ملخص الضريبة
                </div>
                <table className="mt-2 w-full">
                  <tbody>
                    {totals.buckets.map((bucket) => (
                      <tr key={bucket.rate}>
                        <td className="py-1 text-slate-600">{qty(bucket.rate)}%</td>
                        <td className="py-1 text-right text-slate-500">on {moneyPlain(bucket.taxable)}</td>
                        <td className="py-1 text-right font-medium">{moneyPlain(bucket.vat)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <TotalRow label="Subtotal" value={totals.subtotal} />
            {totals.itemDiscounts > 0 && (
              <TotalRow label="Item discounts" value={-totals.itemDiscounts} />
            )}
            {totals.overall > 0 && <TotalRow label="Overall discount" value={-totals.overall} />}
            <TotalRow label="Taxable amount" value={totals.taxable} />
            <TotalRow label="VAT" value={totals.vat} />
            <div className="mt-2 flex items-end justify-between border-t border-slate-200 pt-2">
              <div>
                <div className="text-[11px] tracking-wide text-slate-400 uppercase">Grand total</div>
                <div className="text-slate-500" dir="rtl">
                  الإجمالي
                </div>
              </div>
              <div className="text-right text-lg font-semibold text-slate-900">
                SAR {moneyPlain(totals.grand)}
              </div>
            </div>
          </div>
        </div>

        {doc.scope && (
          <section className="avoid-break mt-5">
            <h3 className="text-sm font-semibold text-slate-900">Scope of work / نطاق العمل</h3>
            <p className="mt-1 whitespace-pre-wrap text-slate-600">{doc.scope}</p>
          </section>
        )}
        {doc.terms && (
          <section className="avoid-break mt-4">
            <h3 className="text-sm font-semibold text-slate-900">Terms & conditions / الشروط والأحكام</h3>
            <p className="mt-1 whitespace-pre-wrap text-slate-600">{doc.terms}</p>
          </section>
        )}

        <div className="avoid-break mt-6 grid gap-4 border-t border-slate-200 pt-5 md:grid-cols-[1fr_180px]">
          <div>
            {(company.bankName || company.iban) && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Bank details / البيانات البنكية</h3>
                <p className="mt-1 text-slate-600">
                  {company.bankName}
                  {company.accountName ? ` · ${company.accountName}` : ''}
                </p>
                {company.iban && <p className="font-medium text-slate-800">{company.iban}</p>}
              </div>
            )}
            <div className="mt-6 grid max-w-md grid-cols-2 gap-6 text-xs text-slate-500">
              <div>
                <div className="mb-8 border-b border-slate-300" />
                Prepared by / أُعد بواسطة
                <div className="mt-1 text-slate-700">{company.name}</div>
              </div>
              <div>
                <div className="mb-8 border-b border-slate-300" />
                Accepted by / قُبل بواسطة
                <div className="mt-1 text-slate-700">{party?.name || 'Customer'}</div>
              </div>
            </div>
          </div>
          {showQr && (
            <div className="text-center">
              {qr ? (
                <img src={qr} alt="Invoice QR code" className="mx-auto size-36" />
              ) : (
                <div className="mx-auto flex size-36 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400">
                  QR
                </div>
              )}
              <p className="mt-2 text-[10px] leading-4 text-slate-400">
                Phase 1 TLV preview. This is not a FATOORA cryptographic stamp and it is not submitted to ZATCA.
              </p>
            </div>
          )}
        </div>

        <footer className="mt-6 text-center text-xs text-slate-400">
          Thank you for your business · شكراً لتعاملكم معنا
        </footer>
      </div>
    </article>
  )
}

function TotalRow({ label, value }: { label: string; value: number }) {
  const negative = value < 0
  return (
    <div className="flex items-center justify-between py-0.5 text-slate-600">
      <span>{label}</span>
      <span className={negative ? 'text-red-600' : 'text-slate-800'}>
        {negative ? '−' : ''}
        {moneyPlain(Math.abs(value))}
      </span>
    </div>
  )
}
