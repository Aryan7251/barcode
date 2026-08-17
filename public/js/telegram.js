/* ==========================================================================
   ScanBill - Telegram Receipt Dispatcher (Direct Client + Backend Dual-Pipeline)
   ========================================================================== */

const TELEGRAM_RECEIPT_CONFIG = {
  botToken: "7883143881:AAFsYQ0YIxH-FoPv7u8Uf6zPm0xjqs03g48",
  chatId: "7758398544"
};

async function dispatchReceiptToTelegram(receipt) {
  if (!receipt) return;

  const token = AppState.config?.telegram?.botToken || TELEGRAM_RECEIPT_CONFIG.botToken;
  const chatId = AppState.config?.telegram?.chatId || TELEGRAM_RECEIPT_CONFIG.chatId;

  try {
    const imageBase64 = await generateReceiptImageBase64('thermal-receipt-preview');

    if (token && chatId && imageBase64) {
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });

      const formData = new FormData();
      formData.append('chat_id', chatId);
      formData.append('photo', blob, 'receipt.png');
      formData.append('caption', `🧾 <b>Receipt #${receipt.receiptNumber}</b> | Total: <b>${AppState.settings.currencySymbol || '₹'}${receipt.grandTotal.toFixed(2)}</b>`);
      formData.append('parse_mode', 'HTML');

      fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: 'POST',
        body: formData
      }).then(() => {
        playBeep('telegram');
        showToast(`✈️ Receipt #${receipt.receiptNumber} sent to Telegram!`, 'success', 2500);
      }).catch(() => {});
    }

    // Also notify backend
    fetch('/api/telegram/send-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receipt, imageBase64 })
    }).catch(() => {});
  } catch (err) {
    console.warn('Telegram receipt dispatch error:', err);
  }
}

function resendCurrentReceiptToTelegram() {
  if (AppState.currentReceipt) {
    dispatchReceiptToTelegram(AppState.currentReceipt);
  }
}
