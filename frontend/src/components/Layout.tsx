import { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Building2,
  ChevronDown,
  FileMinus,
  FileText,
  Landmark,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  Percent,
  Receipt,
  Ruler,
  Scale,
  ScrollText,
  Search,
  Settings,
  ShoppingCart,
  Sun,
  Tags,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { Notifications } from './Notifications.tsx'
import { cn } from '../lib/cn.ts'
import { useAuth } from '../lib/auth.tsx'
import { DOC_META } from '../lib/meta.ts'
import { useStore } from '../lib/store.tsx'
import type { LucideIcon } from 'lucide-react'

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean }

const DASHBOARD: Item = { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: 'Sales',
    items: [
      { to: '/clients', label: 'Clients', icon: Users },
      { to: '/products', label: 'Products', icon: Package },
      { to: '/quotations', label: 'Quotations', icon: FileText },
      { to: '/proforma', label: 'Proforma Invoices', icon: ScrollText },
      { to: '/invoices', label: 'E-Invoices', icon: Receipt },
      { to: '/credit-notes', label: 'Credit Notes', icon: FileMinus },
      { to: '/delivery-notes', label: 'Delivery Notes', icon: Truck },
      { to: '/payments', label: 'Payments Receivable', icon: Wallet },
    ],
  },
  {
    label: 'Purchases',
    items: [
      { to: '/suppliers', label: 'Suppliers', icon: Building2 },
      { to: '/purchase-orders', label: 'Purchase Orders', icon: ShoppingCart },
      { to: '/expenses', label: 'Expenses', icon: Receipt },
      { to: '/debit-notes', label: 'Debit Notes', icon: FileMinus },
      { to: '/supplier-payments', label: 'Payments', icon: Wallet },
    ],
  },
  {
    label: 'Accounting',
    items: [
      { to: '/reports/profit-loss', label: 'Profit & Loss', icon: Landmark },
      { to: '/reports/trial-balance', label: 'Trial Balance', icon: Scale },
      { to: '/reports/balance-sheet', label: 'Balance Sheet', icon: Landmark },
      { to: '/reports/client-statement', label: 'Client Statement', icon: Users },
      { to: '/reports/chart-of-accounts', label: 'Chart of Accounts', icon: BookOpen },
      { to: '/reports/supplier-statement', label: 'Supplier Statement', icon: Building2 },
      { to: '/reports/journals', label: 'Journal Entries', icon: BookOpen },
      { to: '/reports/vat', label: 'VAT Returns Summary', icon: Percent },
    ],
  },
  {
    label: 'Settings',
    items: [
      { to: '/settings', label: 'Company Profile', icon: Building2 },
      { to: '/units', label: 'Units of Measurement', icon: Ruler },
      { to: '/product-categories', label: 'Product Categories', icon: Tags },
      { to: '/client-categories', label: 'Client Categories', icon: Tags },
      { to: '/expense-categories', label: 'Expense Categories', icon: Tags },
    ],
  },
]

const LINKS = [DASHBOARD, ...GROUPS.flatMap((group) => group.items)]

function navRow(active: boolean) {
  return cn(
    'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/10',
    active && 'bg-white/10',
  )
}

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

const GROUP_ICONS: Record<string, LucideIcon> = {
  Sales: Receipt,
  Purchases: ShoppingCart,
  Accounting: Scale,
  Settings,
}

export function Layout() {
  const { state, setTheme, sync } = useStore()
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [menuPath, setMenuPath] = useState(location.pathname)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    Sales: true,
    Purchases: true,
    Accounting: true,
    Settings: true,
  })
  const [palette, setPalette] = useState(false)
  const [profile, setProfile] = useState(false)
  const [query, setQuery] = useState('')

  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname)
    setOpen(false)
    setPalette(false)
    setProfile(false)
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette(true)
      }
      if (event.key === 'Escape') setPalette(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const pages = LINKS.filter((item) => !q || item.label.toLowerCase().includes(q)).slice(0, 8)
    const docs = state.documents
      .filter((doc) => {
        const client = state.clients.find((item) => item.id === doc.clientId)
        const supplier = state.suppliers.find((item) => item.id === doc.supplierId)
        const hay = [doc.number, doc.subject, client?.name, supplier?.name].join(' ').toLowerCase()
        return !q || hay.includes(q)
      })
      .slice(0, 6)
    return { pages, docs }
  }, [query, state.clients, state.documents, state.suppliers])

  return (
    <div className="min-h-screen text-gray-800 dark:text-gray-100">
      {open && (
        <button
          type="button"
          className="no-print fixed inset-0 z-30 bg-gray-950/50 lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col bg-[#10281f] text-emerald-50 shadow-[8px_0_30px_rgba(16,40,31,0.12)] transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 to-emerald-700 text-white shadow-lg shadow-black/20">
            <FileText size={18} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[15px] leading-tight font-medium whitespace-nowrap text-white">Invoice Generator</div>
            <div className="mt-0.5 text-[11px] tracking-wide text-emerald-100/70">Billing workspace</div>
          </div>
          <button
            type="button"
            className="ml-auto rounded-lg p-2 text-emerald-100/80 hover:bg-white/10 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
          <NavLink to={DASHBOARD.to} end className={({ isActive }) => navRow(isActive)}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-300/15 text-emerald-100">
              <DASHBOARD.icon size={16} />
            </span>
            <span className="text-[13px] font-semibold tracking-wide text-white">{DASHBOARD.label}</span>
          </NavLink>
          {GROUPS.map((group) => {
            const active = group.items.some((item) =>
              item.end ? location.pathname === item.to : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
            )
            const hidden = collapsed[group.label]
            const GroupIcon = GROUP_ICONS[group.label]
            return (
              <div key={group.label}>
                <button
                  type="button"
                  aria-expanded={!hidden}
                  className={navRow(active)}
                  onClick={() => setCollapsed((current) => ({ ...current, [group.label]: !current[group.label] }))}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-300/15 text-emerald-100">
                    {GroupIcon && <GroupIcon size={16} />}
                  </span>
                  <span className="text-[13px] font-semibold tracking-wide text-white">{group.label}</span>
                  <ChevronDown
                    size={16}
                    className={cn('ml-auto text-emerald-100/55 transition-transform duration-200', hidden && '-rotate-90')}
                  />
                </button>
                <div className={cn('grid transition-[grid-template-rows] duration-200', hidden ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}>
                  <div className="overflow-hidden">
                    <div className={cn('space-y-0.5', group.label && 'mt-1 ml-4 border-l border-white/10 py-1 pl-2')}>
                      {group.items.map((item) => (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-emerald-50/70 transition hover:bg-white/10 hover:text-white',
                              isActive && 'bg-white/15 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]',
                            )
                          }
                        >
                          <item.icon size={16} className="shrink-0 opacity-80" />
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </nav>
        <div className="border-t border-white/10 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-300/20 text-xs font-semibold text-white">
              {initials(user?.name || 'U')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-white">{user?.name}</div>
            </div>
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-xs text-emerald-100/80 hover:bg-white/10"
              onClick={() => void logout()}
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[280px] print:pl-0">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-emerald-900/10 bg-[#f7faf7]/85 px-4 backdrop-blur-md sm:px-6 dark:border-white/10 dark:bg-[#071510]/80">
          <button
            type="button"
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden dark:text-gray-300 dark:hover:bg-white/10"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <button
            type="button"
            className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-emerald-900/10 bg-white/80 px-4 text-left text-sm text-gray-500 shadow-sm sm:max-w-md dark:border-white/10 dark:bg-white/5"
            onClick={() => setPalette(true)}
          >
            <Search size={16} />
            <span className="truncate">Search or type a command…</span>
            <span className="ml-auto hidden rounded-full border border-emerald-900/10 px-1.5 py-0.5 text-[11px] text-gray-400 sm:inline dark:border-white/10">
              ⌘K
            </span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <Notifications />
            <div className="relative">
              <button
                type="button"
                className="inline-flex size-10 items-center justify-center rounded-full bg-[#143d2e] text-xs font-semibold text-white shadow-sm transition hover:bg-[#10281f]"
                aria-label="Profile"
                aria-expanded={profile}
                onClick={() => setProfile((current) => !current)}
              >
                {initials(user?.name || 'U')}
              </button>
              {profile && (
                <>
                  <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close profile" onClick={() => setProfile(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#10281f]">
                    <div className="border-b border-emerald-950/10 px-4 py-3 dark:border-white/10">
                      <div className="truncate text-sm font-semibold text-gray-900 dark:text-white">{user?.name}</div>
                      <div className="mt-0.5 truncate text-xs text-gray-500 dark:text-emerald-100/60">{user?.email}</div>
                    </div>
                    <button
                      type="button"
                      className="flex w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-[#f3f7f4] dark:text-emerald-50 dark:hover:bg-white/5"
                      onClick={() => void logout()}
                    >
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm transition hover:bg-brand-600"
              onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}
              aria-label={state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {state.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8 print:p-0">
          <Outlet />
        </main>
      </div>

      {palette && (
        <div className="no-print fixed inset-0 z-50 flex items-start justify-center bg-gray-950/40 px-4 pt-[12vh]">
          <button type="button" className="absolute inset-0" aria-label="Close search" onClick={() => setPalette(false)} />
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#151b2e]">
            <div className="flex items-center gap-2 border-b border-gray-200 px-4 dark:border-gray-800">
              <Search size={16} className="text-gray-400" />
              <input
                autoFocus
                className="h-12 w-full bg-transparent text-sm outline-none"
                placeholder="Search pages and documents"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <div className="max-h-[360px] overflow-y-auto p-2">
              {results.pages.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-white/10"
                  onClick={() => navigate(item.to)}
                >
                  <item.icon size={16} />
                  {item.label}
                </button>
              ))}
              {results.docs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-white/10"
                  onClick={() => navigate(`${DOC_META[doc.kind].path}/${doc.id}`)}
                >
                  <span className="font-medium">{doc.number}</span>
                  <span className="truncate text-gray-500">{doc.subject || DOC_META[doc.kind].singular}</span>
                </button>
              ))}
              {!results.pages.length && !results.docs.length && (
                <p className="px-3 py-6 text-center text-sm text-gray-500">No matches.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
