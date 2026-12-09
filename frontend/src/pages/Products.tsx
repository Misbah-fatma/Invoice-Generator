import { useMemo, useState } from 'react'
import { Pencil, Plus, Search, Trash } from 'lucide-react'
import { blankProduct, ProductEditor } from '../components/editors.tsx'
import { Button, Card, iconButtonClass, inputClass, Modal, PageHeader } from '../components/ui.tsx'
import { money } from '../lib/format.ts'
import { useStore } from '../lib/store.tsx'

export function Products() {
  const { state, saveProduct, deleteProduct } = useStore()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<ReturnType<typeof blankProduct> | null>(null)

  const products = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.products.filter((product) => {
      const hay = [product.name, product.nameAr, product.sku].join(' ').toLowerCase()
      return !q || hay.includes(q)
    })
  }, [query, state.products])

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Items and services with a default price, unit, and VAT rate."
        action={
          <Button onClick={() => setEditing(blankProduct(state.units[0] ?? 'Pcs'))}>
            <Plus size={16} />
            Add product
          </Button>
        }
      />
      <Card>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <div className="relative max-w-md">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
            <input
              className={`${inputClass} pl-9`}
              placeholder="Search products"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                {['Product', 'SKU', 'UOM', 'Price', 'VAT', 'Actions'].map((heading) => (
                  <th key={heading} className="px-5 py-3 font-medium">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="px-5 py-3">
                    <div className="font-medium">{product.name}</div>
                    {product.nameAr && (
                      <div className="text-xs text-gray-500" dir="rtl">
                        {product.nameAr}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3">{product.sku || '—'}</td>
                  <td className="px-5 py-3">{product.uom}</td>
                  <td className="px-5 py-3">{money(product.price)}</td>
                  <td className="px-5 py-3">{product.vatRate}%</td>
                  <td className="px-5 py-3">
                    <div className="flex">
                      <button
                        type="button"
                        className={iconButtonClass}
                        aria-label={`Edit ${product.name}`}
                        onClick={() => setEditing(product)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={iconButtonClass}
                        aria-label={`Delete ${product.name}`}
                        onClick={() => deleteProduct(product.id)}
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-500">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {editing && (
        <Modal
          title={state.products.some((product) => product.id === editing.id) ? 'Edit product' : 'Add product'}
          onClose={() => setEditing(null)}
        >
          <ProductEditor
            initial={editing}
            units={state.units}
            onCancel={() => setEditing(null)}
            onSave={(product) => {
              saveProduct(product)
              setEditing(null)
            }}
          />
        </Modal>
      )}
    </div>
  )
}
