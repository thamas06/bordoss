import React, { useState, useEffect } from 'react'
import { saveProduct, getProducts, saveSale, updateProduct } from '../utils/storage'

export default function ProductForm({ employees, onSaved, role, productToEdit }){
  const [name, setName] = useState('')
  const [purchasePrice, setPurchasePrice] = useState(0)
  const [costPrice, setCostPrice] = useState(0)
  const [salePrice, setSalePrice] = useState(0)
  const [stock, setStock] = useState(0)
  const [totalInitialSalePrice, setTotalInitialSalePrice] = useState(0)
  const [employeeId, setEmployeeId] = useState('')
  const [existingProducts, setExistingProducts] = useState([])
  const [selectedProductId, setSelectedProductId] = useState('')
  const [selectedQty, setSelectedQty] = useState(1)

  const profit = Number(salePrice) - Number(costPrice)

  useEffect(()=>{
    if (productToEdit) {
      setName(productToEdit.name || '');
      setPurchasePrice(productToEdit.purchase_price || 0);
      setCostPrice(productToEdit.cost_price || 0);
      setSalePrice(productToEdit.sale_price || 0);
      setStock(productToEdit.initial_stock || 0);
      setTotalInitialSalePrice(productToEdit.total_initial_sale_price || 0);
      setEmployeeId(productToEdit.declared_for_user_id || '');
    } else {
      // Clear form when switching from edit to create
      setName(''); setPurchasePrice(0); setCostPrice(0); setSalePrice(0); setStock(0); setTotalInitialSalePrice(0); setEmployeeId('');
    }
  }, [productToEdit]);

  useEffect(()=>{
    if(role !== 'admin'){
      (async ()=>{
        const prods = await getProducts()
        setExistingProducts(prods)
      })()
    }
  },[role])

  async function handleSubmit(e){
    e.preventDefault()
    try{
      if(role === 'admin'){
        if (productToEdit) {
          const newInitialStock = Number(stock || 0);
          const stockDiff = newInitialStock - (productToEdit.initial_stock || 0);

          const updatedData = {
            name,
            purchase_price: Number(purchasePrice),
            cost_price: Number(costPrice),
            sale_price: Number(salePrice),
            profit,
            initial_stock: newInitialStock,
            stock: (productToEdit.stock || 0) + stockDiff, // Ajuste le stock actuel
            total_initial_sale_price: Number(totalInitialSalePrice || 0),
            declared_for_user_id: employeeId || null
          };

          // Recalcule le prix de vente total actuel
          if (updatedData.stock >= 0) {
            updatedData.total_current_sale_price = updatedData.stock * updatedData.sale_price;
          }

          await updateProduct({ ...productToEdit, ...updatedData });
        } else {
          const p = {
            name,
            purchase_price: Number(purchasePrice),
            cost_price: Number(costPrice),
            sale_price: Number(salePrice),
            profit,
            initial_stock: Number(stock || 0),
            stock: Number(stock || 0),
            total_initial_sale_price: Number(totalInitialSalePrice || 0),
            total_current_sale_price: Number(totalInitialSalePrice || 0),
            declared_for_user_id: employeeId || null
          }
          await saveProduct(p)
        }
        onSaved && onSaved()
        // No need to reset fields here for edit, as the component will be unmounted.
        setName('')
        setPurchasePrice(0)
        setCostPrice(0)
        setSalePrice(0)
        setStock(0)
        setTotalInitialSalePrice(0)
        setEmployeeId('')
      }else{
        const src = existingProducts.find(x=>String(x.id) === String(selectedProductId))
        if(!src){
          alert('Sélectionnez un produit existant')
          return
        }
        const sale = {
          product_id: src.id,
          employee_id: employeeId || null,
          qty: Number(selectedQty || 1)
        }
        await saveSale(sale)
        onSaved && onSaved()
        setSelectedProductId('')
        setEmployeeId('')
        setSelectedQty(1)
      }
    }catch(err){
      console.error(err)
      alert(role === 'admin' ? 'Erreur lors de la création du produit' : 'Erreur lors de l\'enregistrement de la déclaration')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="product">
      <h3>{role === 'admin' ? (productToEdit ? 'Modifier le Produit' : 'Créer un Produit') : 'Déclarer produit (manager)'}</h3>
      <label>Nom</label>
      {role === 'admin' ? (
        <input value={name} onChange={e=>setName(e.target.value)} required />
      ) : (
        <select value={selectedProductId} onChange={e=>setSelectedProductId(e.target.value)} required>
          <option value="">-- choisissez un produit existant --</option>
          {existingProducts.map(p=> <option key={p.id} value={p.id}>{p.name} — PV: {p.salePrice || p.sale_price}</option>)}
        </select>
      )}

      {role === 'admin' && (
        <>
          <label>Prix initial (achat)</label>
          <input type="number" value={purchasePrice} onChange={e=>setPurchasePrice(e.target.value)} />
          <label>Prix de revient</label>
          <input type="number" value={costPrice} onChange={e=>setCostPrice(e.target.value)} />
          <label>Prix de vente</label>
          <input type="number" value={salePrice} onChange={e=>setSalePrice(e.target.value)} />
          <label>Stock initial</label>
          <input type="number" value={stock} min={0} onChange={e=>setStock(e.target.value)} />
          <label>Prix total de vente initial</label>
          <input type="number" value={totalInitialSalePrice} min={0} onChange={e=>setTotalInitialSalePrice(e.target.value)} placeholder="Ex: 50000" />
        </>
      )}

      {role !== 'admin' && (
        <>
          <label>Quantité déclarée</label>
          <input type="number" value={selectedQty} min={1} onChange={e=>setSelectedQty(e.target.value)} />
          <div style={{marginTop:8}}>Prix de vente affiché: {(existingProducts.find(x=>String(x.id)===String(selectedProductId))||{}).salePrice || (existingProducts.find(x=>String(x.id)===String(selectedProductId))||{}).sale_price || '—'}</div>
        </>
      )}

      <label>Associer à un employé (optionnel)</label>
      <select value={employeeId} onChange={e=>setEmployeeId(e.target.value)}>
        <option value="">-- aucun --</option>
        {(employees || []).map(emp=> <option key={emp.id} value={emp.id}>{emp.name}</option>)}
      </select>

      {role === 'admin' && <div style={{marginTop:8}}>Bénéfice attendu: {profit}</div>}

      <div style={{marginTop:8}}>
        <button className="btn">{role === 'admin' ? (productToEdit ? 'Mettre à jour' : 'Créer') : 'Déclarer'}</button>
      </div>
    </form>
  )
}
