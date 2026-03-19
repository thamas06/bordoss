import React, { useState, useEffect } from 'react'
import BatchSaleForm from '../components/BatchSaleForm'
import ProductForm from '../components/ProductForm'
import { getProducts, getEmployees, getSales } from '../utils/storage'
import { exportProductSalesToExcel } from '../utils/exportExcel'

export default function Cashier({ currentUser }){
  const [products, setProducts] = useState([])
  const [employees, setEmployees] = useState([])
  const [sales, setSales] = useState([])
  const [showProductForm, setShowProductForm] = useState(false)

  useEffect(()=>{
    async function load(){
      const [prods, emps, sls] = await Promise.all([getProducts(), getEmployees(), getSales()])
      setProducts(prods)
      setEmployees(emps)
      setSales(sls)
    }
    load()
  },[])

  async function refreshAll(){ 
    setProducts(await getProducts())
    setSales(await getSales())
    setShowProductForm(false)
  }

  function exportSalesAll(){
    try{
      const rows = sales.map(s => ({
        productId: s.productId || s.product_id,
        qty: s.qty || s.quantity || 0,
        unitPrice: s.unit_price || s.unitPrice || 0,
        totalSale: s.total_sale || s.totalSale || 0,
        totalProfit: s.total_profit || s.totalProfit || 0,
        employee: s.employeeName || s.employeeId || s.employee_id
      }))
      exportProductSalesToExcel(`sales_export.xlsx`, rows)
    }catch(e){ console.error(e); alert('Erreur lors de l\'export') }
  }

  return (
    <div className="grid">
      <div>
        {showProductForm && currentUser?.role === 'caissier' ? (
          <div>
            <h3>Créer un produit</h3>
            <ProductForm 
              currentUser={currentUser}
              onSaved={refreshAll}
              role={currentUser?.role}
            />
            <button onClick={() => setShowProductForm(false)} className="btn" style={{marginTop:12}}>Annuler</button>
          </div>
        ) : (
          <>
            {currentUser?.role === 'caissier' && (
              <button onClick={() => setShowProductForm(true)} className="btn" style={{marginBottom:12}}>+ Ajouter un produit</button>
            )}
            <BatchSaleForm products={products} employees={employees} onBatchSold={refreshAll} />
          </>
        )}
      </div>
      <aside>
        <div style={{marginTop:12}}>
          <h4>Ventes récentes</h4>
          <button className="btn" onClick={exportSalesAll}>Exporter ventes</button>
          <ul>
            {sales.slice().reverse().slice(0,10).map(s=>{
              const prod = products.find(p=>String(p.id)===String(s.product_id) || String(p.id)===String(s.productId))
              const saleDate = s.date ? new Date(s.date).toLocaleString() : null
              return (
                <li key={s.id} style={{marginBottom:6}}>
                  {saleDate && <span style={{fontSize:'0.85em', color:'#444'}}>{saleDate} — </span>}
                  {prod?.name || s.productId || s.product_id} — qty: {s.qty || s.quantity} — total: {(s.total_sale || s.totalSale || 0).toFixed(2)} — employé: {s.employeeName || s.employeeId || s.employee_id}
                </li>
              )
            })}
          </ul>
        </div>
        <div style={{marginTop:20, borderTop:'1px solid #ccc', paddingTop:12}}>
          <h4>Totaux par employé</h4>
          {(employees || []).filter(emp => String(emp.id) === String(currentUser?.id)).map(emp => {
            const empSales = sales.filter(s=>String(s.employee_id)===String(emp.id) || String(s.employeeId)===String(emp.id))
            const qty = empSales.reduce((a,s)=>a + (s.qty||s.quantity||0),0)
            const amt = empSales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0)
            return (
              <div key={emp.id} style={{marginBottom:8}}>
                <strong>{emp.name}</strong> : {qty} articles vendus pour {amt.toFixed(2)} FCFA</div>
            )
          })}
        </div>
        <div style={{marginTop:20, borderTop:'1px solid #ccc', paddingTop:12}}>
          <h4>Totaux par produit</h4>
          {products.map(p=>{
            const pSales = sales.filter(s=>String(s.product_id)===String(p.id) || String(s.productId)===String(p.id))
            const qty = pSales.reduce((a,s)=>a + (s.qty||s.quantity||0),0)
            const amt = pSales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0)
            return (
              <div key={p.id} style={{marginBottom:8}}>
                <strong>{p.name}</strong> : {qty} articles vendus pour {amt.toFixed(2)} FCFA</div>
            )
          })}
        </div>
      </aside>
    </div>
  )
}
