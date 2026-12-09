import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout.tsx'
import { useAuth } from './lib/auth.tsx'
import { StoreProvider } from './lib/store.tsx'
import { Login } from './pages/Login.tsx'
import { Categories } from './pages/Categories.tsx'
import { Clients } from './pages/Clients.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { DocForm } from './pages/DocForm.tsx'
import { DocList } from './pages/DocList.tsx'
import { DocView } from './pages/DocView.tsx'
import { Expenses } from './pages/Expenses.tsx'
import { Payments } from './pages/Payments.tsx'
import { Products } from './pages/Products.tsx'
import { Reports } from './pages/Reports.tsx'
import { Settings } from './pages/Settings.tsx'
import { Suppliers } from './pages/Suppliers.tsx'
import { Units } from './pages/Units.tsx'
import type { DocKind } from './lib/types.ts'

function docs(path: string, kind: DocKind) {
  return [
    <Route key={path} path={path} element={<DocList kind={kind} />} />,
    <Route key={`${path}-new`} path={`${path}/new`} element={<DocForm kind={kind} />} />,
    <Route key={`${path}-view`} path={`${path}/:id`} element={<DocView kind={kind} />} />,
    <Route key={`${path}-edit`} path={`${path}/:id/edit`} element={<DocForm kind={kind} />} />,
  ]
}

export default function App() {
  const { user, ready } = useAuth()
  if (!ready) {
    return <div className="grid min-h-screen place-items-center text-sm text-gray-500">Checking sign-in…</div>
  }
  if (!user) return <Login />
  return (
    <StoreProvider>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="products" element={<Products />} />
        <Route path="suppliers" element={<Suppliers />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="payments" element={<Payments direction="in" />} />
        <Route path="supplier-payments" element={<Payments direction="out" />} />
        <Route path="units" element={<Units />} />
        <Route path="settings" element={<Settings />} />
        <Route
          path="product-categories"
          element={<Categories title="Product Categories" subtitle="Groups for products and services." field="productCategories" />}
        />
        <Route
          path="client-categories"
          element={<Categories title="Client Categories" subtitle="Groups for customer records." field="clientCategories" />}
        />
        <Route
          path="expense-categories"
          element={<Categories title="Expense Categories" subtitle="Groups for operating costs." field="expenseCategories" />}
        />
        {docs('quotations', 'quotation')}
        {docs('proforma', 'proforma')}
        {docs('invoices', 'invoice')}
        {docs('credit-notes', 'credit')}
        {docs('delivery-notes', 'delivery')}
        {docs('purchase-orders', 'purchase')}
        {docs('debit-notes', 'debit')}
        <Route path="reports/profit-loss" element={<Reports view="pnl" />} />
        <Route path="reports/trial-balance" element={<Reports view="trial" />} />
        <Route path="reports/balance-sheet" element={<Reports view="balance" />} />
        <Route path="reports/client-statement" element={<Reports view="client" />} />
        <Route path="reports/chart-of-accounts" element={<Reports view="chart" />} />
        <Route path="reports/supplier-statement" element={<Reports view="supplier" />} />
        <Route path="reports/journals" element={<Reports view="journals" />} />
        <Route path="reports/vat" element={<Reports view="vat" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </StoreProvider>
  )
}
