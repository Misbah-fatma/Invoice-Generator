import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, FileText, Pencil, Plus, Printer, Search, Trash, Wallet } from 'lucide-react'
import {
  Button,
  Card,
  iconButtonClass,
  inputClass,
  Modal,
  PageHeader,
  Stat,
  StatusBadge,
} from '../components/ui.tsx'
import { calcDocument } from '../lib/calc.ts'
import { formatDate, money } from '../lib/format.ts'
import { DOC_META, STATUS_OPTIONS } from '../lib/meta.ts'
import { useStore } from '../lib/store.tsx'
import type { DocKind, DocStatus } from '../lib/types.ts'
import { isDeletable, isEditable } from '../lib/workflow.ts'

export function DocList({ kind }: { kind: DocKind }) {
  const meta = DOC_META[kind]
  const { state, deleteDocument } = useStore()
  const [query, setQuery] = useState('')
  const [date, setDate] = useState('')
  const [status, setStatus] = useState<'all' | DocStatus>('all')
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  const docs = useMemo(
    () => state.documents.filter((doc) => doc.kind === kind),
    [kind, state.documents],
  )
  const totalValue = docs.reduce((sum, doc) => sum + calcDocument(doc).grand, 0)
  const filtered = docs
    .filter((doc) => {
      const client = state.clients.find((item) => item.id === doc.clientId)
      const supplier = state.suppliers.find((item) => item.id === doc.supplierId)
      const q = query.trim().toLowerCase()
      const hay = [doc.number, doc.subject, doc.enquiryNumber, client?.name, client?.nameAr, supplier?.name, supplier?.nameAr]
        .join(' ')
        .toLowerCase()
      return (!q || hay.includes(q)) && (!date || doc.date === date) && (status === 'all' || doc.status === status)
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number))

  const filtersOn = Boolean(query || date || status !== 'all')
  const quoteLike = kind === 'quotation' || kind === 'proforma'

  return (
    <div>
      <PageHeader
        title={meta.title}
        subtitle={meta.subtitle}
        action={
          <Link to={`${meta.path}/new`} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600">
            <Plus size={16} />
            {meta.create}
          </Link>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Stat label={`Total ${meta.title}`} value={String(docs.length)} icon={<FileText size={20} />} />
        <Stat
          label="Total value"
          value={money(totalValue)}
          icon={<Wallet size={20} />}
          tone="green"
        />
      </div>
      <Card>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
              <input
                className={`${inputClass} pl-9`}
                placeholder={`Search ${meta.singular.toLowerCase()}, client, subject...`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <input
              type="date"
              className={`${inputClass} lg:w-44`}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              aria-label="Filter by date"
            />
            {filtersOn && (
              <Button
                variant="ghost"
                onClick={() => {
                  setQuery('')
                  setDate('')
                  setStatus('all')
                }}
              >
                Clear
              </Button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <FilterChip active={status === 'all'} onClick={() => setStatus('all')}>
              All
            </FilterChip>
            {STATUS_OPTIONS[kind].map((item) => (
              <FilterChip key={item} active={status === item} onClick={() => setStatus(item)}>
                {item[0].toUpperCase() + item.slice(1)}
              </FilterChip>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                <th className="px-5 py-3 font-medium">{meta.singular}</th>
                <th className="px-5 py-3 font-medium">{meta.party === 'supplier' ? 'Supplier' : 'Client'}</th>
                <th className="px-5 py-3 font-medium">Date</th>
                {quoteLike && <th className="px-5 py-3 font-medium">Valid Until</th>}
                {kind === 'invoice' && <th className="px-5 py-3 font-medium">Type</th>}
                {meta.hasSource && (
                  <th className="px-5 py-3 font-medium">{kind === 'debit' ? 'Purchase order' : 'Invoice'}</th>
                )}
                <th className="px-5 py-3 font-medium">{kind === 'credit' ? 'Reason' : 'Subject'}</th>
                <th className="px-5 py-3 font-medium">Total</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => {
                const client = state.clients.find((item) => item.id === doc.clientId)
                const supplier = state.suppliers.find((item) => item.id === doc.supplierId)
                const party = meta.party === 'supplier' ? supplier : client
                const source = state.documents.find((item) => item.id === doc.sourceId)
                const revision = doc.revision
                  ? doc.revision.toUpperCase().startsWith('REV')
                    ? doc.revision
                    : `REV-${doc.revision}`
                  : kind === 'invoice'
                    ? 'Tax Invoice'
                    : ''
                return (
                  <tr key={doc.id} className="border-t border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <Link to={`${meta.path}/${doc.id}`} className="font-medium text-brand-600">
                        {doc.number}
                      </Link>
                      {revision && <div className="text-xs text-gray-500">{revision}</div>}
                    </td>
                    <td className="px-5 py-3">
                      <div>{party?.name || '—'}</div>
                      {party?.nameAr && (
                        <div className="text-xs text-gray-500" dir="rtl">
                          {party.nameAr}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">{formatDate(doc.date)}</td>
                    {quoteLike && <td className="px-5 py-3 whitespace-nowrap">{formatDate(doc.validUntil)}</td>}
                    {kind === 'invoice' && (
                      <td className="px-5 py-3 capitalize">{doc.invoiceType}</td>
                    )}
                    {meta.hasSource && <td className="px-5 py-3">{source?.number || '—'}</td>}
                    <td className="max-w-[220px] truncate px-5 py-3">{doc.subject || '—'}</td>
                    <td className="px-5 py-3 font-medium whitespace-nowrap">{money(calcDocument(doc).grand)}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <StatusBadge status={doc.status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex">
                        <Link to={`${meta.path}/${doc.id}`} className={iconButtonClass} aria-label="View" title="View">
                          <Eye size={16} />
                        </Link>
                        {isEditable(doc) && (
                          <Link
                            to={`${meta.path}/${doc.id}/edit`}
                            className={iconButtonClass}
                            aria-label="Edit"
                            title="Edit"
                          >
                            <Pencil size={16} />
                          </Link>
                        )}
                        <Link
                          to={`${meta.path}/${doc.id}?print=1`}
                          target="_blank"
                          className={iconButtonClass}
                          aria-label="Print"
                          title="Print"
                        >
                          <Printer size={16} />
                        </Link>
                        {isDeletable(doc) && (
                          <button
                            type="button"
                            className={iconButtonClass}
                            aria-label="Delete"
                            title="Delete"
                            onClick={() => setPendingDelete(doc.id)}
                          >
                            <Trash size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="px-5 py-14 text-center">
              <p className="font-medium text-gray-700 dark:text-gray-200">
                {docs.length === 0 ? `No ${meta.title.toLowerCase()} yet` : `No ${meta.title.toLowerCase()} found`}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {docs.length === 0
                  ? `Create the first ${meta.singular.toLowerCase()} for a ${meta.party}.`
                  : 'Try changing your search or date filter.'}
              </p>
              {docs.length === 0 ? (
                <Link to={`${meta.path}/new`} className="mt-4 inline-flex text-sm font-medium text-brand-600">
                  {meta.create}
                </Link>
              ) : (
                <button
                  type="button"
                  className="mt-4 text-sm font-medium text-brand-600"
                  onClick={() => {
                    setQuery('')
                    setDate('')
                    setStatus('all')
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
        <div className="border-t border-gray-200 px-5 py-3 text-xs text-gray-500 dark:border-gray-800">
          Showing {filtered.length} of {docs.length}
        </div>
      </Card>
      {pendingDelete && (
        <Modal title={`Delete ${meta.singular.toLowerCase()}`} onClose={() => setPendingDelete(null)}>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            This removes the draft from this browser. Issued documents stay in the list.
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteDocument(pendingDelete)
                setPendingDelete(null)
              }}
            >
              Delete
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        active
          ? 'bg-brand-500 text-white'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/10 dark:text-gray-300'
      }`}
    >
      {children}
    </button>
  )
}
