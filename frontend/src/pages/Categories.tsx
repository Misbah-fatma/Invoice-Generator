import { useState, type FormEvent } from 'react'
import { Trash } from 'lucide-react'
import { Button, Card, iconButtonClass, inputClass, PageHeader } from '../components/ui.tsx'
import { useStore } from '../lib/store.tsx'

type Field = 'productCategories' | 'clientCategories' | 'expenseCategories'

export function Categories({
  title,
  subtitle,
  field,
}: {
  title: string
  subtitle: string
  field: Field
}) {
  const { state, addCategory, deleteCategory } = useStore()
  const [name, setName] = useState('')
  const items = state[field]

  function submit(event: FormEvent) {
    event.preventDefault()
    addCategory(field, name)
    setName('')
  }

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <Card className="max-w-xl p-5">
        <form className="flex gap-2" onSubmit={submit}>
          <input className={inputClass} placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit">Add</Button>
        </form>
        <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-800">
          {items.map((item) => (
            <li key={item} className="flex items-center justify-between py-2 text-sm">
              <span>{item}</span>
              <button type="button" className={iconButtonClass} aria-label={`Delete ${item}`} onClick={() => deleteCategory(field, item)}>
                <Trash size={16} />
              </button>
            </li>
          ))}
          {!items.length && <li className="py-6 text-center text-sm text-gray-500">No categories yet.</li>}
        </ul>
      </Card>
    </div>
  )
}
