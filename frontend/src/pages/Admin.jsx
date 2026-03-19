import React, { useState, useEffect } from 'react'
import ProductForm from '../components/ProductForm'
import ProductList from '../components/ProductList'
import { getProducts, getSales, getEmployees, deleteProduct } from '../utils/storage'
import { assignRole } from '../utils/api'
import { exportProductSalesToExcel } from '../utils/exportExcel'

export default function Admin({ role, employees, currentUser }){
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [users, setUsers] = useState([])
  const [editingProduct, setEditingProduct] = useState(null)

  if (!currentUser) {
    return <div>Vous devez être connecté pour accéder à l'espace admin.</div>
  }

  if (currentUser.role !== 'admin') {
    return <div>Accès réservé aux administrateurs. Connectez-vous avec un compte administrateur.</div>
  }
  const [showForm, setShowForm] = useState(false)

  useEffect(()=>{
    async function load(){
      setProducts(await getProducts())
      setSales(await getSales())
      setUsers(await getEmployees())
    }
    load()
    // Rafraîchir les ventes toutes les 2 secondes pour voir en temps réel
    const interval = setInterval(async () => {
      setSales(await getSales())
    }, 2000)
    return () => clearInterval(interval)
  },[])

  async function refresh(){ setProducts(await getProducts()); setSales(await getSales()) }
  async function refreshUsers(){ setUsers(await getEmployees()) }

  async function handleDelete(productId) {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      try {
        await deleteProduct(productId);
        await refresh();
        alert('Produit supprimé avec succès !');
      } catch (err) {
        console.error(err);
        alert('Erreur lors de la suppression du produit.');
      }
    }
  }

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

    // Fallback: build rows from local products/sales
    try{
      const prodForEmp = products.filter(p=>p.declared_for_user_id===empId || p.employeeId===empId)
      const rows = []
      prodForEmp.forEach(p=>{
        const salesForP = sales.filter(s=>s.product_id===p.id || s.productId===p.id)
        salesForP.forEach(s=> rows.push({
          product: p.name,
          qty: s.qty || s.quantity || 0,
          unitPrice: p.sale_price || p.salePrice || 0,
          costPrice: p.cost_price || p.costPrice || 0,
          totalSale: s.total_sale || s.totalSale || 0,
          totalProfit: (role==='admin' ? (s.total_profit || s.totalProfit || 0) : null),
          employee: s.employeeName || emp.name || empId
        }))
      })
      exportProductSalesToExcel(`${empId}_report_local.xlsx`, rows)
    }catch(err){
      console.error(err)
      alert('Erreur lors de l\'export local')
    }
  }

  return (
    <div className="grid">
      <div>
        {!editingProduct && !showForm && (
          <div style={{marginBottom: 20}}>
            <button className="btn" onClick={() => setShowForm(true)}>Ajouter un produit</button>
          </div>
        )}
        {(editingProduct || showForm) && (
          <div>
            <div style={{marginBottom: 10}}>
              <button className="btn" onClick={() => { setShowForm(false); setEditingProduct(null); }}>Annuler</button>
            </div>
            {editingProduct ? (
              <ProductForm
                productToEdit={editingProduct}
                employees={employees}
                onSaved={() => { setEditingProduct(null); setShowForm(false); refresh(); }}
                role={role}
              />
            ) : <ProductForm employees={employees} onSaved={() => { setShowForm(false); refresh(); }} role={role} />}
          </div>
        )}
        <ProductList products={products} onEdit={(product) => { setEditingProduct(product); setShowForm(true); }} onDelete={handleDelete} role={role} employees={employees} />
      </div>
      <aside>
        <h3>Récapitulatif par employé</h3>
        {currentUser && (currentUser.role === 'admin' || currentUser.role === 'manager') && (
          <div style={{marginTop:12}}>
            <h4>Utilisateurs</h4>
            {(users || []).map(u=> (
              <div key={u.id} style={{marginBottom:8}}>
                <span style={{marginRight:8}}><strong>{u.name}</strong> ({u.email})</span>
                <select value={u.role} onChange={async e=>{ try{ await assignRole(u.id, e.target.value); await refreshUsers(); setUsers(await getEmployees()); alert('Role mis à jour') }catch(err){ console.error(err); alert('Erreur') } }}>
                  {currentUser.role === 'admin' && <><option value="admin">admin</option><option value="manager">manager</option></>}
                  <option value="caissier">caissier</option>
                  <option value="employee">employee</option>
                </select>
              </div>
            ))}
          </div>
        )}
        {(employees || []).map(emp => {
          const empSales = sales.filter(s => String(s.employee_id) === String(emp.id) || String(s.employeeId) === String(emp.id));
          const totalQty = empSales.reduce((a, s) => a + (s.qty || s.quantity || 0), 0);
          const totalAmount = empSales.reduce((a, s) => a + (s.total_sale || s.totalSale || 0), 0);

          const employeeProfit = empSales.reduce((profit, sale) => {
            // Prefer profit stored on the sale itself (more accurate if prices change later)
            const saleProfit = Number(sale.total_profit ?? sale.totalProfit ?? 0)
            return profit + saleProfit
          }, 0);

          return (
            <div key={emp.id} style={{marginBottom:12}}>
              <strong>{emp.name}</strong>
              <div>Articles vendus: {totalQty}</div>
              <div>Montant à remettre: {totalAmount.toFixed(2)} FCFA</div>
              <div>Bénéfice généré (Admin): {role === 'admin' ? employeeProfit.toFixed(2) + ' FCFA' : '***'}</div>
              <div style={{marginTop:6}}>
                <button className="btn" onClick={()=>downloadEmployeeReport(emp.id)}>Télécharger Excel</button>
              </div>
            </div>
          )
        })}
        
        <div style={{marginTop:20, paddingTop:20, borderTop:'1px solid #ccc'}}>
          <h4>📊 Ventes en temps réel</h4>
          {sales.length === 0 && <div>Aucune vente pour le moment</div>}
          <ul style={{listStyle:'none', padding:0}}>
            {sales.slice().reverse().slice(0,15).map(s=>{
              const prod = products.find(p=>String(p.id)===String(s.product_id) || String(p.id)===String(s.productId))
              const saleDate = s.date ? new Date(s.date).toLocaleString() : null
              return (
                <li key={s.id} style={{marginBottom:10, padding:8, backgroundColor:'#f5f5f5', borderRadius:4}}>
                  <strong>{prod?.name || s.productId || s.product_id}</strong>
                  <div style={{fontSize:'0.9em', color:'#666'}}>
                    {saleDate && <span>{saleDate} — </span>}
                    Quantité: {s.qty || s.quantity} | Total: {(s.total_sale || s.totalSale || 0).toFixed(2)} | Vendeur: {s.employeeName || 'N/A'}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
        
        <div style={{marginTop:20, borderTop:'1px solid #ccc', paddingTop:20}}>
          <h4>📦 Totaux par produit</h4>
          {products.map(p=>{
            const pSales = sales.filter(s=>String(s.product_id)===String(p.id) || String(s.productId)===String(p.id))
            const qty = pSales.reduce((a,s)=>a + (s.qty||s.quantity||0),0)
            const amt = pSales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0)
            return (
              <div key={p.id} style={{marginBottom:8}}>
                <strong>{p.name}</strong> : {qty} articles vendus pour {amt.toFixed(2)}fcfa
              </div>
            )
          })}
        </div>
      </aside>
    </div>
  )
}
