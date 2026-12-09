import { useState, type FormEvent } from 'react'
import { Button, Card, PageHeader, inputClass } from '../components/ui.tsx'
import { useStore } from '../lib/store.tsx'

export function Units() {
  const { state, addUnit, deleteUnit } = useStore()
  const [unit, setUnit] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    addUnit(unit)
    setUnit('')
  }

  return (
    <div>
      <PageHeader
        title="Units of Measurement"
        subtitle="Units available when you add a product or a document line."
      />
      <Card className="max-w-2xl p-5">
        <form className="flex gap-3" onSubmit={submit}>
          <input
            className={inputClass}
            placeholder="Add a unit, for example Box"
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
          />
          <Button type="submit">Add</Button>
        </form>
        <div className="mt-5 flex flex-wrap gap-2">
          {state.units.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-sm dark:bg-white/10"
            >
              {item}
              <button
                type="button"
                className="text-gray-400 hover:text-red-500"
                aria-label={`Remove ${item}`}
                onClick={() => deleteUnit(item)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </Card>
    </div>
  )
}
