import React, { useState, useEffect } from 'react'
import ProductForm from '../components/ProductForm'
import ProductList from '../components/ProductList'
import { getProducts, getSales, getEmployees } from '../utils/storage'
import { exportProductSalesToExcel } from '../utils/exportExcel'

export default function Admin({ role, employees, currentUser, onLogout }) {
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])

  useEffect(() => {
    async function load() {
      setProducts(await getProducts())
      setSales(await getSales())
    }
    load()

    const interval = setInterval(async () => {
      setSales(await getSales())
    }, 2000)

    return () => clearInterval(interval)
  }, [])

  async function refresh() {
    setProducts(await getProducts())
    setSales(await getSales())
  }

  async function downloadEmployeeReport(empId) {
    const rows = []
    const prodForEmp = products.filter(
      p => p.declared_for_user_id === empId || p.employeeId === empId
    )

    prodForEmp.forEach(p => {
      const salesForP = sales.filter(
        s => s.product_id === p.id || s.productId === p.id
      )
      salesForP.forEach(s =>
        rows.push({
          product: p.name,
          qty: s.qty || s.quantity || 0,
          totalSale: s.total_sale || s.totalSale || 0,
          totalProfit: role === 'admin' ? s.total_profit || s.totalProfit || 0 : null,
          employee: s.employeeName || 'N/A'
        })
      )
    })

    exportProductSalesToExcel(`${empId}_report_local.xlsx`, rows)
  }

  const totalSales = sales.reduce((a, s) => a + (s.total_sale || s.totalSale || 0), 0)
  const totalQty = sales.reduce((a, s) => a + (s.qty || s.quantity || 0), 0)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight text-on-background font-headline">
             {currentUser?.name || 'Administrateur'}
          </h2>
          <p className="text-on-primary-container mt-2 font-medium">
            Vue d'ensemble des performances
          </p>
        </div>
        <button onClick={onLogout} className="btn-secondary">
          Déconnexion
        </button>
      </div>

      {/* Métriques principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Revenue Total */}
        <div className="metric-card">
          <div className="flex justify-between items-start mb-4">
            <span className="p-3 bg-secondary/10 text-secondary rounded-xl">
              <span className="material-symbols-outlined">payments</span>
            </span>
            <span className="badge badge-positive">+18%</span>
          </div>
          <p className="text-on-primary-container text-sm font-semibold uppercase tracking-wider">
            Revenue Total
          </p>
          <h3 className="text-3xl font-bold text-on-background mt-2 font-headline">
            {totalSales.toFixed(0)} FCFA
          </h3>
          <div className="mt-4 h-1 w-full bg-surface-container-highest rounded-full overflow-hidden">
            <div className="h-full w-[72%] bg-secondary rounded-full"></div>
          </div>
        </div>

        {/* Transactions */}
        <div className="metric-card">
          <div className="flex justify-between items-start mb-4">
            <span className="p-3 bg-primary/10 text-primary rounded-xl">
              <span className="material-symbols-outlined">receipt_long</span>
            </span>
            <span className="badge badge-positive">+5.2%</span>
          </div>
          <p className="text-on-primary-container text-sm font-semibold uppercase tracking-wider">
            Transactions
          </p>
          <h3 className="text-3xl font-bold text-on-background mt-2 font-headline">
            {sales.length}
          </h3>
          <p className="text-xs text-on-primary-container mt-4">
            Aujourd'hui
          </p>
        </div>

        {/* Articles vendus */}
        <div className="metric-card">
          <div className="flex justify-between items-start mb-4">
            <span className="p-3 bg-tertiary/10 text-tertiary rounded-xl">
              <span className="material-symbols-outlined">shopping_basket</span>
            </span>
          </div>
          <p className="text-on-primary-container text-sm font-semibold uppercase tracking-wider">
            Articles vendus
          </p>
          <h3 className="text-3xl font-bold text-on-background mt-2 font-headline">
            {totalQty}
          </h3>
          <p className="text-xs text-on-primary-container mt-4">Unités</p>
        </div>
      </div>

      {/* Gestion des produits */}
      <div className="card">
        <h3 className="text-xl font-bold font-headline mb-6">
          Gestion des produits
        </h3>
        <ProductForm
          employees={employees}
          onSaved={refresh}
          role={role}
        />
        <div className="mt-6">
          <ProductList
            products={products}
            onSelect={() => {}}
            role={role}
            employees={employees}
          />
        </div>
      </div>

      {/* Performance par employé */}
      <div className="card">
        <h3 className="text-xl font-bold font-headline mb-6">
          Performance par employé
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {employees.map(emp => {
            const prods = products.filter(
              p => p.declared_for_user_id === emp.id || p.employeeId === emp.id
            )
            const empSales = sales.filter(
              s => String(s.employee_id) === String(emp.id) || String(s.employeeId) === String(emp.id)
            )
            const empTotalQty = empSales.reduce((a, s) => a + (s.qty || s.quantity || 0), 0)
            const empTotalAmount = empSales.reduce((a, s) => a + (s.total_sale || s.totalSale || 0), 0)
            const empProfit = empSales.reduce((a, s) => a + (s.total_profit || s.totalProfit || 0), 0)

            return (
              <div
                key={emp.id}
                className="p-4 bg-surface-container-high rounded-xl"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-headline font-bold text-on-background">
                      {emp.name}
                    </p>
                    <p className="text-xs text-on-primary-container">
                      {emp.email}
                    </p>
                  </div>
                  <button
                    onClick={() => downloadEmployeeReport(emp.id)}
                    className="px-3 py-1 bg-secondary text-on-secondary text-xs font-bold rounded-full hover:opacity-90 transition-opacity"
                  >
                    Exporter
                  </button>
                </div>
                <div className="flex gap-4 text-sm">
                  <span className="text-on-primary-container">
                    {prods.length} produits
                  </span>
                  <span className="text-on-primary-container">
                    {empTotalQty} ventes
                  </span>
                  <span className="text-secondary font-bold">
                    {empTotalAmount.toFixed(0)} FCFA
                  </span>
                </div>
                {role === 'admin' && (
                  <p className="text-xs text-tertiary mt-2 font-bold">
                    Bénéfice: {empProfit.toFixed(0)} FCFA
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Ventes récentes */}
      <div className="card">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold font-headline">Ventes récentes</h3>
          <span className="material-symbols-outlined text-primary cursor-pointer">
            more_vert
          </span>
        </div>
        {sales.length === 0 ? (
          <p className="text-on-primary-container text-center py-8">
            Aucune vente pour le moment
          </p>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {sales.slice().reverse().slice(0, 10).map(s => {
              const prod = products.find(
                p =>
                  String(p.id) === String(s.product_id) ||
                  String(p.id) === String(s.productId)
              )
              return (
                <div
                  key={s.id}
                  className="flex justify-between items-center p-3 bg-surface-container-low rounded-xl hover:bg-surface-container-high transition-colors"
                >
                  <div>
                    <p className="font-headline font-semibold text-on-background text-sm">
                      {prod?.name || 'Produit inconnu'}
                    </p>
                    <p className="text-xs text-on-primary-container">
                      Qté: {s.qty || s.quantity} • {s.employeeName || 'N/A'}
                    </p>
                  </div>
                  <p className="text-secondary font-bold text-sm">
                    {(s.total_sale || s.totalSale || 0).toFixed(0)} FCFA
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Totaux par produit */}
      <div className="card">
        <h3 className="text-xl font-bold font-headline mb-6">
          Totaux par produit
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(p => {
            const pSales = sales.filter(
              s => s.product_id === p.id || s.productId === p.id
            )
            const qty = pSales.reduce((a, s) => a + (s.qty || s.quantity || 0), 0)
            const amt = pSales.reduce((a, s) => a + (s.total_sale || s.totalSale || 0), 0)

            return (
              <div
                key={p.id}
                className="p-4 bg-surface-container-high rounded-xl"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-headline font-bold text-on-background">
                      {p.name}
                    </p>
                    <p className="text-xs text-on-primary-container">
                      Prix: {p.salePrice || p.sale_price || 0} FCFA
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-tertiary font-bold">{qty} unités</p>
                    <p className="text-xs text-on-primary-container">
                      {amt.toFixed(0)} FCFA
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
