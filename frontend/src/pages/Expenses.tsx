import { useState, type FormEvent } from 'react'
import { Plus, Trash } from 'lucide-react'
import { Button, Card, Field, iconButtonClass, inputClass, Modal, PageHeader } from '../components/ui.tsx'
import { nextCode } from '../lib/factory.ts'
import { money, todayISO } from '../lib/format.ts'
import { round2 } from '../lib/calc.ts'
import { useStore } from '../lib/store.tsx'
import type { Expense } from '../lib/types.ts'

export function Expenses() {
  const { state, saveExpense, deleteExpense } = useStore()
  const [editing, setEditing] = useState<Expense | null>(null)

  return (
    <div>
      <PageHeader
        title="Expenses"
        subtitle="Operating costs. Posted expenses reduce cash and are included in profit and VAT."
        action={
          <Button
            onClick={() =>
              setEditing({
                id: crypto.randomUUID(),
                number: nextCode(state.expenses.map((item) => item.number), 'EXP'),
                date: todayISO(),
                category: state.expenseCategories[0] ?? '',
                supplierId: '',
                description: '',
                amount: 0,
                vatRate: 15,
                status: 'draft',
              })
            }
          >
            <Plus size={16} />
            Add expense
          </Button>
        }
      />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                {['Expense', 'Date', 'Category', 'Amount', 'VAT', 'Status', ''].map((heading) => (
                  <th key={heading} className="px-5 py-3 font-medium">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.expenses.map((expense) => (
                <tr key={expense.id} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="px-5 py-3">
                    <div className="font-medium">{expense.number}</div>
                    <div className="text-xs text-gray-500">{expense.description}</div>
                  </td>
                  <td className="px-5 py-3">{expense.date}</td>
                  <td className="px-5 py-3">{expense.category || '—'}</td>
                  <td className="px-5 py-3">{money(expense.amount)}</td>
                  <td className="px-5 py-3">{expense.vatRate}%</td>
                  <td className="px-5 py-3 capitalize">{expense.status}</td>
                  <td className="px-5 py-3">
                    <div className="flex">
                      <button type="button" className={iconButtonClass} onClick={() => setEditing(expense)} aria-label="Edit expense">
                        Edit
                      </button>
                      <button type="button" className={iconButtonClass} onClick={() => deleteExpense(expense.id)} aria-label="Delete expense">
                        <Trash size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!state.expenses.length && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-gray-500">
                    No expenses yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {editing && (
        <Modal title="Expense" onClose={() => setEditing(null)}>
          <ExpenseForm
            initial={editing}
            categories={state.expenseCategories}
            suppliers={state.suppliers}
            onCancel={() => setEditing(null)}
            onSave={(expense) => {
              saveExpense(expense)
              setEditing(null)
            }}
          />
        </Modal>
      )}
    </div>
  )
}

function ExpenseForm({
  initial,
  categories,
  suppliers,
  onCancel,
  onSave,
}: {
  initial: Expense
  categories: string[]
  suppliers: { id: string; name: string }[]
  onCancel: () => void
  onSave: (expense: Expense) => void
}) {
  const [expense, setExpense] = useState(initial)
  const [error, setError] = useState('')
  const vat = round2(expense.amount * (expense.vatRate / 100))

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!expense.description.trim() || expense.amount <= 0) {
      setError('Add a description and an amount greater than zero.')
      return
    }
    onSave({ ...expense, description: expense.description.trim(), amount: round2(expense.amount) })
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" required>
          <input type="date" className={inputClass} value={expense.date} onChange={(e) => setExpense({ ...expense, date: e.target.value })} />
        </Field>
        <Field label="Category">
          <input
            className={inputClass}
            list="expense-categories"
            value={expense.category}
            onChange={(e) => setExpense({ ...expense, category: e.target.value })}
          />
          <datalist id="expense-categories">
            {categories.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </Field>
        <Field label="Supplier">
          <select className={inputClass} value={expense.supplierId} onChange={(e) => setExpense({ ...expense, supplierId: e.target.value })}>
            <option value="">None</option>
            {suppliers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select
            className={inputClass}
            value={expense.status}
            onChange={(e) => setExpense({ ...expense, status: e.target.value as Expense['status'] })}
          >
            <option value="draft">Draft</option>
            <option value="posted">Posted</option>
          </select>
        </Field>
        <Field label="Description" required className="sm:col-span-2">
          <input className={inputClass} value={expense.description} onChange={(e) => setExpense({ ...expense, description: e.target.value })} />
        </Field>
        <Field label="Amount (excl. VAT)" required>
          <input
            type="number"
            min={0}
            step="0.01"
            className={inputClass}
            value={expense.amount}
            onChange={(e) => setExpense({ ...expense, amount: Number(e.target.value) })}
          />
        </Field>
        <Field label="VAT %">
          <input
            type="number"
            min={0}
            max={100}
            step="0.01"
            className={inputClass}
            value={expense.vatRate}
            onChange={(e) => setExpense({ ...expense, vatRate: Number(e.target.value) })}
          />
        </Field>
      </div>
      <p className="text-sm text-gray-500">
        VAT {money(vat)} · Total {money(round2(expense.amount + vat))}
      </p>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save expense</Button>
      </div>
    </form>
  )
}
