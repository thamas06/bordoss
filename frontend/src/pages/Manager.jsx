import React, { useState, useEffect } from 'react'
import ProductForm from '../components/ProductForm'
import ProductList from '../components/ProductList'
import { getProducts, getSales, getEmployees } from '../utils/storage'
import { assignRole } from '../utils/api'
import { exportProductSalesToExcel } from '../utils/exportExcel'

export default function Manager({ role, employees, currentUser }){
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [users, setUsers] = useState([])
  const [showForm, setShowForm] = useState(false)

  useEffect(()=>{
    async function load(){
      setProducts(await getProducts())
      setSales(await getSales())
      setUsers(await getEmployees())
    }
    load()
  },[])

  async function refresh(){ setProducts(await getProducts()); setSales(await getSales()) }
  async function refreshUsers(){ setUsers(await getEmployees()) }

  async function downloadEmployeeReport(empId){
    const token = localStorage.getItem('gd_api_token')
    if(token){
      try{
        const res = await fetch(`/api/reports/employee/${empId}`, { headers: { Authorization: 'Bearer ' + token } })
        if(res.ok){
          const rows = await res.json()
          exportProductSalesToExcel(`${empId}_report.xlsx`, rows)
          return
        }
      }catch(e){
        console.warn('API report failed, falling back to local data', e)
      }
    }

    // Fallback local
    try{
      const prodForEmp = products.filter(p=>p.declared_for_user_id===empId || p.employeeId===empId)
      const rows = []
      prodForEmp.forEach(p=>{
        const salesForP = sales.filter(s=>s.product_id===p.id || s.productId===p.id)
        salesForP.forEach(s=> rows.push({ product: p.name, qty: s.qty || s.quantity || 0, totalSale: s.total_sale || s.totalSale || 0, totalProfit: null, employee: s.employeeName || emp.name || empId }))
      })
      exportProductSalesToExcel(`${empId}_report_local.xlsx`, rows)
    }catch(err){ console.error(err); alert('Erreur lors de l\'export local') }
  }

  if (!currentUser) {
    return <div>Vous devez être connecté pour accéder à la page manager.</div>
  }

  if (currentUser.role !== 'manager' && currentUser.role !== 'admin') {
    return <div>Vous n'avez pas accès à cette page.</div>
  }

  return (
    <div className="grid">
      <div>
        {!showForm && (
          <div style={{marginBottom: 20}}>
            <button className="btn" onClick={() => setShowForm(true)}>Ajouter un produit</button>
          </div>
        )}
        {showForm && (
          <div>
            <div style={{marginBottom: 10}}>
              <button className="btn" onClick={() => setShowForm(false)}>Annuler</button>
            </div>
            <ProductForm employees={employees} onSaved={() => { setShowForm(false); refresh(); }} role={role} />
          </div>
        )}
        <ProductList products={products} onSelect={()=>{}} role={role} employees={employees} />
      </div>
      <aside>
        <h3>Récapitulatif par employé</h3>
        {currentUser && currentUser.role === 'manager' && (
          <div style={{marginTop:12}}>
            <h4>Utilisateurs (assigner rôles)</h4>
            {(users || []).map(u=> (
              <div key={u.id} style={{marginBottom:8}}>
                <span style={{marginRight:8}}><strong>{u.name}</strong> ({u.email})</span>
                <select value={u.role} onChange={async e=>{ try{ await assignRole(u.id, e.target.value); await refreshUsers(); setUsers(await getEmployees()); alert('Role mis à jour') }catch(err){ console.error(err); alert('Erreur') } }}>
                  <option value="caissier">caissier</option>
                  <option value="employee">employee</option>
                </select>
              </div>
            ))}
          </div>
        )}
        {(employees || []).filter(emp => emp.role === 'employee' || emp.role === 'caissier').map(emp=>{
          const prods = products.filter(p=>p.declared_for_user_id===emp.id || p.employeeId===emp.id)
          const totalProfit = prods.reduce((acc,p)=>{
            const salesForP = sales.filter(s=>s.product_id===p.id || s.productId===p.id)
            return acc + salesForP.reduce((a,s)=>a + (s.total_profit||s.totalProfit||0),0)
          },0)
          return (
            <div key={emp.id} style={{marginBottom:12}}>
              <strong>{emp.name}</strong>
              <div>Produits déclarés: {prods.length}</div>
              <div>Gains (non visible au manager): ****</div>
              <div style={{marginTop:6}}>
                <button className="btn" onClick={()=>downloadEmployeeReport(emp.id)}>Télécharger Excel</button>
              </div>
            </div>
          )
        })}
      </aside>
    </div>
  )
}
