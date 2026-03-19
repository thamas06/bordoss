import React, { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import ProductForm from '../components/ProductForm'
import ProductList from '../components/ProductList'
import { getProducts, getSales, getEmployees, deleteProduct } from '../utils/storage'
import { assignRole } from '../utils/api'
import { exportSalesByEmployee } from '../utils/exportExcel'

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
    try{
      const emp = users.find(u => u.id === empId);
      const empName = emp?.name || 'Employee';
      const empSales = sales.filter(s => String(s.employee_id) === String(empId));
      
      if(empSales.length === 0){
        alert('Aucune vente enregistrée pour cet employé');
        return;
      }
      
      // Export avec profit visible pour l'admin
      const rows = empSales.map(s => {
        const prod = products.find(p => String(p.id) === String(s.product_id) || String(p.id) === String(s.productId));
        return {
          'Date de Vente': s.date ? new Date(s.date).toLocaleString('fr-FR') : '',
          'Caissier': empName,
          'Produit': prod?.name || s.product_id || '',
          'Quantité': s.qty || s.quantity || 0,
          'Prix Unitaire (FCFA)': (s.unit_price || s.unitPrice || 0).toFixed(2),
          'Prix Coût (FCFA)': (prod?.cost_price || 0).toFixed(2),
          'Total Vente (FCFA)': (s.total_sale || s.totalSale || 0).toFixed(2),
          'Profit Unitaire (FCFA)': ((s.unit_price || 0) - (prod?.cost_price || 0)).toFixed(2),
          'Profit Total (FCFA)': (s.total_profit || s.totalProfit || 0).toFixed(2)
        };
      });
      
      const totalSales = rows.reduce((sum, r) => sum + parseFloat(r['Total Vente (FCFA)']), 0);
      const totalProfit = rows.reduce((sum, r) => sum + parseFloat(r['Profit Total (FCFA)']), 0);
      
      const wb = XLSX.utils.book_new();
      
      // Feuille détails
      const detailWs = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, detailWs, 'Détails');
      
      // Feuille résumé
      const summaryWs = XLSX.utils.json_to_sheet([{
        'Caissier': empName,
        'Nombre de ventes': rows.length,
        'Total des ventes (FCFA)': totalSales.toFixed(2),
        'Total profit (FCFA)': totalProfit.toFixed(2),
        'Profit moyen par vente (FCFA)': (totalProfit / rows.length).toFixed(2),
        'Marge (%)': ((totalProfit / totalSales) * 100).toFixed(2),
        'Période': `Du ${new Date().toLocaleDateString('fr-FR')} au ${new Date().toLocaleDateString('fr-FR')}`
      }]);
      XLSX.utils.book_append_sheet(wb, summaryWs, 'Résumé');
      
      XLSX.writeFile(wb, `rapport_admin_caissier_${empName}_${new Date().toISOString().split('T')[0]}.xlsx`);
    }catch(err){ 
      console.error(err); 
      alert('Erreur lors de l\'export du rapport') 
    }
  }

  function downloadAllSalesReport(){
    try{
      if(sales.length === 0){
        alert('Aucune vente n\'a été enregistrée');
        return;
      }
      exportSalesByEmployee(`rapport_admin_complet_${new Date().toISOString().split('T')[0]}.xlsx`, sales, users)
    }catch(err){ 
      console.error(err); 
      alert('Erreur lors de l\'export du rapport complet') 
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
        
        <div style={{marginBottom:20, padding:'12px', backgroundColor:'#fff4e6', borderRadius:'4px', border:'1px solid #ffd700'}}>
          <h4 style={{marginTop:0, marginBottom:'10px'}}>📊 Rapport Complet du Système</h4>
          <button className="btn" onClick={downloadAllSalesReport} style={{width:'100%', marginBottom:'10px'}}>
            📈 Télécharger Rapport Global
          </button>
          <div style={{fontSize:'0.9em', color:'#666'}}>
            <div>Total des ventes: {sales.length}</div>
            <div>Montant total: {sales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0).toFixed(2)} FCFA</div>
            <div>Profit total: {sales.reduce((a,s)=>a + (s.total_profit||s.totalProfit||0),0).toFixed(2)} FCFA</div>
          </div>
        </div>
        
        {currentUser && (currentUser.role === 'admin' || currentUser.role === 'manager') && (
          <div style={{marginTop:12, marginBottom:20, padding:'12px', backgroundColor:'#f0f8ff', borderRadius:'4px'}}>
            <h4 style={{marginTop:0}}>Gestion des utilisateurs</h4>
            {(users || []).map(u=> (
              <div key={u.id} style={{marginBottom:10, padding:'8px', backgroundColor:'#fff', border:'1px solid #ddd', borderRadius:'4px'}}>
                <div style={{marginBottom:'6px'}}>
                  <strong>{u.name}</strong> <span style={{color:'#888', fontSize:'0.85em'}}>({u.email})</span>
                </div>
                <select value={u.role} onChange={async e=>{ 
                  try{ 
                    await assignRole(u.id, e.target.value)
                    await refreshUsers()
                    setUsers(await getEmployees())
                    alert('Rôle mis à jour avec succès') 
                  }catch(err){ 
                    console.error(err)
                    alert('Erreur lors de la mise à jour') 
                  } 
                }} style={{width:'100%', padding:'6px'}}>
                  {currentUser.role === 'admin' && <>
                    <option value="admin">Admin</option>
                    <option value="manager">Manager</option>
                  </>}
                  <option value="caissier">Caissier</option>
                  <option value="employee">Employé</option>
                </select>
              </div>
            ))}
          </div>
        )}
        
        <div style={{borderTop:'2px solid #999', paddingTop:'12px'}}>
          <h4>👥 Détail par employé</h4>
          {(employees || []).map(emp => {
            const empSales = sales.filter(s => String(s.employee_id) === String(emp.id) || String(s.employeeId) === String(emp.id));
            const totalQty = empSales.reduce((a, s) => a + (s.qty || s.quantity || 0), 0);
            const totalAmount = empSales.reduce((a, s) => a + (s.total_sale || s.totalSale || 0), 0);
            const employeeProfit = empSales.reduce((profit, sale) => {
              const saleProfit = Number(sale.total_profit ?? sale.totalProfit ?? 0)
              return profit + saleProfit
            }, 0);

            return totalQty > 0 ? (
              <div key={emp.id} style={{marginBottom:12, padding:'10px', backgroundColor:'#f9f9f9', border:'1px solid #ddd', borderRadius:'4px', borderLeft:'4px solid #0066cc'}}>
                <div style={{marginBottom:'8px'}}>
                  <strong>{emp.name}</strong> <span style={{color:'#888', fontSize:'0.85em'}}>({emp.role})</span>
                </div>
                <div style={{fontSize:'0.9em', color:'#555', marginBottom:'8px'}}>
                  <div>📦 Articles vendus: <strong>{totalQty}</strong></div>
                  <div>💰 Montant total: <strong>{totalAmount.toFixed(2)} FCFA</strong></div>
                  <div>📈 Profit généré: <strong>{employeeProfit.toFixed(2)} FCFA</strong></div>
                </div>
                <button className="btn" onClick={()=>downloadEmployeeReport(emp.id)} style={{width:'100%', fontSize:'0.9em'}}>
                  📥 Exporter détails
                </button>
              </div>
            ) : null
          })}
        </div>
        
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
