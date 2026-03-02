import React, { useState, useEffect } from 'react'
import ProductList from '../components/ProductList'
import SaleForm from '../components/SaleForm'
import { getProducts, getEmployees, getSales } from '../utils/storage'
import { exportProductSalesToExcel } from '../utils/exportExcel'

export default function Cashier(){
  const [products, setProducts] = useState([])
  const [employees, setEmployees] = useState([])
  const [selected, setSelected] = useState(null)
  const [sales, setSales] = useState([])

  useEffect(()=>{
    async function load(){
      setProducts(await getProducts())
      setEmployees(await getEmployees())
      setSales(await getSales())
    }
    load()
  },[])

  async function refresh(){ setProducts(await getProducts()) }

  async function refreshSales(){ setSales(await getSales()) }

  function exportSalesAll(){
    try{
      const rows = sales.map(s => ({ productId: s.productId || s.product_id, qty: s.qty || s.quantity || 0, totalSale: s.total_sale || s.totalSale || 0, employee: s.employeeName || s.employeeId || s.employee_id }))
      exportProductSalesToExcel(`sales_export.xlsx`, rows)
    }catch(e){ console.error(e); alert('Erreur lors de l\'export') }
  }

  return (
    <div className="grid">
      <div>
        <ProductList products={products} onSelect={p=>setSelected(p)} />
      </div>
      <aside>
        {selected ? <SaleForm product={selected} employees={employees} onSold={()=>{ setSelected(null); refresh(); refreshSales() }} /> : <div>Sélectionnez un produit pour vendre.</div>}
        <div style={{marginTop:12}}>
          <h4>Ventes récentes</h4>
          <button className="btn" onClick={exportSalesAll}>Exporter ventes</button>
          <ul>
            {sales.slice().reverse().slice(0,10).map(s=>{
              const prod = products.find(p=>String(p.id)===String(s.product_id) || String(p.id)===String(s.productId))
              return (<li key={s.id} style={{marginBottom:6}}>{prod?.name || s.productId || s.product_id} — qty: {s.qty || s.quantity} — total: {s.total_sale || s.totalSale} — employé: {s.employeeName || s.employeeId || s.employee_id}</li>)
            })}
          </ul>
        </div>
        <div style={{marginTop:20, borderTop:'1px solid #ccc', paddingTop:12}}>
          <h4>Totaux par employé</h4>
          {employees.map(emp => {
            const empSales = sales.filter(s=>String(s.employee_id)===String(emp.id) || String(s.employeeId)===String(emp.id))
            const qty = empSales.reduce((a,s)=>a + (s.qty||s.quantity||0),0)
            const amt = empSales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0)
            return (
              <div key={emp.id} style={{marginBottom:8}}>
                <strong>{emp.name}</strong> : {qty} articles vendus pour {amt.toFixed(2)}€
              </div>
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
                <strong>{p.name}</strong> : {qty} articles vendus pour {amt.toFixed(2)}€
              </div>
            )
          })}
        </div>
      </aside>
    </div>
  )
}
