import React from 'react'

export default function ProductList({ products, onSelect, role, employees, onEdit, onDelete }){
  return (
    <div>
      <h3>Produits</h3>
      {products.length===0 && <div>Aucun produit</div>}
      {products.map(p=> (
        <div key={p.id} className="product" style={{marginBottom:8}}>
          <strong>{p.name}</strong>
          {role === 'admin' && (() => {
        const purchasePrice = Number(p.purchasePrice ?? p.purchase_price ?? 0)
        const costPrice = Number(p.costPrice ?? p.cost_price ?? 0)
        const salePrice = Number(p.salePrice ?? p.sale_price ?? 0)
        const initialStock = Number(p.initial_stock ?? p.initialStock ?? 0)
        const currentStock = Number(p.stock ?? 0)

        const totalInitialSale = initialStock * salePrice
        const totalCurrentSale = currentStock * salePrice

        return (
          <>
            <div>Prix initial (Achat): {purchasePrice.toFixed(2)} FCFA</div>
            <div>Prix de revient: {costPrice.toFixed(2)} FCFA</div>
            <div>Prix final (Vente): {salePrice.toFixed(2)} FCFA</div>
            <div>Bénéfice unitaire: {(salePrice - costPrice).toFixed(2)} FCFA</div>
            <hr style={{margin: '4px 0'}} />
            <div>Stock initial: {initialStock}</div>
            <div>Stock final (actuel): {currentStock}</div>
            <hr style={{margin: '4px 0'}} />
            <div>Prix total de vente initial: {totalInitialSale.toFixed(2)} FCFA</div>
            <div>Prix total de vente actuel: {totalCurrentSale.toFixed(2)} FCFA</div>
          </>
        )
      })()}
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
