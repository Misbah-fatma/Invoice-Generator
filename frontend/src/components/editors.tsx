import { useState, type FormEvent } from 'react'
import { Button, Field, inputClass } from './ui.tsx'
import type { Client, Product } from '../lib/types.ts'

export function ClientEditor({
  initial,
  onCancel,
  onSave,
}: {
  initial: Client
  onCancel: () => void
  onSave: (client: Client) => void
}) {
  const [client, setClient] = useState(initial)
  const [error, setError] = useState('')

  function update(patch: Partial<Client>) {
    setClient((current) => ({ ...current, ...patch }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!client.name.trim()) {
      setError('Client name is required.')
      return
    }
    onSave({ ...client, name: client.name.trim() })
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code">
          <input className={inputClass} value={client.code} onChange={(e) => update({ code: e.target.value })} />
        </Field>
        <Field label="Type">
          <select
            className={inputClass}
            value={client.clientType}
            onChange={(e) => update({ clientType: e.target.value as Client['clientType'] })}
          >
            <option value="business">Business</option>
            <option value="individual">Individual</option>
          </select>
        </Field>
        <Field label="Client name" required>
          <input className={inputClass} value={client.name} onChange={(e) => update({ name: e.target.value })} />
        </Field>
        <Field label="Arabic name">
          <input
            className={inputClass}
            dir="rtl"
            value={client.nameAr}
            onChange={(e) => update({ nameAr: e.target.value })}
          />
        </Field>
        <Field label="VAT number" hint="15 digits for a standard tax invoice.">
          <input
            className={inputClass}
            value={client.vatNumber}
            onChange={(e) => update({ vatNumber: e.target.value })}
          />
        </Field>
        <Field label="CR number">
          <input className={inputClass} value={client.crNumber} onChange={(e) => update({ crNumber: e.target.value })} />
        </Field>
        <Field label="Contact person">
          <input className={inputClass} value={client.contact} onChange={(e) => update({ contact: e.target.value })} />
        </Field>
        <Field label="Phone">
          <input className={inputClass} value={client.phone} onChange={(e) => update({ phone: e.target.value })} />
        </Field>
        <Field label="Email" className="sm:col-span-2">
          <input
            className={inputClass}
            type="email"
            value={client.email}
            onChange={(e) => update({ email: e.target.value })}
          />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <input className={inputClass} value={client.address} onChange={(e) => update({ address: e.target.value })} />
        </Field>
        <Field label="City">
          <input className={inputClass} value={client.city} onChange={(e) => update({ city: e.target.value })} />
        </Field>
        <Field label="Country">
          <input className={inputClass} value={client.country} onChange={(e) => update({ country: e.target.value })} />
        </Field>
        <Field label="Category">
          <input className={inputClass} value={client.category} onChange={(e) => update({ category: e.target.value })} />
        </Field>
        <Field label="Payment terms (days)">
          <input
            type="number"
            min={0}
            className={inputClass}
            value={client.paymentTermsDays}
            onChange={(e) => update({ paymentTermsDays: Number(e.target.value) })}
          />
        </Field>
        <Field label="Credit limit">
          <input
            type="number"
            min={0}
            step="0.01"
            className={inputClass}
            value={client.creditLimit}
            onChange={(e) => update({ creditLimit: Number(e.target.value) })}
          />
        </Field>
        <Field label="Status">
          <select
            className={inputClass}
            value={client.status}
            onChange={(e) => update({ status: e.target.value as Client['status'] })}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save client</Button>
      </div>
    </form>
  )
}

export function ProductEditor({
  initial,
  units,
  onCancel,
  onSave,
}: {
  initial: Product
  units: string[]
  onCancel: () => void
  onSave: (product: Product) => void
}) {
  const [product, setProduct] = useState(initial)
  const [error, setError] = useState('')

  function update(patch: Partial<Product>) {
    setProduct((current) => ({ ...current, ...patch }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!product.name.trim()) {
      setError('Product name is required.')
      return
    }
    onSave({ ...product, name: product.name.trim(), price: Number(product.price) || 0 })
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" required>
          <input className={inputClass} value={product.name} onChange={(e) => update({ name: e.target.value })} />
        </Field>
        <Field label="Arabic name">
          <input
            className={inputClass}
            dir="rtl"
            value={product.nameAr}
            onChange={(e) => update({ nameAr: e.target.value })}
          />
        </Field>
        <Field label="SKU">
          <input className={inputClass} value={product.sku} onChange={(e) => update({ sku: e.target.value })} />
        </Field>
        <Field label="UOM">
          <input
            className={inputClass}
            list="product-uom"
            value={product.uom}
            onChange={(e) => update({ uom: e.target.value })}
          />
          <datalist id="product-uom">
            {units.map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>
        </Field>
        <Field label="Unit price">
          <input
            className={inputClass}
            type="number"
            min={0}
            step="0.01"
            value={product.price}
            onChange={(e) => update({ price: Number(e.target.value) })}
          />
        </Field>
        <Field label="VAT %">
          <input
            className={inputClass}
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={product.vatRate}
            onChange={(e) => update({ vatRate: Number(e.target.value) })}
          />
        </Field>
        <Field label="Type">
          <select
            className={inputClass}
            value={product.productType}
            onChange={(e) => update({ productType: e.target.value as Product['productType'] })}
          >
            <option value="product">Product</option>
            <option value="service">Service</option>
          </select>
        </Field>
        <Field label="Purchase price">
          <input
            className={inputClass}
            type="number"
            min={0}
            step="0.01"
            value={product.purchasePrice}
            onChange={(e) => update({ purchasePrice: Number(e.target.value) })}
          />
        </Field>
        <Field label="Category">
          <input className={inputClass} value={product.category} onChange={(e) => update({ category: e.target.value })} />
        </Field>
        <Field label="Stock">
          <input
            className={inputClass}
            type="number"
            step="0.01"
            value={product.stock}
            onChange={(e) => update({ stock: Number(e.target.value) })}
          />
        </Field>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save product</Button>
      </div>
    </form>
  )
}

export function blankClient(): Client {
  return {
    id: crypto.randomUUID(),
    name: '',
    nameAr: '',
    vatNumber: '',
    crNumber: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: 'Saudi Arabia',
    contact: '',
    code: '',
    clientType: 'business',
    paymentTermsDays: 0,
    creditLimit: 0,
    status: 'active',
    category: '',
  }
}

export function blankProduct(uom = 'Pcs'): Product {
  return {
    id: crypto.randomUUID(),
    name: '',
    nameAr: '',
    sku: '',
    uom,
    price: 0,
    vatRate: 15,
    productType: 'service',
    purchasePrice: 0,
    category: '',
    stock: 0,
  }
}
