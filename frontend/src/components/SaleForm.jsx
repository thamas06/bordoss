import React, { useState } from 'react'
import { saveSale } from '../utils/storage'

export default function SaleForm({ product, employees, onSold }){
  const [employeeId, setEmployeeId] = useState(product.declared_for_user_id || (Array.isArray(employees) && employees.length > 0 && employees[0].id) || '')
  const [qty, setQty] = useState(1)
  const availableStock = product.stock ?? product.stock === 0 ? product.stock : null

  const unitProfit = Number(product.sale_price || product.salePrice) - Number(product.cost_price || product.costPrice)

  async function handleSubmit(e){
    e.preventDefault()
    const q = Number(qty)
    if(availableStock !== null && q > availableStock){
      alert('Quantité supérieure au stock disponible')
      return
    }
    const sale = {
      product_id: product.id,
      employee_id: employeeId || null,
      qty: q
    }
    try{
      await saveSale(sale)
      onSold && onSold()
    }catch(err){
      console.error(err)
      alert('Erreur lors de l\'enregistrement de la vente')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="product">
      <h3>Vendre: {product.name}</h3>
      <label>Employé</label>
      <select value={employeeId} onChange={e=>setEmployeeId(e.target.value)}>
        {(employees || []).map(emp=> <option key={emp.id} value={emp.id}>{emp.name}</option>)}
      </select>
      <label>Quantité</label>
      <input type="number" value={qty} min={1} max={availableStock || ''} onChange={e=>setQty(e.target.value)} />
      {availableStock !== null && <div>Stock disponible: {availableStock}</div>}
      <div>Prix unitaire: {product.sale_price || product.salePrice}</div>
      <div>Total à payer: {(Number(product.sale_price || product.salePrice) * Number(qty)).toFixed(2)}</div>
      <div style={{marginTop:8}}>
        <button className="btn">Enregistrer vente</button>
      </div>
    </form>
  )
}
