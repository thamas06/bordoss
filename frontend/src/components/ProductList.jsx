import React from 'react'

export default function ProductList({ products, onSelect, role, employees, onEdit, onDelete }){
  return (
    <div>
      <h3>Produits</h3>
      {products.length===0 && <div>Aucun produit</div>}
      {products.map(p=> (
        <div key={p.id} className="product" style={{marginBottom:8}}>
          <strong>{p.name}</strong>
          {role === 'admin' && (
            <>
              <div>Prix initial (Achat): {p.purchasePrice || p.purchase_price || 0} FCFA</div>
              <div>Prix de revient: {p.costPrice || p.cost_price || 0} FCFA</div>
              <div>Prix final (Vente): {p.salePrice || p.sale_price || 0} FCFA</div>
              <div>Bénéfice unitaire: {Number(p.salePrice || p.sale_price || 0) - Number(p.costPrice || p.cost_price || 0)} FCFA</div>
              <hr style={{margin: '4px 0'}} />
              <div>Stock initial: {p.initial_stock ?? '—'}</div>
              <div>Stock final (actuel): {p.stock ?? '—'}</div>
              <hr style={{margin: '4px 0'}} />
              <div>Prix total de vente initial: {(p.total_initial_sale_price || 0).toFixed(2)} FCFA</div>
              <div>Prix total de vente actuel: {(p.total_current_sale_price ?? p.total_initial_sale_price ?? 0).toFixed(2)} FCFA</div>
            </>
          )}
          {role !== 'admin' && <div>Prix de vente: {p.salePrice || p.sale_price || 0} FCFA</div>}
          {role !== 'admin' && <div>Stock: {p.stock ?? '—'}</div>}
          {p.employeeId && <div>Déclaré pour: {(employees && employees.find(e=>String(e.id)===String(p.employeeId))||{name:p.employeeId}).name}</div>}
          <div style={{marginTop:6}}>
            {role !== 'admin' && <button className="btn" onClick={()=>onSelect && onSelect(p)}>Vendre</button>}
            {role === 'admin' && (
              <>
                <button className="btn" onClick={() => onEdit && onEdit(p)}>Modifier</button>
                <button className="btn btn-danger" style={{marginLeft: '8px'}} onClick={() => onDelete && onDelete(p.id)}>Supprimer</button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
