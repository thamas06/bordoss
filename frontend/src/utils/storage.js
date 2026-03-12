// --- Products ---
export async function getProducts() {
  const p = localStorage.getItem('products');
  // Normalize data to handle older property names
  return (p ? JSON.parse(p) : []).map(prod => ({
    ...prod,
    purchase_price: prod.purchase_price ?? prod.purchasePrice,
    cost_price: prod.cost_price ?? prod.costPrice,
    sale_price: prod.sale_price ?? prod.salePrice,
  }));
}

async function saveAllProducts(products) {
  await localStorage.setItem('products', JSON.stringify(products));
}

export async function saveProduct(product) {
  const products = await getProducts();
  product.id = product.id || Date.now();
  products.push(product);
  await saveAllProducts(products);
  return product;
}

export async function updateProduct(updatedProduct) {
  let products = await getProducts();
  const productIndex = products.findIndex(p => p.id === updatedProduct.id);
  if (productIndex > -1) {
    products[productIndex] = updatedProduct;
    await saveAllProducts(products);
  } else {
    throw new Error('Produit non trouvé pour la mise à jour');
  }
}

export async function deleteProduct(productId) {
  let products = await getProducts();
  const filteredProducts = products.filter(p => p.id !== productId);
  await saveAllProducts(filteredProducts);
}


// --- Sales ---
export async function getSales() {
  const s = localStorage.getItem('sales');
  // Normalize data to handle older property names
  return (s ? JSON.parse(s) : []).map(sale => ({
    ...sale,
    product_id: sale.product_id ?? sale.productId,
    employee_id: sale.employee_id ?? sale.employeeId,
    qty: sale.qty ?? sale.quantity,
    total_sale: sale.total_sale ?? sale.totalSale,
  }));
}

export async function saveSale(sale) {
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
      product.total_current_sale_price = product.total_initial_sale_price || 0;
  }
  product.total_current_sale_price -= saleTotalValue;

  // Save all products with updated stock
  await saveAllProducts(products);

  // Save the sale record
  const sales = await getSales();
  const employees = await getEmployees();
  const employee = employees.find(e => String(e.id) === String(sale.employee_id));

  const newSale = {
    ...sale,
    id: Date.now(),
    totalSale: saleTotalValue,
    date: new Date().toISOString(),
    employeeName: employee ? employee.name : 'N/A'
  };
  sales.push(newSale);
  await localStorage.setItem('sales', JSON.stringify(sales));

  return newSale;
}


// --- Employees ---
export async function getEmployees() {
  // This could call an API, but for a localStorage example:
  const e = localStorage.getItem('employees');
  if (e) {
    try {
      // Handle cases where localStorage might contain "null" or invalid JSON
      if (e === "null" || e === "") return [];
      const data = JSON.parse(e);
      // Ensure we always return an array
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Could not parse employees from localStorage", err);
      // If parsing fails, fall through to fetch from API
    }
  }

  // Fallback if it's from an API
  try {
    const token = localStorage.getItem('gd_api_token');
    if (!token) return [];
    const res = await fetch('/api/users', { headers: { Authorization: 'Bearer ' + token } });
    if (!res.ok) return [];
    const users = await res.json();
    localStorage.setItem('employees', JSON.stringify(users));
    return users;
  } catch (err) {
    console.error("Could not fetch employees, returning empty array.", err);
    return [];
  }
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