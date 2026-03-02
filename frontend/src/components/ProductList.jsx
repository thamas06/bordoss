import React from 'react'

export default function ProductList({ products, onSelect, role, employees }){
  return (
    <div>
      <h3>Produits</h3>
      {products.length===0 && <div>Aucun produit</div>}
      {products.map(p=> (
        <div key={p.id} className="product" style={{marginBottom:8}}>
          <strong>{p.name}</strong>
          <div>PV: {p.salePrice}</div>
          {role === 'admin' && (
            <>
              <div>PR: {p.costPrice} | Achat: {p.purchasePrice}</div>
              <div>Bénéfice unitaire: {Number(p.salePrice)-Number(p.costPrice)}</div>
            </>
          )}
          <div>Stock: {p.stock ?? p.stock === 0 ? p.stock : '—'}</div>
          {p.employeeId && <div>Déclaré pour: {(employees && employees.find(e=>String(e.id)===String(p.employeeId))||{name:p.employeeId}).name}</div>}
          <div style={{marginTop:6}}>
            <button className="btn" onClick={()=>onSelect && onSelect(p)}>Vendre</button>
          </div>
        </div>
      ))}
    </div>
  )
}
