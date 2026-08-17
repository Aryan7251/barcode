/* ==========================================================================
   ScanBill - Local Scan & Receipt History Manager (PRD Section 9)
   ========================================================================== */

const HISTORY_STORAGE_KEY = 'scanbill_history_v1';

function getLocalHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveLocalHistory(list) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {}
}

function addReceiptToHistory(receipt) {
  if (!receipt) return;
  const history = getLocalHistory();

  // Create clean history item
  const historyItem = {
    id: receipt.id || `hist-${Date.now()}`,
    receiptNumber: receipt.receiptNumber,
    barcode: receipt.primaryBarcode || (receipt.items[0] && receipt.items[0].barcode) || '',
    productName: receipt.items[0] ? receipt.items[0].name : 'Product',
    itemCount: receipt.items.reduce((s, i) => s + (i.quantity || 1), 0),
    totalAmount: receipt.grandTotal,
    timestamp: receipt.createdAt || new Date().toISOString(),
    receiptData: receipt
  };

  // Prepend to top of history
  history.unshift(historyItem);

  // Keep latest 100 entries
  if (history.length > 100) history.pop();

  saveLocalHistory(history);
  renderHistoryList();
}

function renderHistoryList(filteredList = null) {
  const container = document.getElementById('history-items-list');
  if (!container) return;

  const history = filteredList || getLocalHistory();
  const currency = AppState.settings.currencySymbol || '₹';

  if (history.length === 0) {
    container.innerHTML = `
      <div class="empty-history-box">
        <span style="font-size: 2.2rem;">🧾</span>
        <strong>No Receipts Found</strong>
        <p>Scan products to build your history.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  history.forEach(item => {
    const dateObj = new Date(item.timestamp);
    const dateStr = `${dateObj.toLocaleDateString([], { month: 'short', day: 'numeric' })} • ${dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const card = document.createElement('div');
    card.className = 'history-item-card';
    card.onclick = () => openHistoryReceipt(item.id);

    card.innerHTML = `
      <div class="history-item-left">
        <div class="history-icon-badge">🧾</div>
        <div class="history-meta">
          <h4>${escapeHtml(item.productName)}</h4>
          <p>${dateStr} • <span class="mono">#${escapeHtml(item.barcode)}</span></p>
        </div>
      </div>
      <div class="history-item-right">
        <strong class="history-price">${currency}${parseFloat(item.totalAmount).toFixed(2)}</strong>
        <button class="history-del-btn" title="Delete scan" onclick="deleteHistoryItem(event, '${item.id}')">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    `;

    container.appendChild(card);
  });
}

function openHistoryReceipt(historyId) {
  const history = getLocalHistory();
  const item = history.find(h => h.id === historyId);
  if (!item || !item.receiptData) return;

  AppState.currentReceipt = item.receiptData;
  navigateToScreen('screen-receipt');
  updateReceiptPreviewDOM(item.receiptData, false);
  showToast(`Loaded ${item.receiptNumber}`, 'info', 1800);
}

function deleteHistoryItem(e, historyId) {
  e.stopPropagation();
  let history = getLocalHistory();
  history = history.filter(h => h.id !== historyId);
  saveLocalHistory(history);
  renderHistoryList();
  showToast('Removed from history', 'info', 1500);
}

function clearAllHistoryPrompt() {
  const history = getLocalHistory();
  if (history.length === 0) {
    showToast('History is already empty', 'info');
    return;
  }

  if (confirm('Clear all scan and receipt history?')) {
    saveLocalHistory([]);
    renderHistoryList();
    showToast('History cleared', 'info');
  }
}

function filterHistoryList(query) {
  const q = String(query).toLowerCase().trim();
  const history = getLocalHistory();
  if (!q) {
    renderHistoryList(history);
    return;
  }

  const filtered = history.filter(item => 
    item.productName.toLowerCase().includes(q) ||
    item.barcode.toLowerCase().includes(q) ||
    item.receiptNumber.toLowerCase().includes(q)
  );

  renderHistoryList(filtered);
}

document.addEventListener('DOMContentLoaded', () => {
  renderHistoryList();
});
