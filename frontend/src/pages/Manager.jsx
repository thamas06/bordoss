import React, { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import ProductForm from '../components/ProductForm'
import ProductList from '../components/ProductList'
import { getProducts, getSales, getEmployees } from '../utils/storage'
import { assignRole } from '../utils/api'
import { exportSalesByEmployee } from '../utils/exportExcel'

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

  function downloadEmployeeReport(empId){
    try{
      const emp = users.find(u => u.id === empId);
      const empName = emp?.name || 'Employee';
      const empSales = sales.filter(s => String(s.employee_id) === String(empId));
      
      if(empSales.length === 0){
        alert('Aucune vente enregistrée pour cet employé');
        return;
      }
      
      // Export avec profit visible pour le manager
      const rows = empSales.map(s => {
        const prod = products.find(p => String(p.id) === String(s.product_id) || String(p.id) === String(s.productId));
        return {
          'Date de Vente': s.date ? new Date(s.date).toLocaleString('fr-FR') : '',
          'Caissier': empName,
          'Produit': prod?.name || s.product_id || '',
          'Quantité': s.qty || s.quantity || 0,
          'Prix Unitaire (FCFA)': (s.unit_price || s.unitPrice || 0).toFixed(2),
          'Total Vente (FCFA)': (s.total_sale || s.totalSale || 0).toFixed(2),
          'Profit Vente (FCFA)': (s.total_profit || s.totalProfit || 0).toFixed(2)
        };
      });
      
      const totalSales = rows.reduce((sum, r) => sum + parseFloat(r['Total Vente (FCFA)']), 0);
      const totalProfit = rows.reduce((sum, r) => sum + parseFloat(r['Profit Vente (FCFA)']), 0);
      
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
        'Période': `Du ${new Date().toLocaleDateString('fr-FR')} au ${new Date().toLocaleDateString('fr-FR')}`
      }]);
      XLSX.utils.book_append_sheet(wb, summaryWs, 'Résumé');
      
      XLSX.writeFile(wb, `rapport_caissier_${empName}_${new Date().toISOString().split('T')[0]}.xlsx`);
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
      exportSalesByEmployee(`rapport_complet_ventes_${new Date().toISOString().split('T')[0]}.xlsx`, sales, users)
    }catch(err){ 
      console.error(err); 
      alert('Erreur lors de l\'export du rapport complet') 
    }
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
        
        <div style={{marginBottom:20, padding:'12px', backgroundColor:'#f0f8ff', borderRadius:'4px'}}>
          <h4 style={{marginTop:0}}>📊 Rapports Globaux</h4>
          <button className="btn" onClick={downloadAllSalesReport} style={{width:'100%', marginBottom:'8px'}}>
            📈 Rapport Complet (par employé)
          </button>
          <div style={{fontSize:'0.9em', color:'#666'}}>
            Total ventes: {sales.length} | 
            Total montant: {sales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0).toFixed(2)} FCFA
          </div>
        </div>
        
        {currentUser && currentUser.role === 'manager' && (
          <div style={{marginBottom:20, marginTop:12}}>
            <h4>Gérer les utilisateurs</h4>
            {(users || []).map(u=> (
              <div key={u.id} style={{marginBottom:10, padding:'8px', backgroundColor:'#f5f5f5', borderRadius:'4px'}}>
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
                    alert('Erreur lors de la mise à jour du rôle') 
                  } 
                }} style={{width:'100%', padding:'6px'}}>
                  <option value="caissier">Caissier</option>
                  <option value="employee">Employé</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            ))}
          </div>
        )}
        
        <div style={{borderTop:'2px solid #ccc', paddingTop:'12px'}}>
          <h4>Employés et leurs ventes</h4>
          {(users || []).filter(emp => emp.role === 'employee' || emp.role === 'caissier').map(emp=>{
            const empSales = sales.filter(s => String(s.employee_id) === String(emp.id));
            const totalSales = empSales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0);
            const totalProfit = empSales.reduce((a,s)=>a + (s.total_profit||s.totalProfit||0),0);
            const totalQty = empSales.reduce((a,s)=>a + (s.qty||s.quantity||0),0);
            
            return (
              <div key={emp.id} style={{marginBottom:12, padding:'10px', backgroundColor:'#fafafa', borderLeft:'4px solid #0066cc', borderRadius:'4px'}}>
                <div style={{marginBottom:'6px'}}>
                  <strong>{emp.name}</strong> <span style={{color:'#888', fontSize:'0.85em'}}>({emp.role})</span>
                </div>
                <div style={{fontSize:'0.9em', color:'#555', marginBottom:'8px'}}>
                  <div>📦 Articles vendus: <strong>{totalQty}</strong></div>
                  <div>💰 Total ventes: <strong>{totalSales.toFixed(2)} FCFA</strong></div>
                  <div>📈 Profit: <strong>{totalProfit.toFixed(2)} FCFA</strong></div>
                </div>
                <button 
                  className="btn" 
                  onClick={()=>downloadEmployeeReport(emp.id)}
                  style={{width:'100%', fontSize:'0.9em'}}
                >
                  📥 Exporter rapport
                </button>
              </div>
            )
          })}
        </div>
      </aside>
    </div>
  )
}
