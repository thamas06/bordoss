import React, { useState } from 'react'
import { saveSale } from '../utils/storage'

export default function SaleForm({ product, employees, onSold }){
  const [employeeId, setEmployeeId] = useState(product.declared_for_user_id || (Array.isArray(employees) && employees.length > 0 && employees[0].id) || '')
  const [qty, setQty] = useState(1)
  const availableStock = product.stock ?? product.stock === 0 ? product.stock : null
  const selectedEmployee = employees?.find(emp => String(emp.id) === String(employeeId))

  const unitProfit = Number(product.sale_price || product.salePrice) - Number(product.cost_price || product.costPrice)
  const totalPrice = Number(product.sale_price || product.salePrice) * Number(qty)

  async function handleSubmit(e){
    e.preventDefault()
    const q = Number(qty)
    if(availableStock !== null && q > availableStock){
      alert('Quantité supérieure au stock disponible')
      return
    }
    
    const confirmMsg = `Enregistrer ${q} × ${product.name} pour ${selectedEmployee?.name || 'l\'employé'} (${totalPrice.toFixed(2)} FCFA) ?`;
    if (!window.confirm(confirmMsg)) {
      return;
    }
    
    const sale = {
      product_id: product.id,
      employee_id: employeeId || null,
      qty: q
    }
    try{
      await saveSale(sale)
      alert(`✅ Vente enregistrée pour ${selectedEmployee?.name || 'l\'employé'} !`)
      onSold && onSold()
    }catch(err){
      console.error(err)
      alert('Erreur lors de l\'enregistrement de la vente')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="product">
      <h3>📝 Vendre: {product.name}</h3>
      
      <div style={{padding: '12px', backgroundColor: '#e8f4f8', borderRadius: '4px', marginBottom: '16px'}}>
        <label style={{fontWeight: 'bold', display: 'block', marginBottom: '8px'}}>👤 Caissier responsable</label>
        <select value={employeeId} onChange={e=>setEmployeeId(e.target.value)} style={{width: '100%', padding: '8px'}}>
          {(employees || []).map(emp=> <option key={emp.id} value={emp.id}>{emp.name} ({emp.role})</option>)}
        </select>
        {selectedEmployee && (
          <div style={{marginTop: '8px', fontSize: '0.9em', color: '#0066cc', fontWeight: 'bold'}}>
            ✓ Caissier: <strong>{selectedEmployee.name}</strong>
          </div>
        )}
      </div>

      <label>Quantité</label>
      <input type="number" value={qty} min={1} max={availableStock || ''} onChange={e=>setQty(e.target.value)} style={{width: '100%', padding: '8px'}} />
      {availableStock !== null && <div style={{marginTop: '8px', color: '#666'}}>📦 Stock disponible: <strong>{availableStock}</strong></div>}
      
      <div style={{marginTop: '16px', padding: '12px', backgroundColor: '#f0f8f0', borderRadius: '4px'}}>
        <div>💵 Prix unitaire: <strong>{(product.sale_price || product.salePrice).toFixed(2)} FCFA</strong></div>
        <div>🧮 Total ({qty} × {(product.sale_price || product.salePrice).toFixed(2)}): <strong style={{color: '#28a745', fontSize: '1.1em'}}>{totalPrice.toFixed(2)} FCFA</strong></div>
        <div style={{marginTop: '8px', fontSize: '0.9em', color: '#666'}}>
          Caissier: <strong>{selectedEmployee?.name || 'Non assigné'}</strong>
        </div>
      </div>

      <div style={{marginTop: '16px'}}>
        <button className="btn" style={{width: '100%', padding: '12px', fontSize: '1em'}}>
          ✅ Enregistrer la vente
        </button>
      </div>
    </form>
  )
}
