# ⚡ ScanBill - Barcode Scanner & Telegram Receipt POS Engine

**ScanBill** is a full-featured Barcode & QR Scanner Point-of-Sale (POS) application that automatically generates digital thermal receipts upon scanning products and dispatches them straight to your **Telegram** in real-time.

---

## 🌟 Key Features

1. **⚡ Instant Scan & Auto-Dispatch Mode**:
   - Every product you scan immediately generates an itemized receipt and sends both a **rich formatted text breakdown** and an **authentic thermal receipt image** to your Telegram.
2. **🛒 Cart & POS Checkout Mode**:
   - Scan multiple items into a live cart, adjust quantities, calculate subtotal and taxes, then checkout with one click.
3. **📷 Multi-Source Barcode Scanning**:
   - **Live Webcam / Mobile Camera**: Real-time barcode & QR scanning with aiming reticle and animated laser scan line.
   - **USB / Bluetooth Hardware Barcode Guns**: Built-in rapid keystroke listener supporting physical barcode scanner guns out of the box.
   - **Image File Upload**: Drag-and-drop or upload photos with barcodes.
   - **Manual SKU / Barcode Input**: Quick typing with Enter key support.
4. **✈️ Telegram Bot Integration**:
   - Sends formatted HTML receipt tables (monospaced totals, tax breakdown, receipt #, cashier name, timestamp).
   - Renders visual thermal receipts to PNG images using Canvas and sends them as photo messages.
   - Includes a **"Test Bot Connection"** tool and 30-second setup guide.
5. **📦 Product Catalog & Barcode Database**:
   - Pre-loaded with common supermarket and tech items with valid EAN-13 & Code-128 barcodes.
   - Full CRUD: Add, edit, delete products, set custom tax rates, prices, and emojis.
   - **Unknown Barcode Quick-Add Modal**: Automatically pops up when an uncataloged item is scanned.
6. **🏷️ Barcode Tester & Printable Label Sheet**:
   - On-screen printable barcode labels so you can test scanning from your phone or webcam right away.
   - Custom Barcode Generator for **Code 128**, **EAN-13**, **UPC-A**, and **QR Code**.
7. **🧾 Receipts History & Audit Trail**:
   - Complete history of all transactions with delivery status (Sent / Pending).
   - 1-click **Resend to Telegram**, **Print Thermal Receipt**, or **Download PNG**.
8. **🔊 Web Audio Feedback**:
   - Synthesizer-generated POS beep on barcode scan and confirmation chime on Telegram delivery.

---

## 🚀 How to Run

1. Navigate to the project directory:
   ```bash
   cd /home/aryan/barcode-scanner-receipt
   ```

2. Start the server:
   ```bash
   npm start
   ```
   Or with live reload:
   ```bash
   npm run dev
   ```

3. Open your browser:
   ```
   http://localhost:3000
   ```

---

## 🤖 30-Second Telegram Setup Guide

To receive receipts on Telegram:

1. **Get Bot Token**:
   - Open Telegram, search for `@BotFather`, and send `/newbot`.
   - Choose a bot name and username (e.g. `MyReceiptBot`).
   - Copy the HTTP API token (e.g. `123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ`).

2. **Get your Chat ID**:
   - Search for your new bot in Telegram and tap **Start** (`/start`).
   - Search for `@userinfobot` or `@RawDataBot` in Telegram, send any message, and copy your numeric `Id` (e.g. `987654321`).

3. **Configure ScanBill**:
   - In ScanBill, go to the **⚙️ Telegram & Store Setup** tab.
   - Paste your **Bot Token** and **Chat ID**.
   - Click **🧪 Test Bot Connection** to verify.
   - You're all set! Every barcode you scan will now send a receipt directly to your Telegram chat.
