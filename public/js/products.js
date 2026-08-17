/* ==========================================================================
   ScanBill - Product Database Management
   ========================================================================== */

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    if (data.success && data.products) {
      AppState.products = data.products;
    }
  } catch (err) {
    console.error('Failed to load products:', err);
  }
}

async function handleSaveProduct(productData) {
  try {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData)
    });
    const data = await res.json();
    if (data.success) {
      const idx = AppState.products.findIndex(p => p.barcode === productData.barcode);
      if (idx >= 0) {
        AppState.products[idx] = data.product;
      } else {
        AppState.products.push(data.product);
      }
      return data.product;
    }
  } catch (err) {
    console.error('Save product error:', err);
  }
  return null;
}
