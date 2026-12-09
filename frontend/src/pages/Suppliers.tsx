import { useMemo, useState, type FormEvent } from 'react'
import { Pencil, Plus, Search, Trash } from 'lucide-react'
import { Button, Card, Field, iconButtonClass, inputClass, Modal, PageHeader } from '../components/ui.tsx'
import { useStore } from '../lib/store.tsx'
import type { Supplier } from '../lib/types.ts'

function blankSupplier(): Supplier {
  return {
    id: crypto.randomUUID(),
    code: '',
    name: '',
    nameAr: '',
    vatNumber: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    country: 'Saudi Arabia',
  }
}

export function Suppliers() {
  const { state, saveSupplier, deleteSupplier } = useStore()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [error, setError] = useState('')

  const suppliers = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.suppliers.filter((item) => {
      const hay = [item.name, item.nameAr, item.code, item.vatNumber, item.city].join(' ').toLowerCase()
      return !q || hay.includes(q)
    })
  }, [query, state.suppliers])

  return (
    <div>
      <PageHeader
        title="Suppliers"
        subtitle="Vendors used on purchase orders, debit notes, and expenses."
        action={
          <Button onClick={() => setEditing(blankSupplier())}>
            <Plus size={16} />
            Add supplier
          </Button>
        }
      />
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <Card>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <div className="relative max-w-md">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
            <input
              className={`${inputClass} pl-9`}
              placeholder="Search suppliers"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                {['Supplier', 'VAT', 'City', 'Phone', 'Actions'].map((heading) => (
                  <th key={heading} className="px-5 py-3 font-medium">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="px-5 py-3">
                    <div className="font-medium">{supplier.name}</div>
                    <div className="text-xs text-gray-500">
                      {supplier.code}
                      {supplier.nameAr ? ` · ${supplier.nameAr}` : ''}
                    </div>
                  </td>
                  <td className="px-5 py-3">{supplier.vatNumber || '—'}</td>
                  <td className="px-5 py-3">{supplier.city || '—'}</td>
                  <td className="px-5 py-3">{supplier.phone || '—'}</td>
                  <td className="px-5 py-3">
                    <div className="flex">
                      <button type="button" className={iconButtonClass} aria-label={`Edit ${supplier.name}`} onClick={() => setEditing(supplier)}>
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={iconButtonClass}
                        aria-label={`Delete ${supplier.name}`}
                        onClick={() => {
                          const message = deleteSupplier(supplier.id)
                          setError(message ?? '')
                        }}
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!suppliers.length && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                    No suppliers yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {editing && (
        <Modal title={editing.name ? 'Edit supplier' : 'New supplier'} onClose={() => setEditing(null)}>
          <SupplierForm
            initial={editing}
            onCancel={() => setEditing(null)}
            onSave={(supplier) => {
              saveSupplier(supplier)
              setEditing(null)
            }}
          />
        </Modal>
      )}
    </div>
  )
}

function SupplierForm({
  initial,
  onCancel,
  onSave,
}: {
  initial: Supplier
  onCancel: () => void
  onSave: (supplier: Supplier) => void
}) {
  const [supplier, setSupplier] = useState(initial)
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!supplier.name.trim()) {
      setError('Supplier name is required.')
      return
    }
    onSave({ ...supplier, name: supplier.name.trim() })
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Supplier name" required>
          <input className={inputClass} value={supplier.name} onChange={(e) => setSupplier({ ...supplier, name: e.target.value })} />
        </Field>
        <Field label="Arabic name">
          <input className={inputClass} dir="rtl" value={supplier.nameAr} onChange={(e) => setSupplier({ ...supplier, nameAr: e.target.value })} />
        </Field>
        <Field label="Code">
          <input className={inputClass} value={supplier.code} onChange={(e) => setSupplier({ ...supplier, code: e.target.value })} />
        </Field>
        <Field label="VAT number">
          <input className={inputClass} value={supplier.vatNumber} onChange={(e) => setSupplier({ ...supplier, vatNumber: e.target.value })} />
        </Field>
        <Field label="Phone">
          <input className={inputClass} value={supplier.phone} onChange={(e) => setSupplier({ ...supplier, phone: e.target.value })} />
        </Field>
        <Field label="Email">
          <input className={inputClass} type="email" value={supplier.email} onChange={(e) => setSupplier({ ...supplier, email: e.target.value })} />
        </Field>
        <Field label="City">
          <input className={inputClass} value={supplier.city} onChange={(e) => setSupplier({ ...supplier, city: e.target.value })} />
        </Field>
        <Field label="Country">
          <input className={inputClass} value={supplier.country} onChange={(e) => setSupplier({ ...supplier, country: e.target.value })} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <input className={inputClass} value={supplier.address} onChange={(e) => setSupplier({ ...supplier, address: e.target.value })} />
        </Field>
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save supplier</Button>
      </div>
    </form>
  )
}
