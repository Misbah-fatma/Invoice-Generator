import { Link } from 'react-router-dom'
import { ArrowRight, FileText, Receipt, Users, Wallet, AlertTriangle, BadgeDollarSign } from 'lucide-react'
import { salesSnapshot } from '../lib/books.ts'
import { calcDocument } from '../lib/calc.ts'
import { formatDate, money, todayISO } from '../lib/format.ts'
import { DOC_META } from '../lib/meta.ts'
import { useStore } from '../lib/store.tsx'
import { buttonClass, Card, PageHeader, Stat, StatusBadge } from '../components/ui.tsx'

export function Dashboard() {
  const { state } = useStore()
  const snapshot = salesSnapshot(state, todayISO())
  const recent = state.documents
    .filter((doc) => doc.kind === 'invoice')
    .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number))
    .slice(0, 6)

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Sales, purchases, and VAT for this workspace."
        action={
          <Link to="/invoices/new" className={buttonClass()}>
            Add E-Invoice
          </Link>
        }
      />
      <div className="mb-6 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-950 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-emerald-100">
        Records are kept for this workspace. QR codes use the public Phase 1 format and are not cleared with ZATCA.
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Stat label="Total invoices" value={String(snapshot.totalInvoices)} icon={<Receipt size={20} />} />
        <Stat label="Invoices this month" value={String(snapshot.invoicesThisMonth)} icon={<FileText size={20} />} tone="blue" />
        <Stat label="Total clients" value={String(snapshot.totalClients)} icon={<Users size={20} />} />
        <Stat label="Total receivables" value={money(snapshot.receivables)} icon={<Wallet size={20} />} tone="amber" />
        <Stat label="Outstanding amount" value={money(snapshot.outstanding)} icon={<BadgeDollarSign size={20} />} tone="amber" />
        <Stat label="Overdue amount" value={money(snapshot.overdue)} icon={<AlertTriangle size={20} />} tone="green" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
            <h2 className="font-semibold">Recent invoices</h2>
            <Link to="/invoices" className="text-sm font-medium text-brand-600">
              View e-invoices
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-gray-500">
                <tr>
                  {['Invoice', 'Client', 'Date', 'Total', 'Status'].map((heading) => (
                    <th key={heading} className="px-5 py-3 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((doc) => {
                  const client = state.clients.find((item) => item.id === doc.clientId)
                  return (
                    <tr key={doc.id} className="border-t border-gray-100 dark:border-gray-800">
                      <td className="px-5 py-3">
                        <Link to={`${DOC_META.invoice.path}/${doc.id}`} className="font-medium text-brand-600">
                          {doc.number}
                        </Link>
                        <div className="text-xs text-gray-500">Tax Invoice</div>
                      </td>
                      <td className="px-5 py-3">
                        <div>{client?.name || '—'}</div>
                        {client?.nameAr && (
                          <div className="text-xs text-gray-500" dir="rtl">
                            {client.nameAr}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{formatDate(doc.date)}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{money(calcDocument(doc).grand)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={doc.status} />
                      </td>
                    </tr>
                  )
                })}
                {!recent.length && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                      No invoices yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Start something</h2>
          <div className="mt-4 space-y-2">
            {(
              [
                ['/quotations/new', 'New quotation'],
                ['/invoices/new', 'New tax invoice'],
                ['/delivery-notes/new', 'New delivery note'],
                ['/purchase-orders/new', 'New purchase order'],
                ['/payments', 'Record a receipt'],
                ['/reports/profit-loss', 'Profit and loss'],
              ] as const
            ).map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-3 text-sm font-medium hover:border-brand-500 hover:text-brand-600 dark:border-gray-800"
              >
                {label}
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
