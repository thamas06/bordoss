import * as XLSX from 'xlsx'

export function exportProductSalesToExcel(filename, rows){
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
  XLSX.writeFile(wb, filename)
}

/**
 * Export sales with proper employee information formatting
 * Enhanced for better readability with employee names
 */
export function exportSalesWithEmployeeInfo(filename, sales, employees = []) {
  // Create a map of employee ID to employee name
  const employeeMap = {};
  employees.forEach(emp => {
    employeeMap[emp.id] = emp.name;
  });

  // Transform sales data for export
  const rows = sales.map(s => {
    const employeeName = s.employeeName || employeeMap[s.employee_id] || 'Non assigné';
    
    return {
      'Date': s.date ? new Date(s.date).toLocaleDateString('fr-FR', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }) : '',
      'Produit ID': s.productId || s.product_id || '',
      'Quantité': s.qty || s.quantity || 0,
      'Prix Unitaire': (s.unit_price || s.unitPrice || 0).toFixed(2),
      'Total Vente': (s.total_sale || s.totalSale || 0).toFixed(2),
      'Profit': (s.total_profit || s.totalProfit || 0).toFixed(2),
      'Employé': employeeName
    };
  });

  exportProductSalesToExcel(filename, rows);
}

/**
 * Export sales by employee with summary
 */
export function exportSalesByEmployee(baseFilename, sales, employees = []) {
  // Create a map of employee ID to employee name
  const employeeMap = {};
  employees.forEach(emp => {
    employeeMap[emp.id] = emp.name;
  });

  // Group sales by employee
  const salesByEmployee = {};
  
  sales.forEach(sale => {
    const empId = sale.employee_id || 'unknown';
    const empName = sale.employeeName || employeeMap[empId] || 'Non assigné';
    
    if (!salesByEmployee[empName]) {
      salesByEmployee[empName] = [];
    }
    salesByEmployee[empName].push(sale);
  });

  // Create Excel workbook with multiple sheets
  const wb = XLSX.utils.book_new();

  // Create summary sheet first
  const summaryRows = Object.entries(salesByEmployee).map(([empName, empSales]) => {
    const totalSales = empSales.reduce((sum, s) => sum + (s.total_sale || s.totalSale || 0), 0);
    const totalProfit = empSales.reduce((sum, s) => sum + (s.total_profit || s.totalProfit || 0), 0);
    
    return {
      'Employé': empName,
      'Nombre de Ventes': empSales.length,
      'Total Ventes': totalSales.toFixed(2),
      'Total Profit': totalProfit.toFixed(2)
    };
  });
  
  const summaryWs = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Résumé');

  // Create detailed sheet for each employee
  Object.entries(salesByEmployee).forEach(([empName, empSales]) => {
    const detailedRows = empSales.map(s => ({
      'Date': s.date ? new Date(s.date).toLocaleDateString('fr-FR') : '',
      'Produit': s.productId || s.product_id || '',
      'Quantité': s.qty || s.quantity || 0,
      'Prix Unit.': (s.unit_price || s.unitPrice || 0).toFixed(2),
      'Total': (s.total_sale || s.totalSale || 0).toFixed(2),
      'Profit': (s.total_profit || s.totalProfit || 0).toFixed(2)
    }));
    
    const ws = XLSX.utils.json_to_sheet(detailedRows);
    const sheetName = empName.substring(0, 31); // Excel sheet name max 31 chars
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  XLSX.writeFile(wb, baseFilename);
}
