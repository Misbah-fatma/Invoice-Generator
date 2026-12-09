import { useState, type FormEvent } from 'react'
import { Banner, Button, buttonClass, Card, Field, inputClass, PageHeader, SectionTitle } from '../components/ui.tsx'
import { todayISO } from '../lib/format.ts'
import { hydrate, useStore } from '../lib/store.tsx'
import type { Company } from '../lib/types.ts'

export function Settings() {
  const { state, saveCompany, resetDemo, replaceAll } = useStore()
  const [company, setCompany] = useState<Company>(state.company)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function update(patch: Partial<Company>) {
    setCompany((current) => ({ ...current, ...patch }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!company.name.trim()) {
      setError('Company name is required.')
      return
    }
    saveCompany({ ...company, name: company.name.trim() })
    setError('')
    setMessage('Company profile saved.')
  }

  function onLogo(file: File | undefined) {
    if (!file) return
    if (file.size > 400_000) {
      setError('Logo must be under 400 KB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      update({ logo: String(reader.result || '') })
      setError('')
    }
    reader.readAsDataURL(file)
  }

  function download() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `mizan-backup-${todayISO()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  function restore(file: File | undefined) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<typeof state>
        if (!parsed.company || !Array.isArray(parsed.documents)) {
          setError('That file is not an Invoice Generator backup.')
          return
        }
        const next = hydrate(parsed)
        replaceAll(next)
        setCompany(next.company)
        setError('')
        setMessage('Backup restored in this browser.')
      } catch {
        setError('Could not read that backup file.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div>
      <PageHeader
        title="Company Profile"
        subtitle="Seller details printed on every quotation and invoice."
      />
      <form className="space-y-4" onSubmit={submit}>
        {error && <Banner tone="error">{error}</Banner>}
        {message && <Banner>{message}</Banner>}
        <Card className="p-5">
          <SectionTitle>Business</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Legal name" required>
              <input className={inputClass} value={company.name} onChange={(e) => update({ name: e.target.value })} />
            </Field>
            <Field label="Arabic name">
              <input
                className={inputClass}
                dir="rtl"
                value={company.nameAr}
                onChange={(e) => update({ nameAr: e.target.value })}
              />
            </Field>
            <Field label="VAT number">
              <input
                className={inputClass}
                value={company.vatNumber}
                onChange={(e) => update({ vatNumber: e.target.value })}
              />
            </Field>
            <Field label="CR number">
              <input
                className={inputClass}
                value={company.crNumber}
                onChange={(e) => update({ crNumber: e.target.value })}
              />
            </Field>
            <Field label="Address">
              <input
                className={inputClass}
                value={company.address}
                onChange={(e) => update({ address: e.target.value })}
              />
            </Field>
            <Field label="Arabic address">
              <input
                className={inputClass}
                dir="rtl"
                value={company.addressAr}
                onChange={(e) => update({ addressAr: e.target.value })}
              />
            </Field>
            <Field label="City">
              <input className={inputClass} value={company.city} onChange={(e) => update({ city: e.target.value })} />
            </Field>
            <Field label="Arabic city">
              <input
                className={inputClass}
                dir="rtl"
                value={company.cityAr}
                onChange={(e) => update({ cityAr: e.target.value })}
              />
            </Field>
            <Field label="Country">
              <input
                className={inputClass}
                value={company.country}
                onChange={(e) => update({ country: e.target.value })}
              />
            </Field>
            <Field label="Phone">
              <input className={inputClass} value={company.phone} onChange={(e) => update({ phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input className={inputClass} value={company.email} onChange={(e) => update({ email: e.target.value })} />
            </Field>
            <Field label="Website">
              <input
                className={inputClass}
                value={company.website}
                onChange={(e) => update({ website: e.target.value })}
              />
            </Field>
            <Field label="Logo" hint="PNG or JPG under 400 KB. Shown on the printed document.">
              <input
                className={inputClass}
                type="file"
                accept="image/*"
                onChange={(e) => onLogo(e.target.files?.[0])}
              />
            </Field>
            <div className="flex items-end">
              {company.logo ? (
                <div className="flex items-center gap-3">
                  <img src={company.logo} alt="" className="h-14 rounded-lg object-contain" />
                  <Button variant="ghost" onClick={() => update({ logo: '' })}>
                    Remove logo
                  </Button>
                </div>
              ) : (
                <p className="pb-3 text-sm text-gray-400">No logo yet. Initials are used instead.</p>
              )}
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <SectionTitle>Bank & default terms</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank">
              <input
                className={inputClass}
                value={company.bankName}
                onChange={(e) => update({ bankName: e.target.value })}
              />
            </Field>
            <Field label="Account name">
              <input
                className={inputClass}
                value={company.accountName}
                onChange={(e) => update({ accountName: e.target.value })}
              />
            </Field>
            <Field label="IBAN" className="sm:col-span-2">
              <input className={inputClass} value={company.iban} onChange={(e) => update({ iban: e.target.value })} />
            </Field>
            <Field label="Default terms & conditions" className="sm:col-span-2">
              <textarea
                className={`${inputClass} h-36 py-3`}
                value={company.defaultTerms}
                onChange={(e) => update({ defaultTerms: e.target.value })}
              />
            </Field>
          </div>
        </Card>
        <div className="flex justify-end">
          <Button type="submit">Save profile</Button>
        </div>
      </form>
      <Card className="mt-4 p-5">
        <SectionTitle>Browser data</SectionTitle>
        <p className="mb-4 text-sm text-gray-500">
          Everything lives in this browser. Download a backup before you clear site data.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={download}>
            Download backup
          </Button>
          <label className={buttonClass('secondary')}>
            Restore backup
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(event) => restore(event.target.files?.[0])}
            />
          </label>
          <Button
            variant="danger"
            onClick={() => {
              if (window.confirm('Replace the current workspace with the sample company?')) {
                resetDemo()
                setCompany(sampleAfterReset())
                setMessage('Sample data restored.')
                setError('')
              }
            }}
          >
            Restore sample data
          </Button>
        </div>
      </Card>
    </div>
  )
}

function sampleAfterReset() {
  return hydrate({}).company
}
