import React, { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import BatchSaleForm from '../components/BatchSaleForm'
import ProductForm from '../components/ProductForm'
import { getProducts, getEmployees, getSales } from '../utils/storage'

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
    // Auto-refresh toutes les 2 secondes pour voir en temps réel
    const interval = setInterval(async () => {
      setSales(await getSales())
    }, 2000)
    return () => clearInterval(interval)
  },[])

  async function refreshAll(){ 
    setProducts(await getProducts())
    setSales(await getSales())
    setShowProductForm(false)
  }

  function exportSalesAll(){
    try{
      // Export de TOUTES les ventes SANS le profit
      const rows = sales.map(s => ({
        'Date de Vente': s.date ? new Date(s.date).toLocaleString('fr-FR') : '',
        'Caissier': s.employeeName || 'Non assigné',
        'Produit': s.productId || s.product_id || '',
        'Quantité': s.qty || s.quantity || 0,
        'Prix Unitaire (FCFA)': (s.unit_price || s.unitPrice || 0).toFixed(2),
        'Total Vente (FCFA)': (s.total_sale || s.totalSale || 0).toFixed(2)
        // NOTE: Le profit n'est PAS inclus pour les caissiers
      }))
      
      if(rows.length === 0){
        alert('Aucune vente enregistrée pour le moment');
        return;
      }
      
      // Totaux globaux
      const totalMontant = rows.reduce((sum, r) => sum + parseFloat(r['Total Vente (FCFA)']), 0);
      const totalQty = rows.reduce((sum, r) => sum + r['Quantité'], 0);
      
      // Créer le workbook
      const wb = XLSX.utils.book_new();
      
      // Feuille détails
      const detailWs = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, detailWs, 'Détails');
      
      // Feuille résumé globallement par employé
      const summaryByEmployee = {};
      rows.forEach(r => {
        if (!summaryByEmployee[r['Caissier']]) {
          summaryByEmployee[r['Caissier']] = { qty: 0, total: 0, count: 0 };
        }
        summaryByEmployee[r['Caissier']].qty += r['Quantité'];
        summaryByEmployee[r['Caissier']].total += parseFloat(r['Total Vente (FCFA)']);
        summaryByEmployee[r['Caissier']].count += 1;
      });
      
      const summaryRows = Object.entries(summaryByEmployee).map(([empName, data]) => ({
        'Caissier': empName,
        'Nombre de ventes': data.count,
        'Total articles': data.qty,
        'Total montant (FCFA)': data.total.toFixed(2)
      }));
      
      const summaryWs = XLSX.utils.json_to_sheet(summaryRows);
      XLSX.utils.book_append_sheet(wb, summaryWs, 'Résumé par Caissier');
      
      // Feuille totaux globaux
      const globalWs = XLSX.utils.json_to_sheet([{
        'Nombre total de ventes': rows.length,
        'Total articles vendus': totalQty,
        'Total montant (FCFA)': totalMontant.toFixed(2),
        'Date d\'export': new Date().toLocaleDateString('fr-FR')
      }]);
      XLSX.utils.book_append_sheet(wb, globalWs, 'Totaux Globaux');
      
      XLSX.writeFile(wb, `ventes_caisse_${new Date().toISOString().split('T')[0]}.xlsx`);
    }catch(e){ console.error(e); alert('Erreur lors de l\'export') }
  }

  function exportRealtimeSales(){
    try{
      // Export des 30 dernières ventes seulement
      const recentSales = sales.slice().reverse().slice(0,30);
      const rows = recentSales.map(s => ({
        'Date de Vente': s.date ? new Date(s.date).toLocaleString('fr-FR') : '',
        'Caissier': s.employeeName || 'Non assigné',
        'Produit': s.productId || s.product_id || '',
        'Quantité': s.qty || s.quantity || 0,
        'Prix Unitaire (FCFA)': (s.unit_price || s.unitPrice || 0).toFixed(2),
        'Total Vente (FCFA)': (s.total_sale || s.totalSale || 0).toFixed(2)
      }))
      
      if(rows.length === 0){
        alert('Aucune vente enregistrée pour le moment');
        return;
      }
      
      // Créer le workbook
      const wb = XLSX.utils.book_new();
      
      // Feuille des 30 dernières ventes
      const detailWs = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, detailWs, '30 Dernières Ventes');
      
      // Feuille résumé
      const totalMontant = rows.reduce((sum, r) => sum + parseFloat(r['Total Vente (FCFA)']), 0);
      const totalQty = rows.reduce((sum, r) => sum + r['Quantité'], 0);
      
      const summaryWs = XLSX.utils.json_to_sheet([{
        'Nombre de ventes': rows.length,
        'Total articles vendus': totalQty,
        'Total montant (FCFA)': totalMontant.toFixed(2),
        'Date d\'export': new Date().toLocaleDateString('fr-FR'),
        'Période': '30 dernières ventes'
      }]);
      XLSX.utils.book_append_sheet(wb, summaryWs, 'Résumé');
      
      XLSX.writeFile(wb, `ventes_temps_reel_${new Date().toISOString().split('T')[0]}.xlsx`);
    }catch(e){ console.error(e); alert('Erreur lors de l\'export') }
  }

  // Calculs pour l'affichage - toutes les ventes (pas juste les miennes)
  const totalQtyGlobal = sales.reduce((a, s) => a + (s.qty || s.quantity || 0), 0);
  const totalAmountGlobal = sales.reduce((a, s) => a + (s.total_sale || s.totalSale || 0), 0);
  // Ventes personnelles (pour référence)
  const mySales = sales.filter(s => String(s.employee_id) === String(currentUser?.id));
  const totalQty = mySales.reduce((a, s) => a + (s.qty || s.quantity || 0), 0);
  const totalAmount = mySales.reduce((a, s) => a + (s.total_sale || s.totalSale || 0), 0);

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
        <h3>🏪 Surveillance Globale des Caissiers</h3>
        
        {/* Section Export Global */}
        <div style={{marginBottom:20, padding:'12px', backgroundColor:'#e3f2fd', borderRadius:'4px', border:'1px solid #2196f3'}}>
          <button className="btn" onClick={exportSalesAll} style={{width:'100%', marginBottom:'10px', fontWeight: 'bold', backgroundColor: '#2196f3'}}>
            📥 Exporter TOUTES les ventes Excel
          </button>
        </div>

        {/* Section Résumé Global */}
        <div style={{marginBottom:20, padding:'12px', backgroundColor:'#fff4e6', borderRadius:'4px', border:'1px solid #ffd700'}}>
          <h4 style={{marginTop:0, marginBottom:'10px'}}>📊 Total Global</h4>
          <div style={{fontSize:'0.95em', color:'#333'}}>
            <div style={{marginBottom:'8px'}}>📦 Total articles vendus: <strong style={{color:'#0066cc', fontSize:'1.1em'}}>{totalQtyGlobal}</strong></div>
            <div style={{marginBottom:'8px'}}>💰 Total montant: <strong style={{color:'#28a745', fontSize:'1.1em'}}>{totalAmountGlobal.toFixed(2)} FCFA</strong></div>
            <div style={{fontSize:'0.85em', color:'#666'}}>(Tous les caissiers réunis)</div>
          </div>
        </div>

        {/* Section Totaux par Caissier */}
        <div style={{marginTop:20, paddingTop:20, borderTop:'2px solid #333'}}>
          <h4>👥 Totaux par Caissier</h4>
          {(() => {
            const grouped = {};
            sales.forEach(s => {
              const empName = s.employeeName || 'Non assigné';
              if (!grouped[empName]) grouped[empName] = { qty: 0, total: 0, count: 0 };
              grouped[empName].qty += (s.qty || s.quantity || 0);
              grouped[empName].total += (s.total_sale || s.totalSale || 0);
              grouped[empName].count += 1;
            });
            
            const sortedEmps = Object.entries(grouped).sort((a,b) => b[1].total - a[1].total);
            
            return sortedEmps.length === 0 ? (
              <div style={{padding: '12px', backgroundColor: '#f0f0f0', borderRadius: '4px'}}>Aucune vente pour le moment</div>
            ) : (
              <ul style={{listStyle:'none', padding:0}}>
                {sortedEmps.map(([name, data]) => (
                  <li key={name} style={{marginBottom:10, padding:'10px', backgroundColor:'#f5f5f5', border:'1px solid #ddd', borderRadius:4}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                      <div>
                        <strong style={{fontSize: '0.95em', color: '#0066cc'}}>{name}</strong>
                        <div style={{fontSize:'0.85em', color:'#666', marginTop: '4px'}}>
                          🛒 {data.count} ventes | 📦 {data.qty} articles
                        </div>
                      </div>
                      <div style={{textAlign: 'right', fontWeight: 'bold', color: '#28a745'}}>
                        {data.total.toFixed(2)} FCFA
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            );
          })()}
        </div>

        <div style={{marginTop:20, paddingTop:20, borderTop:'2px solid #333'}}>
          <h4>📊 Ventes en Temps Réel (TOUTES)</h4>
          <button className="btn" onClick={() => exportRealtimeSales()} style={{width:'100%', marginBottom:'10px', fontWeight: 'bold', backgroundColor: '#17a2b8'}}>
            📥 Exporter les 30 dernières ventes Excel
          </button>
          {sales.length === 0 && <div style={{padding: '12px', backgroundColor: '#f0f0f0', borderRadius: '4px'}}>Aucune vente pour le moment</div>}
          <ul style={{listStyle:'none', padding:0}}>
            {sales.slice().reverse().slice(0,30).map(s=>{
              const prod = products.find(p=>String(p.id)===String(s.product_id) || String(p.id)===String(s.productId))
              const saleDate = s.date ? new Date(s.date).toLocaleString('fr-FR') : null
              return (
                <li key={s.id} style={{marginBottom:10, padding:'10px', backgroundColor:'#f5f5f5', border:'1px solid #ddd', borderRadius:4}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                    <div>
                      <strong style={{fontSize: '1em', color: '#0066cc'}}>{prod?.name || s.product_id}</strong>
                      <div style={{fontSize:'0.9em', color:'#666', marginTop: '4px'}}>
                        Par: <strong>{s.employeeName || 'Non assigné'}</strong>
                      </div>
                      <div style={{fontSize:'0.9em', color:'#666', marginTop: '2px'}}>
                        {saleDate && <span>🕒 {saleDate} — </span>}
                        Quantité: <strong>{s.qty || s.quantity}</strong>
                      </div>
                    </div>
                    <div style={{textAlign: 'right', fontWeight: 'bold', color: '#28a745'}}>
                      {(s.total_sale || s.totalSale || 0).toFixed(2)} FCFA
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </aside>
    </div>
  )
}
