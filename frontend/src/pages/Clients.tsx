import { useMemo, useState } from 'react'
import { Pencil, Plus, Search, Trash } from 'lucide-react'
import { blankClient, ClientEditor } from '../components/editors.tsx'
import { Button, Card, iconButtonClass, inputClass, Modal, PageHeader } from '../components/ui.tsx'
import { useStore } from '../lib/store.tsx'

export function Clients() {
  const { state, saveClient, deleteClient } = useStore()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<ReturnType<typeof blankClient> | null>(null)
  const [error, setError] = useState('')

  const clients = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.clients.filter((client) => {
      const hay = [client.name, client.nameAr, client.vatNumber, client.city, client.email, client.phone]
        .join(' ')
        .toLowerCase()
      return !q || hay.includes(q)
    })
  }, [query, state.clients])

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Buyer records used on quotations, proforma invoices, and tax invoices."
        action={
          <Button onClick={() => setEditing(blankClient())}>
            <Plus size={16} />
            Add client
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
              placeholder="Search clients"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                {['Client', 'VAT', 'City', 'Phone', 'Email', 'Actions'].map((heading) => (
                  <th key={heading} className="px-5 py-3 font-medium">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="px-5 py-3">
                    <div className="font-medium">{client.name}</div>
                    {client.nameAr && (
                      <div className="text-xs text-gray-500" dir="rtl">
                        {client.nameAr}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3">{client.vatNumber || '—'}</td>
                  <td className="px-5 py-3">{client.city || '—'}</td>
                  <td className="px-5 py-3">{client.phone || '—'}</td>
                  <td className="px-5 py-3">{client.email || '—'}</td>
                  <td className="px-5 py-3">
                    <div className="flex">
                      <button
                        type="button"
                        className={iconButtonClass}
                        aria-label={`Edit ${client.name}`}
                        onClick={() => setEditing(client)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={iconButtonClass}
                        aria-label={`Delete ${client.name}`}
                        onClick={() => {
                          const message = deleteClient(client.id)
                          setError(message ?? '')
                        }}
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-500">
                    No clients found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {editing && (
        <Modal title={state.clients.some((client) => client.id === editing.id) ? 'Edit client' : 'Add client'} onClose={() => setEditing(null)}>
          <ClientEditor
            initial={editing}
            onCancel={() => setEditing(null)}
            onSave={(client) => {
              saveClient(client)
              setEditing(null)
              setError('')
            }}
          />
        </Modal>
      )}
    </div>
  )
}
