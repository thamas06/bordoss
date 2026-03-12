import React, { useState, useEffect } from 'react';
import { saveSale } from '../utils/storage';

export default function BatchSaleForm({ products, employees, onBatchSold }) {
  const [quantities, setQuantities] = useState({});
  const [employeeId, setEmployeeId] = useState('');

  useEffect(() => {
    if (employees && employees.length > 0) {
      setEmployeeId(employees[0].id);
    }
  }, [employees]);

  const handleQuantityChange = (productId, value) => {
    const qty = value === '' ? '' : Number(value);
    setQuantities(prev => ({
      ...prev,
      [productId]: qty,
    }));
  };

  async function handleSubmit(e) {
    e.preventDefault();

    const salesToProcess = Object.entries(quantities)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([productId, qty]) => {
        const product = products.find(p => p.id.toString() === productId);
        return { product, qty, productId };
      });

    for (const { product, qty } of salesToProcess) {
      const availableStock = product.stock ?? (product.stock === 0 ? product.stock : null);
      if (availableStock !== null && qty > availableStock) {
        alert(`La quantité pour le produit "${product.name}" (${qty}) est supérieure au stock actuel (${availableStock}).`);
        return;
      }
    }

    if (salesToProcess.length === 0) {
      alert('Veuillez entrer une quantité pour au moins un produit.');
      return;
    }

    try {
      for (const { productId, qty } of salesToProcess) {
        await saveSale({ product_id: productId, employee_id: employeeId || null, qty });
      }
      alert('Ventes enregistrées avec succès !');
      onBatchSold && onBatchSold();
      setQuantities({});
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement des ventes. Certaines ventes ont peut-être été enregistrées. Veuillez vérifier.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="product">
      <h3>Enregistrer une Vente Groupée</h3>
      <label>Employé responsable de la vente</label>
      <select value={employeeId} onChange={e => setEmployeeId(e.target.value)} required>
        {(employees || []).map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
      </select>
      <hr style={{ margin: '20px 0' }} />

      <h4>Produits</h4>
      <div style={{ maxHeight: '50vh', overflowY: 'auto', paddingRight: '10px' }}>
        {products.length > 0 ? products.map(product => (
          <div key={product.id} style={{ marginBottom: '1rem', padding: '0.5rem', border: '1px solid #eee', borderRadius: '4px' }}>
            <strong>{product.name}</strong>
            <div style={{ fontSize: '0.9em', color: '#555' }}>
              <span>Prix de vente total: {(product.total_current_sale_price ?? product.total_initial_sale_price ?? 0).toFixed(2)} FCFA</span> |
              <span style={{ marginLeft: '10px' }}>Prix Unitaire: {(product.sale_price || product.salePrice || 0).toFixed(2)} FCFA</span>
            </div>
            <label htmlFor={`qty-${product.id}`}>Quantité à vendre (Stock: {product.stock ?? 'N/A'}) :</label>
            <input type="number" id={`qty-${product.id}`} min="0" max={product.stock ?? ''} value={quantities[product.id] || ''} onChange={e => handleQuantityChange(product.id, e.target.value)} placeholder="0" style={{ width: '100px', marginLeft: '10px' }}/>
          </div>
        )) : <p>Aucun produit n'a été créé. Veuillez en créer depuis l'interface Admin.</p>}
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        <button type="submit" className="btn" disabled={products.length === 0}>Enregistrer les Ventes</button>
      </div>
    </form>
  );
}