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
      // Export uniquement les ventes du caissier courant, sans le profit
      const mySales = sales.filter(s => String(s.employee_id) === String(currentUser?.id));
      const rows = mySales.map(s => ({
        'Date': s.date ? new Date(s.date).toLocaleDateString('fr-FR') : '',
        'Produit': s.productId || s.product_id || '',
        'Quantité': s.qty || s.quantity || 0,
        'Prix Unitaire': (s.unit_price || s.unitPrice || 0).toFixed(2),
        'Total Vente': (s.total_sale || s.totalSale || 0).toFixed(2),
        'Vendeur': s.employeeName || 'Non assigné'
        // NOTE: Le profit n'est PAS inclus pour les caissiers
      }))
      
      if(rows.length === 0){
        alert('Vous n\'avez aucune vente enregistrée');
        return;
      }
      
      exportProductSalesToExcel(`mes_ventes_${currentUser?.name}_${new Date().toISOString().split('T')[0]}.xlsx`, rows)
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
          <h4>📋 Mes Ventes Récentes</h4>
          <div style={{marginBottom:12, display:'flex', gap:'8px', flexWrap:'wrap'}}>
            <button className="btn" onClick={exportSalesAll} style={{flex:'1', minWidth:'150px'}}>📥 Exporter mes ventes</button>
          </div>
          <ul style={{maxHeight:'300px', overflowY:'auto'}}>
            {sales.slice().reverse().slice(0,15).map(s=>{
              const prod = products.find(p=>String(p.id)===String(s.product_id) || String(p.id)===String(s.productId))
              const saleDate = s.date ? new Date(s.date).toLocaleString('fr-FR') : null
              const isMyeSale = String(s.employee_id) === String(currentUser?.id);
              return (
                <li key={s.id} style={{marginBottom:6, paddingBottom:6, borderBottom:'1px solid #eee', fontSize:'0.9em'}}>
                  {saleDate && <span style={{fontSize:'0.85em', color:'#666'}}>{saleDate} — </span>}
                  <strong>{prod?.name || s.productId || s.product_id}</strong> × {s.qty || s.quantity} 
                  <br/>
                  <span style={{color:'#666', fontSize:'0.85em'}}>Total: {(s.total_sale || s.totalSale || 0).toFixed(2)} FCFA{isMyeSale ? ' ✓' : ''}</span>
                </li>
              )
            })}
          </ul>
        </div>
        
        <div style={{marginTop:20, borderTop:'1px solid #ccc', paddingTop:12}}>
          <h4>📊 Mon Résumé</h4>
          {currentUser && (
            <div style={{fontSize:'0.9em'}}>
              {(() => {
                const myeSales = sales.filter(s=>String(s.employee_id)===String(currentUser?.id));
                const qty = myeSales.reduce((a,s)=>a + (s.qty||s.quantity||0),0);
                const amt = myeSales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0);
                return (
                  <div style={{padding:'8px', backgroundColor:'#f5f5f5', borderRadius:'4px'}}>
                    <strong>{currentUser.name}</strong>
                    <br/>
                    <span style={{color:'#555', fontSize:'0.85em'}}>
                      {qty} articles | {amt.toFixed(2)} FCFA
                    </span>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
        
        <div style={{marginTop:20, borderTop:'1px solid #ccc', paddingTop:12}}>
          <h4>📦 Produits disponibles</h4>
          <div style={{fontSize:'0.9em'}}>
            {products.slice(0, 8).map(p=>{
              const pSales = sales.filter(s=>String(s.product_id)===String(p.id) || String(s.productId)===String(p.id))
              const qty = pSales.reduce((a,s)=>a + (s.qty||s.quantity||0),0)
              const amt = pSales.reduce((a,s)=>a + (s.total_sale||s.totalSale||0),0)
              return qty > 0 ? (
                <div key={p.id} style={{marginBottom:6, paddingBottom:6, borderBottom:'1px solid #eee'}}>
                  <strong>{p.name}</strong> : {qty}x {amt.toFixed(2)} FCFA
                </div>
              ) : null
            })}
          </div>
        </div>
      </aside>
    </div>
  )
}
