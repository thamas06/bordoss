import { authFetch, getToken } from './api'

function normalizeProduct(prod) {
  const purchasePrice = Number(prod.purchase_price ?? prod.purchasePrice ?? 0)
  const costPrice = Number(prod.cost_price ?? prod.costPrice ?? 0)
  const salePrice = Number(prod.sale_price ?? prod.salePrice ?? 0)
  const initialStock = Number(prod.initial_stock ?? prod.initialStock ?? 0)
  const stock = Number(prod.stock ?? initialStock)

  const totalInitialSalePrice = Number(
    prod.total_initial_sale_price ?? prod.totalInitialSalePrice ?? (initialStock * salePrice)
  )
  const totalCurrentSalePrice = Number(
    prod.total_current_sale_price ?? prod.totalCurrentSalePrice ?? (stock * salePrice)
  )

  const profit = Number(prod.profit ?? (salePrice - costPrice))

  return {
    ...prod,
    purchase_price: purchasePrice,
    cost_price: costPrice,
    sale_price: salePrice,
    initial_stock: initialStock,
    stock,
    total_initial_sale_price: totalInitialSalePrice,
    total_current_sale_price: totalCurrentSalePrice,
    profit,
  }
}

function normalizeSale(sale) {
  // Ensure we always have a date string available
  const date = sale.date ?? sale.created_at ?? sale.updated_at ?? null
  const employeeName = sale.employeeName ?? sale.employee?.name ?? null
  return {
    ...sale,
    date,
    employeeName,
    product_id: sale.product_id ?? sale.productId,
    employee_id: sale.employee_id ?? sale.employeeId,
    qty: sale.qty ?? sale.quantity,
    total_sale: sale.total_sale ?? sale.totalSale,
    total_profit: sale.total_profit ?? sale.totalProfit,
    unit_price: sale.unit_price ?? sale.unitPrice,
    unit_profit: sale.unit_profit ?? sale.unitProfit,
  }
}

// --- Products ---
export async function getProducts() {
  const token = getToken()
  if (token) {
    try {
      const res = await authFetch('/api/products')
      if (res.ok) {
        const data = await res.json()
        return data.map(normalizeProduct)
      }
    } catch (err) {
      console.warn('API /products failed, falling back to localStorage', err)
    }
  }

  const p = localStorage.getItem('products');
  return (p ? JSON.parse(p) : []).map(normalizeProduct)
}

async function saveAllProducts(products) {
  await localStorage.setItem('products', JSON.stringify(products));
}

export async function saveProduct(product) {
  const token = getToken()
  if (token) {
    const payload = {
      name: product.name,
      purchase_price: Number(product.purchase_price ?? product.purchasePrice ?? 0),
      cost_price: Number(product.cost_price ?? product.costPrice ?? 0),
      sale_price: Number(product.sale_price ?? product.salePrice ?? 0),
      initial_stock: Number(product.initial_stock ?? product.initialStock ?? 0),
      stock: Number(product.stock ?? product.initial_stock ?? product.initialStock ?? 0),
      declared_for_user_id: product.declared_for_user_id ?? product.declaredForUserId ?? null,
    }

    const method = product.id ? 'PUT' : 'POST'
    const url = product.id ? `/api/products/${product.id}` : '/api/products'
    const res = await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur API produit')
    }

    const data = await res.json()
    return normalizeProduct(data)
  }

  // LocalStorage fallback
  const products = await getProducts();
  const salePrice = Number(product.sale_price ?? product.salePrice ?? 0)
  const costPrice = Number(product.cost_price ?? product.costPrice ?? 0)
  const initialStock = Number(product.initial_stock ?? product.initialStock ?? 0)
  const stock = Number(product.stock ?? initialStock)

  const enriched = {
    ...product,
    purchase_price: Number(product.purchase_price ?? product.purchasePrice ?? 0),
    cost_price: costPrice,
    sale_price: salePrice,
    profit: Number(product.profit ?? (salePrice - costPrice)),
    initial_stock: initialStock,
    stock,
    total_initial_sale_price: Number(product.total_initial_sale_price ?? product.totalInitialSalePrice ?? (initialStock * salePrice)),
    total_current_sale_price: Number(product.total_current_sale_price ?? product.totalCurrentSalePrice ?? (stock * salePrice)),
  }

  enriched.id = enriched.id || Date.now();
  products.push(enriched);
  await saveAllProducts(products);
  return enriched;
}

export async function updateProduct(updatedProduct) {
  const token = getToken()
  if (token && updatedProduct.id) {
    const payload = {
      name: updatedProduct.name,
      purchase_price: Number(updatedProduct.purchase_price ?? updatedProduct.purchasePrice ?? 0),
      cost_price: Number(updatedProduct.cost_price ?? updatedProduct.costPrice ?? 0),
      sale_price: Number(updatedProduct.sale_price ?? updatedProduct.salePrice ?? 0),
      initial_stock: Number(updatedProduct.initial_stock ?? updatedProduct.initialStock ?? 0),
      stock: Number(updatedProduct.stock ?? updatedProduct.initial_stock ?? updatedProduct.initialStock ?? 0),
      declared_for_user_id: updatedProduct.declared_for_user_id ?? updatedProduct.declaredForUserId ?? null,
    }

    const res = await authFetch(`/api/products/${updatedProduct.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur API produit')
    }

    const data = await res.json()
    return normalizeProduct(data)
  }

  // LocalStorage fallback
  let products = await getProducts();
  const productIndex = products.findIndex(p => p.id === updatedProduct.id);
  if (productIndex > -1) {
    const salePrice = Number(updatedProduct.sale_price ?? updatedProduct.salePrice ?? 0)
    const costPrice = Number(updatedProduct.cost_price ?? updatedProduct.costPrice ?? 0)
    const initialStock = Number(updatedProduct.initial_stock ?? updatedProduct.initialStock ?? 0)
    const stock = Number(updatedProduct.stock ?? initialStock)

    products[productIndex] = {
      ...updatedProduct,
      purchase_price: Number(updatedProduct.purchase_price ?? updatedProduct.purchasePrice ?? 0),
      cost_price: costPrice,
      sale_price: salePrice,
      profit: Number(updatedProduct.profit ?? (salePrice - costPrice)),
      initial_stock: initialStock,
      stock,
      total_initial_sale_price: Number(updatedProduct.total_initial_sale_price ?? updatedProduct.totalInitialSalePrice ?? (initialStock * salePrice)),
      total_current_sale_price: Number(updatedProduct.total_current_sale_price ?? updatedProduct.totalCurrentSalePrice ?? (stock * salePrice)),
    }
    await saveAllProducts(products);
    return products[productIndex]
  }

  throw new Error('Produit non trouvé pour la mise à jour');
}

export async function deleteProduct(productId) {
  const token = getToken()
  if (token) {
    const res = await authFetch(`/api/products/${productId}`, { method: 'DELETE' })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur API suppression produit')
    }
    return { success: true }
  }

  let products = await getProducts();
  const filteredProducts = products.filter(p => p.id !== productId);
  await saveAllProducts(filteredProducts);
  return { success: true }
}


// --- Sales ---
export async function getSales() {
  const token = getToken()
  if (token) {
    try {
      const res = await authFetch('/api/sales')
      if (res.ok) {
        const data = await res.json()
        const normalized = data.map(normalizeSale)
        // Enrich with employee names from API data
        return normalized.map(sale => enrichSaleWithEmployeeName(sale))
      }
    } catch (err) {
      console.warn('API /sales failed, falling back to localStorage', err)
    }
  }

  const s = localStorage.getItem('sales');
  // Normalize data to handle older property names and enrich with employee names
  const sales = (s ? JSON.parse(s) : []).map(normalizeSale);
  const employees = await getEmployees();
  
  return sales.map(sale => {
    if (!sale.employeeName && sale.employee_id) {
      const emp = employees.find(e => String(e.id) === String(sale.employee_id));
      return { ...sale, employeeName: emp ? emp.name : 'Non assigné' };
    }
    return sale;
  });
}

function enrichSaleWithEmployeeName(sale) {
  // If employeeName is not present but employee_id is, try to reconstruct it
  if (!sale.employeeName && sale.employee_id) {
    return { ...sale, employeeName: `Employee #${sale.employee_id}` };
  }
  return sale;
}

export async function saveSale(sale) {
  const token = getToken()
  if (token) {
    const res = await authFetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_id: sale.product_id,
        employee_id: sale.employee_id || null,
        qty: sale.qty
      })
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erreur API vente')
    }

    const data = await res.json()
    return normalizeSale(data)
  }

  const products = await getProducts();
  const productIndex = products.findIndex(p => String(p.id) === String(sale.product_id));

  if (productIndex === -1) {
    throw new Error('Produit non trouvé pour la vente');
  }

  const product = products[productIndex];

  const availableStock = product.stock;
  if (availableStock < sale.qty) {
    throw new Error('Stock insuffisant');
  }

  // 1. Deduct stock
  product.stock -= sale.qty;

  // 2. Deduct from total current sale price
  const salePrice = product.sale_price || product.salePrice || 0;
  const saleTotalValue = sale.qty * salePrice;

  if (product.total_current_sale_price == null) {
    product.total_current_sale_price = (product.total_initial_sale_price ?? (product.initial_stock || 0) * salePrice) || 0;
  }
  product.total_current_sale_price = Math.max(0, product.total_current_sale_price - saleTotalValue);

  // Save all products with updated stock
  await saveAllProducts(products);

  // Save the sale record
  const sales = await getSales();
  const employees = await getEmployees();
  const employee = employees.find(e => String(e.id) === String(sale.employee_id));

  const unitCost = product.cost_price ?? product.costPrice ?? 0
  const unitProfit = salePrice - unitCost
  const totalProfit = unitProfit * sale.qty

  const newSale = {
    ...sale,
    id: Date.now(),
    totalSale: saleTotalValue,
    total_profit: totalProfit,
    unit_profit: unitProfit,
    date: new Date().toISOString(),
    employeeName: employee ? employee.name : 'N/A'
  };
  sales.push(newSale);
  await localStorage.setItem('sales', JSON.stringify(sales));

  return newSale;
}


// --- Employees ---
export async function getEmployees() {
  const token = getToken()
  if (token) {
    try {
      const res = await authFetch('/api/users')
      if (res.ok) {
        const users = await res.json()
        localStorage.setItem('employees', JSON.stringify(users))
        return users
      }
    } catch (err) {
      console.warn('API /users failed, falling back to localStorage', err)
    }
  }

  const e = localStorage.getItem('employees');
  if (e) {
    try {
      if (e === "null" || e === "") return [];
      const data = JSON.parse(e);
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Could not parse employees from localStorage", err);
      return [];
    }
  }

  return [];
}

export async function initDemoData() {
  const products = await getProducts();
  const employees = await getEmployees();

  // Only initialize if there are no products AND no employees
  if (products.length > 0 || employees.length > 0) {
    return;
  }

  console.log("Initializing demo data...");

  const demoEmployees = [
    { id: 1, name: 'Admin User', email: 'admin@example.com', role: 'admin' },
    { id: 2, name: 'Caissier Un', email: 'cashier1@example.com', role: 'caissier' },
  ];
  await localStorage.setItem('employees', JSON.stringify(demoEmployees));

  const demoProducts = [
    {
      id: Date.now() + 1,
      name: 'Coca-Cola 33cl',
      purchase_price: 250,
      cost_price: 275,
      sale_price: 500,
      profit: 225,
      initial_stock: 100,
      stock: 100,
      total_initial_sale_price: 50000,
      total_current_sale_price: 50000,
      declared_for_user_id: null
    },
    {
      id: Date.now() + 2,
      name: 'Fanta 33cl',
      purchase_price: 250,
      cost_price: 275,
      sale_price: 500,
      profit: 225,
      initial_stock: 80,
      stock: 80,
      total_initial_sale_price: 40000,
      total_current_sale_price: 40000,
      declared_for_user_id: null
    }
  ];
  await saveAllProducts(demoProducts);
}