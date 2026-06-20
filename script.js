/**
 * QR Code Generator — script.js
 * Author : Galib Khan
 * Stack  : Vanilla ES6+ JavaScript, QRCode.js
 * No backend required. Works locally and after Vercel deployment.
 */

'use strict';

/* ═══════════════════════════════════════════════
   DOM REFERENCES
═══════════════════════════════════════════════ */
const qrInput      = document.getElementById('qrInput');
const generateBtn  = document.getElementById('generateBtn');
const clearBtn     = document.getElementById('clearBtn');
const downloadBtn  = document.getElementById('downloadBtn');
const copyBtn      = document.getElementById('copyBtn');
const errorMsg     = document.getElementById('errorMsg');
const qrWrapper    = document.getElementById('qrWrapper');
const qrCode       = document.getElementById('qrCode');
const qrPlaceholder= document.getElementById('qrPlaceholder');
const themeToggle  = document.getElementById('themeToggle');
const themeIcon    = document.getElementById('themeIcon');
const sizeSelect   = document.getElementById('sizeSelect');
const fgColor      = document.getElementById('fgColor');
const bgColor      = document.getElementById('bgColor');

/* ═══════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════ */
let qrInstance  = null;   // holds the QRCode object
let autoTimer   = null;   // debounce timer for auto-generation
let isDark      = false;  // current theme state

/* ═══════════════════════════════════════════════
   QR CODE GENERATION
═══════════════════════════════════════════════ */

/**
 * Clears the previous QR canvas/image from the DOM
 * and destroys the old QRCode instance.
 */
function clearQrDom() {
  if (qrInstance) {
    qrInstance.clear();
    qrInstance = null;
  }
  qrCode.innerHTML = '';
}

/**
 * Generates (or regenerates) the QR code for the current input.
 * Handles validation, renders the QR, and shows the download button.
 */
function generateQR() {
  const text = qrInput.value.trim();

  // ── Validation ─────────────────────────────
  if (!text) {
    showError(true);
    hideQr();
    return;
  }
  showError(false);

  // ── Read options ───────────────────────────
  const size = parseInt(sizeSelect.value, 10) || 256;
  const dark = fgColor.value;
  const light = bgColor.value;

  // ── Clear previous output ──────────────────
  clearQrDom();
  hideQr();

  // ── Create new QR instance ─────────────────
  try {
    qrInstance = new QRCode(qrCode, {
      text,
      width:           size,
      height:          size,
      colorDark:       dark,
      colorLight:      light,
      correctLevel:    QRCode.CorrectLevel.H, // highest error correction
    });
  } catch (err) {
    console.error('QRCode generation failed:', err);
    showError(true, 'Could not generate QR code. Try shorter input.');
    return;
  }

  // ── Reveal output ──────────────────────────
  // QRCode.js renders asynchronously for the image fallback,
  // so we wait one tick to ensure the element is ready.
  requestAnimationFrame(() => {
    showQr();
  });
}

/* ═══════════════════════════════════════════════
   UI HELPERS
═══════════════════════════════════════════════ */

/** Show or hide the error message */
function showError(show, customMsg) {
  if (show) {
    errorMsg.textContent = customMsg || '⚠️ Please enter some content to generate a QR code.';
    errorMsg.hidden = false;
  } else {
    errorMsg.hidden = true;
  }
}

/** Show the QR wrapper and download button */
function showQr() {
  qrWrapper.classList.add('visible');
  qrPlaceholder.hidden = true;
  downloadBtn.hidden = false;
}

/** Hide the QR wrapper and download button */
function hideQr() {
  qrWrapper.classList.remove('visible');
  qrPlaceholder.hidden = false;
  downloadBtn.hidden = true;
}

/* ═══════════════════════════════════════════════
   DOWNLOAD AS PNG
═══════════════════════════════════════════════ */

/**
 * Finds the canvas (or img) rendered by QRCode.js and
 * triggers a browser download as a PNG file.
 */
function downloadQR() {
  // QRCode.js renders a <canvas> in modern browsers, <img> as fallback
  const canvas = qrCode.querySelector('canvas');
  const img    = qrCode.querySelector('img');

  if (canvas) {
    const link = document.createElement('a');
    link.download = 'qrcode.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  } else if (img) {
    // For <img> fallback, create a canvas to trigger download
    const tempCanvas = document.createElement('canvas');
    const size = parseInt(sizeSelect.value, 10) || 256;
    tempCanvas.width  = size;
    tempCanvas.height = size;
    const ctx = tempCanvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const link = document.createElement('a');
    link.download = 'qrcode.png';
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
  }
}

/* ═══════════════════════════════════════════════
   CLEAR
═══════════════════════════════════════════════ */

/** Resets the input and removes the QR code from the page */
function clearAll() {
  qrInput.value = '';
  clearQrDom();
  hideQr();
  showError(false);
  qrInput.focus();
}

/* ═══════════════════════════════════════════════
   AUTO-GENERATE (DEBOUNCED)
═══════════════════════════════════════════════ */

/**
 * Automatically re-generates the QR code while the user types,
 * with a 500ms debounce to avoid excessive renders.
 */
function scheduleAutoGenerate() {
  clearTimeout(autoTimer);
  const text = qrInput.value.trim();

  if (!text) {
    // Show error only if they've started then deleted everything
    showError(false);
    hideQr();
    return;
  }

  autoTimer = setTimeout(generateQR, 500);
}

/* ═══════════════════════════════════════════════
   COPY INPUT TEXT
═══════════════════════════════════════════════ */

async function copyInputText() {
  const text = qrInput.value.trim();
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    const originalHTML = copyBtn.innerHTML;
    copyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Copied!</span>';
    setTimeout(() => { copyBtn.innerHTML = originalHTML; }, 1800);
  } catch (err) {
    console.warn('Clipboard write failed:', err);
  }
}

/* ═══════════════════════════════════════════════
   DARK / LIGHT MODE TOGGLE
═══════════════════════════════════════════════ */

/** Reads the system preference and applies it on first load */
function initTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const saved = localStorage.getItem('qr-theme');
  const theme = saved || (prefersDark ? 'dark' : 'light');
  applyTheme(theme);
}

/** Applies the given theme ('dark' or 'light') */
function applyTheme(theme) {
  isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('qr-theme', theme);
}

/** Toggles between dark and light */
function toggleTheme() {
  applyTheme(isDark ? 'light' : 'dark');
}

/* ═══════════════════════════════════════════════
   EVENT LISTENERS
═══════════════════════════════════════════════ */

// Main actions
generateBtn.addEventListener('click', generateQR);
clearBtn.addEventListener('click', clearAll);
downloadBtn.addEventListener('click', downloadQR);
copyBtn.addEventListener('click', copyInputText);
themeToggle.addEventListener('click', toggleTheme);

// Auto-generate on typing
qrInput.addEventListener('input', scheduleAutoGenerate);

// Regenerate if size or color changes and a QR already exists
sizeSelect.addEventListener('change', () => { if (qrInstance) generateQR(); });
fgColor.addEventListener('input',   () => { if (qrInstance) generateQR(); });
bgColor.addEventListener('input',   () => { if (qrInstance) generateQR(); });

// Allow Enter (without Shift) to trigger generation in the textarea
qrInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    generateQR();
  }
});

/* ═══════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════ */
initTheme();
qrInput.focus();
