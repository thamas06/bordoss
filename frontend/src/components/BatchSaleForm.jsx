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

  const selectedEmployee = employees?.find(emp => String(emp.id) === String(employeeId));
  const salesToDisplay = Object.entries(quantities)
    .filter(([, qty]) => Number(qty) > 0)
    .map(([productId, qty]) => {
      const product = products.find(p => p.id.toString() === productId);
      return { product, qty, productId };
    });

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
        alert(`La quantité pour le produit "${product.name}" (${qty}) est supérieure au stock actuel (${availableStock}).`);b
        return;
      }
    }

    if (salesToProcess.length === 0) {
      alert('Veuillez entrer une quantité pour au moins un produit.');
      return;
    }

    const confirmMsg = `Confirmer l'enregistrement de ${salesToProcess.length} vente(s) pour ${selectedEmployee?.name || 'l\'employé'} ?`;
    if (!window.confirm(confirmMsg)) {
      return;
    }

    try {
      for (const { productId, qty } of salesToProcess) {
        await saveSale({ product_id: productId, employee_id: employeeId || null, qty });
      }
      alert(`✅ ${salesToProcess.length} vente(s) enregistrée(s) avec succès pour ${selectedEmployee?.name || 'l\'employé'} !`);
      onBatchSold && onBatchSold();
      setQuantities({});
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement des ventes. Certaines ventes ont peut-être été enregistrées. Veuillez vérifier.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="product">
      <h3>📝 Enregistrer une Vente Groupée</h3>
      
      <div style={{padding: '12px', backgroundColor: '#e8f4f8', borderRadius: '4px', marginBottom: '20px'}}>
        <label style={{fontWeight: 'bold', display: 'block', marginBottom: '8px'}}>👤 Employé responsable de la vente</label>
        <select value={employeeId} onChange={e => setEmployeeId(e.target.value)} required style={{width: '100%', padding: '8px'}}>
          {(employees || []).map(emp => <option key={emp.id} value={emp.id}>{emp.name} ({emp.role})</option>)}
        </select>
        {selectedEmployee && (
          <div style={{marginTop: '8px', fontSize: '0.9em', color: '#0066cc', fontWeight: 'bold'}}>
            ✓ Employé sélectionné: <strong>{selectedEmployee.name}</strong>
          </div>
        )}
      </div>

      <hr style={{ margin: '20px 0' }} />

      <h4>📦 Produits à vendre</h4>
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

      {salesToDisplay.length > 0 && (
        <div style={{marginTop: '20px', padding: '12px', backgroundColor: '#f0f8f0', border: '2px solid #28a745', borderRadius: '4px'}}>
          <h4 style={{marginTop: 0}}>📊 Résumé de l'enregistrement</h4>
          <div style={{marginBottom: '8px', color: '#0066cc', fontWeight: 'bold'}}>
            👤 Employé: <strong>{selectedEmployee?.name || 'Non assigné'}</strong>
          </div>
          <div style={{fontSize: '0.95em'}}>
            {salesToDisplay.map((sale, idx) => (
              <div key={idx} style={{marginBottom: '6px', paddingBottom: '6px', borderBottom: '1px solid #ddd'}}>
                {sale.product?.name} × {sale.qty} = {(sale.product?.sale_price * sale.qty).toFixed(2)} FCFA
              </div>
            ))}
          </div>
          <div style={{marginTop: '10px', paddingTop: '10px', borderTop: '2px solid #28a745', fontWeight: 'bold', color: '#28a745'}}>
            Total: {salesToDisplay.reduce((sum, s) => sum + (s.product?.sale_price * s.qty || 0), 0).toFixed(2)} FCFA
          </div>
        </div>
      )}

      <div style={{ marginTop: '1.5rem' }}>
        <button type="submit" className="btn" disabled={products.length === 0 || salesToDisplay.length === 0} style={{width: '100%', padding: '12px', fontSize: '1em'}}>
          ✅ Enregistrer {salesToDisplay.length > 0 ? `${salesToDisplay.length} vente(s)` : 'les ventes'}
        </button>
      </div>
    </form>
  );
}