/* ==========================================================================
   ScanBill - App State Manager, Screen Navigator & Peach Sound Synthesizer
   ========================================================================== */

const AppState = {
  products: [],
  currentReceipt: null,
  pendingProduct: null,
  settings: {
    storeName: 'SHOPPING SMART',
    currencySymbol: '₹',
    telegramToken: '',
    telegramChatId: '',
    beepEnabled: true
  },
  isScanning: false,
  activeScreen: 'screen-scanner'
};

// ==================== INITIALIZATION ==================== //

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadProducts();
  initSound();
  initHardwareScanner();

  // Setup manual input enter listener
  const manualInput = document.getElementById('manual-barcode-input');
  if (manualInput) {
    manualInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleManualBarcodeSubmit();
      }
    });
  }
});

// ==================== SCREEN NAVIGATION ==================== //

function navigateToScreen(screenId) {
  AppState.activeScreen = screenId;

  document.querySelectorAll('.screen-view').forEach(screen => {
    screen.classList.remove('active');
  });

  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
  }

  // Update bottom tab active states across screens
  document.querySelectorAll('.peach-bottom-tabs').forEach(tabBar => {
    const scanTab = tabBar.querySelector('.tab-item:nth-child(1)');
    const histTab = tabBar.querySelector('.tab-item:nth-child(2)');
    if (scanTab) scanTab.classList.toggle('active', screenId === 'screen-scanner');
    if (histTab) histTab.classList.toggle('active', screenId === 'screen-history');
  });

  if (screenId === 'screen-history' && typeof renderHistoryList === 'function') {
    renderHistoryList();
  }
}

function triggerManualOrCameraScan() {
  if (!AppState.isScanning) {
    startScanner();
  } else {
    // Focus manual input or prompt
    const manual = document.getElementById('manual-barcode-input');
    if (manual) manual.focus();
    showToast('📸 Camera active! Point at barcode or snap photo.', 'info');
  }
}

// ==================== STORE SETTINGS INITIALIZATION ==================== //

async function loadSettings() {
  try {
    const [settingsRes, configRes] = await Promise.all([
      fetch('/api/settings'),
      fetch('/api/config')
    ]);
    const settingsData = await settingsRes.json();
    const configData = await configRes.json();

    if (settingsData.success && settingsData.settings) {
      AppState.settings = { ...AppState.settings, ...settingsData.settings };
      updateReceiptStoreInfo();
    }
    if (configData.success) {
      AppState.config = configData;
    }
  } catch (err) {}
}

// ==================== AUDIO SYNTHESIZER ==================== //

let audioCtx = null;

function initSound() {
  const resumeAudio = () => {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    document.removeEventListener('click', resumeAudio);
  };
  document.addEventListener('click', resumeAudio);
}

function playBeep(type = 'scan') {
  if (!AppState.settings.beepEnabled) return;
  try {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (!audioCtx) return;

    const now = audioCtx.currentTime;

    if (type === 'scan') {
      // Warm Melodic POS Chime
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, now); // A6
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);

      // Thermal Motor Paper Sound
      playPrinterMotorBuzz(now + 0.05);
    } else if (type === 'telegram') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(1800, now + 0.15);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  } catch (e) {}
}

function playPrinterMotorBuzz(startTime) {
  try {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.type = 'square';
    osc.frequency.setValueAtTime(160, startTime);
    osc.frequency.linearRampToValueAtTime(200, startTime + 0.25);
    gain.gain.setValueAtTime(0.03, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.28);
    osc.start(startTime);
    osc.stop(startTime + 0.28);
  } catch (e) {}
}

// ==================== TOASTS & MODALS ==================== //

// All alerts removed - clean and silent UI
function showToast() {
  // Silent - No UI popups
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('show');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('show');
}

// ==================== MOBILE CONNECT QR MODAL ==================== //

async function openMobileConnectModal() {
  openModal('modal-mobile-connect');

  const tunnelText = document.getElementById('mobile-tunnel-url-text');
  const qrBox = document.getElementById('mobile-qr-code');

  try {
    const res = await fetch('/api/network-info');
    const data = await res.json();
    const primaryUrl = data.tunnelUrl || data.httpsUrl || data.httpUrl;

    if (tunnelText) tunnelText.textContent = primaryUrl;

    if (qrBox && typeof QRCode !== 'undefined') {
      qrBox.innerHTML = '';
      const canvas = document.createElement('canvas');
      QRCode.toCanvas(canvas, primaryUrl, {
        width: 190,
        margin: 1,
        color: { dark: '#2D2522', light: '#FFFFFF' }
      }, (err) => {
        if (!err) qrBox.appendChild(canvas);
      });
    }
  } catch (err) {}
}
