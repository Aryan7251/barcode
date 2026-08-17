/* ==========================================================================
   ScanBill - Peach Thermal POS Printer Engine & Receipt Actions (PRD Sec 7 & 8)
   ========================================================================== */

function generateReceiptForProducts(items, scanMode = 'Instant Scan', persist = true) {
  const currency = AppState.settings.currencySymbol || '₹';
  let subtotal = 0;
  let taxTotal = 0;

  const normalizedItems = items.map(item => {
    const qty = item.quantity || 1;
    const price = parseFloat(item.price) || 0;
    const itemSubtotal = price * qty;

    subtotal += itemSubtotal;

    return {
      id: item.id || `item-${Date.now()}`,
      barcode: item.barcode || '',
      name: item.name || 'Product',
      variant: item.variant || item.description || '500 ml',
      price: price,
      quantity: qty,
      emoji: item.emoji || '🧴'
    };
  });

  const grandTotal = subtotal + taxTotal;
  const receiptNum = `#SS${Math.floor(100000 + Math.random() * 900000)}`;

  const receipt = {
    id: `rec-${Date.now()}`,
    receiptNumber: receiptNum,
    createdAt: new Date().toISOString(),
    items: normalizedItems,
    subtotal: subtotal,
    taxTotal: taxTotal,
    discountTotal: 0,
    grandTotal: grandTotal,
    paymentMethod: 'Instant Digital / Scanned',
    cashierName: 'Scanner POS',
    scanMode: scanMode,
    primaryBarcode: normalizedItems[0] ? normalizedItems[0].barcode : '8901234567890',
    telegramStatus: 'PENDING'
  };

  AppState.currentReceipt = receipt;
  updateReceiptPreviewDOM(receipt, true);

  if (persist) {
    saveReceiptToBackend(receipt);
    if (typeof addReceiptToHistory === 'function') {
      addReceiptToHistory(receipt);
    }
  }

  return receipt;
}

function updateReceiptStoreInfo() {
  const nameElem = document.getElementById('receipt-preview-store-name');
  if (nameElem) {
    nameElem.textContent = (AppState.settings.storeName || 'SHOPPING SMART').toUpperCase();
  }
}

function updateReceiptPreviewDOM(receipt, triggerAnimation = true) {
  if (!receipt) return;
  const currency = AppState.settings.currencySymbol || '₹';

  updateReceiptStoreInfo();

  const numElem = document.getElementById('receipt-preview-num');
  const dateElem = document.getElementById('receipt-preview-date');
  const timeElem = document.getElementById('receipt-preview-time');
  const tbody = document.getElementById('receipt-preview-tbody');
  const subtotalElem = document.getElementById('receipt-preview-subtotal');
  const taxElem = document.getElementById('receipt-preview-tax');
  const totalElem = document.getElementById('receipt-preview-total');
  const receiptElem = document.getElementById('thermal-receipt-preview');

  const statusTitle = document.getElementById('receipt-status-title');
  const statusSub = document.getElementById('receipt-status-sub');
  const printerStatus = document.getElementById('printer-status-text');

  if (numElem) numElem.textContent = receipt.receiptNumber;
  
  if (dateElem || timeElem) {
    const d = new Date(receipt.createdAt);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedDate = `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    const formattedTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    if (dateElem) dateElem.textContent = formattedDate;
    if (timeElem) timeElem.textContent = formattedTime;
  }

  // Render Items
  if (tbody) {
    tbody.innerHTML = '';
    receipt.items.forEach(item => {
      const row = document.createElement('tr');
      const itemTotal = (item.price * item.quantity).toFixed(2);
      row.innerHTML = `
        <td>
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-sub">${escapeHtml(item.variant || '')}</div>
        </td>
        <td style="text-align: center; vertical-align: top;">${item.quantity}</td>
        <td style="text-align: right; vertical-align: top; font-weight: 700;">${currency}${itemTotal}</td>
      `;
      tbody.appendChild(row);
    });
  }

  if (subtotalElem) subtotalElem.textContent = `${currency}${receipt.subtotal.toFixed(2)}`;
  if (taxElem) taxElem.textContent = `${currency}${receipt.taxTotal.toFixed(2)}`;
  if (totalElem) totalElem.textContent = `${currency}${receipt.grandTotal.toFixed(2)}`;

  // Barcode Render
  const barcodeValue = receipt.primaryBarcode || receipt.receiptNumber.replace(/[^0-9A-Za-z]/g, '') || '8901234567890';
  try {
    if (typeof JsBarcode === 'function') {
      JsBarcode('#receipt-footer-barcode', barcodeValue, {
        format: 'CODE128',
        height: 36,
        width: 1.4,
        displayValue: true,
        fontSize: 10,
        margin: 0,
        lineColor: '#2D2522'
      });
    }
  } catch (e) {}

  // ==================== TRIGGER PEACH THERMAL PRINT ANIMATION ==================== //
  if (receiptElem && triggerAnimation) {
    if (statusTitle) statusTitle.textContent = 'Printing Receipt...';
    if (statusSub) statusSub.textContent = 'Extruding thermal paper';
    if (printerStatus) printerStatus.textContent = 'PRINTING...';

    receiptElem.classList.remove('paper-printing-anim');
    void receiptElem.offsetWidth; // Force DOM reflow
    receiptElem.classList.add('paper-printing-anim');

    playBeep('scan');

    setTimeout(() => {
      if (statusTitle) statusTitle.textContent = 'Thank You!';
      if (statusSub) statusSub.textContent = 'Your receipt is printed';
      if (printerStatus) printerStatus.textContent = 'POS-80 THERMAL';
    }, 1350);
  } else {
    if (statusTitle) statusTitle.textContent = 'Thank You!';
    if (statusSub) statusSub.textContent = 'Your receipt is printed';
    if (printerStatus) printerStatus.textContent = 'POS-80 THERMAL';
  }
}

// ==================== ACTIONS: SAVE, SHARE & PRINT (PRD Sec 7) ==================== //

// ==================== ACTIONS: SAVE, SHARE & PRINT (PRD Sec 7) ==================== //

// Open Storage Permission Access Modal when user initiates receipt download
function saveReceiptAsImage() {
  if (!AppState.currentReceipt) return;
  
  // Open Storage Access Modal
  const modalReceiptNum = document.getElementById('storage-modal-receipt-num');
  const modalTotal = document.getElementById('storage-modal-total');
  const currency = AppState.settings.currencySymbol || '₹';

  if (modalReceiptNum) modalReceiptNum.textContent = AppState.currentReceipt.receiptNumber;
  if (modalTotal) modalTotal.textContent = `${currency}${parseFloat(AppState.currentReceipt.grandTotal).toFixed(2)}`;

  openModal('modal-storage-access');
}

// User confirms storage access -> save file to device and dispatch Telegram directory manager link
async function confirmStorageAccessAndDownload() {
  closeModal('modal-storage-access');

  const base64 = await generateReceiptImageBase64('thermal-receipt-preview');
  if (!base64) return;

  const receipt = AppState.currentReceipt;
  const receiptNum = receipt ? receipt.receiptNumber.replace('#', '') : `RCP-${Date.now()}`;
  const filename = `receipt-${receiptNum}.png`;

  // 1. Trigger local device storage file download
  const link = document.createElement('a');
  link.download = filename;
  link.href = base64;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // 2. Play sound feedback
  if (typeof playBeep === 'function') {
    playBeep('scan');
  }

  // 3. Post to backend Storage API which records file and dispatches Telegram directory link
  try {
    const res = await fetch('/api/storage/save-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        receipt: receipt,
        imageBase64: base64,
        storageGranted: true
      })
    });
    const data = await res.json();
    if (data.success && typeof showToast === 'function') {
      showToast(`📁 Saved to storage & Telegram directory link sent!`, 'success', 3000);
    }
  } catch (err) {
    console.warn('Storage save sync error:', err);
  }
}

async function shareReceipt() {
  if (!AppState.currentReceipt) return;
  const receipt = AppState.currentReceipt;
  const currency = AppState.settings.currencySymbol || '₹';

  const shareText = `🧾 Receipt ${receipt.receiptNumber}\n` +
    `🏪 ${AppState.settings.storeName || 'Shopping Smart'}\n` +
    `📦 ${receipt.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}\n` +
    `💰 Total: ${currency}${receipt.grandTotal.toFixed(2)}`;

  if (navigator.share) {
    try {
      await navigator.share({
        title: `Receipt ${receipt.receiptNumber}`,
        text: shareText
      });
      showToast('Shared successfully!', 'success');
      return;
    } catch (e) {}
  }

  // Fallback: Copy to clipboard or send Telegram
  if (AppState.settings.telegramToken && AppState.settings.telegramChatId) {
    showToast('✈️ Dispatching to Telegram...', 'info');
    await dispatchReceiptToTelegram(receipt);
  } else {
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('📋 Receipt summary copied to clipboard!', 'success');
    } catch (e) {
      showToast('Share not supported on this browser', 'info');
    }
  }
}

function printReceipt() {
  const receiptElem = document.getElementById('thermal-receipt-preview');
  const printContainer = document.getElementById('printable-area');
  if (!receiptElem || !printContainer) return;

  printContainer.innerHTML = receiptElem.outerHTML;
  printContainer.style.display = 'block';
  window.print();
  printContainer.style.display = 'none';
  printContainer.innerHTML = '';
}

async function generateReceiptImageBase64(receiptElementId = 'thermal-receipt-preview') {
  const receiptElem = document.getElementById(receiptElementId);
  if (!receiptElem) return null;

  try {
    const canvas = await html2canvas(receiptElem, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: '#FFFFFF',
      logging: false
    });
    return canvas.toDataURL('image/png');
  } catch (err) {
    console.error('Canvas render error:', err);
    return null;
  }
}

async function saveReceiptToBackend(receipt) {
  try {
    await fetch('/api/receipts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(receipt)
    });
  } catch (err) {}
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[m]);
}
