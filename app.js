/* ==========================================================================
   Clinic Command OS v3 — US MedSpa Operations & Zero-Payment Booking Engine
   USD-Only · SMS OTP Reservation Lock · Correlated 3-Tier MCP Audit & RBAC
   Zero-build Vanilla JS · LocalStorage + BroadcastChannel (Cloud Firestore + Identity Platform Ready)
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'clinic_command_os_v3_state';
  var SIDEBAR_KEY = 'clinic_command_os_v3_sidebar_collapsed';
  var CHANNEL_NAME = 'clinic_command_os_v3_sync';
  var STATUS_FLOW = ['Pending', 'Confirmed', 'Checked In', 'Completed'];
  var MAX_AUDIT_LOGS = 250;

  var C = window.CLINIC_CONFIG;
  var TIME_SLOTS = C.TIME_SLOTS;
  var DATES = C.buildRollingDates();

  // ---------- Crisp 1.5px Lucide-Style Inline SVG Icons ----------
  var ICONS = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
    chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    calendarPlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="12" y1="14" x2="12" y2="18"/><line x1="10" y1="16" x2="14" y2="16"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>'
  };

  // ---------- Core Formatting, Masking & ID Helpers ----------
  var uidCounter = 1;
  function makeId(prefix) {
    uidCounter += 1;
    return prefix + '-' + Date.now().toString(36) + '-' + uidCounter;
  }

  function makeTraceId() {
    return 'tr_' + Math.random().toString(16).slice(2, 8);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    var clean = String(name || 'CL').replace(/,?\s*(MD|RN|NP|DO|PA-C|DDS)$/i, '').trim();
    var parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'CL';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    var first = parts[0].replace(/^Dr\.$/i, '') ? parts[0][0] : (parts[1] ? parts[1][0] : 'D');
    return (first + parts[parts.length - 1][0]).toUpperCase();
  }

  function fmtUsd(val) {
    var num = Number(val) || 0;
    return num === 0 ? 'Complimentary' : '$' + num.toLocaleString('en-US');
  }

  function fmtUsdMetric(val) {
    var num = Number(val) || 0;
    return '$' + num.toLocaleString('en-US');
  }

  function nowTime() {
    return new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function nowShort() {
    return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  function nowGreeting() {
    var h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function maskName(name) {
    return String(name || '').split(/\s+/).map(function (w) {
      if (w.length <= 1) return w;
      return w[0] + '•'.repeat(Math.min(5, w.length - 1));
    }).join(' ');
  }

  function maskPhone(phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 4) return '•••-••••';
    var last4 = digits.slice(-4);
    if (digits.length >= 10) {
      var area = digits.slice(digits.length - 10, digits.length - 7);
      return '+1 (' + area + ') •••-' + last4;
    }
    return '•••-' + last4;
  }

  function parseSlotMinutes(slot) {
    var m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(slot || '').trim());
    if (!m) return 9999;
    var hr = parseInt(m[1], 10) % 12;
    if (m[3].toUpperCase() === 'PM') hr += 12;
    return hr * 60 + parseInt(m[2], 10);
  }

  function shiftSlotLabel(slot, addMinutes) {
    var total = parseSlotMinutes(slot) + (Number(addMinutes) || 0);
    if (total >= 9999) return slot;
    var hr24 = Math.floor(total / 60) % 24;
    var min = total % 60;
    var ampm = hr24 >= 12 ? 'PM' : 'AM';
    var hr12 = hr24 % 12 || 12;
    return hr12 + ':' + (min < 10 ? '0' + min : String(min)) + ' ' + ampm;
  }

  function dateOrder(dateId) {
    var idx = DATES.findIndex(function (d) { return d.id === dateId; });
    return idx === -1 ? 99 : idx;
  }

  function getDateMeta(dateId) {
    return DATES.find(function (d) { return d.id === dateId; }) || DATES[0];
  }

  function formatHoldCountdown(mins) {
    if (mins == null || mins <= 0) return 'Expired';
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    return h > 0 ? h + 'h ' + (m < 10 ? '0' + m : m) + 'm' : m + 'm';
  }

  function copyText(text, successMsg) {
    function done() { showToast(successMsg || 'Copied to clipboard'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    var previousFocus = document.activeElement;
    var ta = null;
    try {
      ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      if (cb) cb();
    } catch (_e) {
      showToast('Copy failed — select text manually');
    } finally {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus({ preventScroll: true });
      }
    }
  }

  function triggerDownload(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // ---------- Real Zero-Dependency ISO/IEC 18004 SVG QR Code Encoder (Byte Mode, EC Level M, v1–v6) ----------
  var QR_EC_M_SPEC = {
    1: { total: 26, data: 16, ecPerBlock: 10, blocks: [16], align: [] },
    2: { total: 44, data: 28, ecPerBlock: 16, blocks: [28], align: [6, 18] },
    3: { total: 70, data: 44, ecPerBlock: 26, blocks: [44], align: [6, 22] },
    4: { total: 100, data: 64, ecPerBlock: 18, blocks: [32, 32], align: [6, 26] },
    5: { total: 134, data: 86, ecPerBlock: 24, blocks: [43, 43], align: [6, 30] },
    6: { total: 172, data: 108, ecPerBlock: 16, blocks: [27, 27, 27, 27], align: [6, 34] }
  };

  var GF_EXP = new Array(512);
  var GF_LOG = new Array(256);
  (function initGf256() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1).fill(0);
      var factor = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEc(dataBytes, ecLen) {
    var gen = rsGeneratorPoly(ecLen);
    var res = dataBytes.concat(new Array(ecLen).fill(0));
    for (var i = 0; i < dataBytes.length; i++) {
      var coef = res[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(dataBytes.length);
  }

  function encodeQrFormatBits(ecLevelBits, maskPattern) {
    var data = (ecLevelBits << 3) | maskPattern;
    var rem = data << 10;
    var poly = 0x537;
    for (var i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= poly << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) out.push(code);
      else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      else out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
    return out;
  }

  function generateQrMatrix(text) {
    var bytes = utf8Bytes(String(text || 'https://book.luminamedspa.com/austin'));
    var version = 1;
    while (version <= 6 && bytes.length + 2 > QR_EC_M_SPEC[version].data) version += 1;
    if (version > 6) {
      bytes = bytes.slice(0, QR_EC_M_SPEC[6].data - 2);
      version = 6;
    }
    var spec = QR_EC_M_SPEC[version];

    // Bit stream: Byte mode (0100) + 8-bit length (valid for v1..v9) + data bytes + terminator + pad
    var bits = [];
    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    bytes.forEach(function (b) { pushBits(b, 8); });
    var maxBits = spec.data * 8;
    for (var t = 0; t < 4 && bits.length < maxBits; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    var codewords = [];
    for (var p = 0; p < bits.length; p += 8) {
      var byteVal = 0;
      for (var k = 0; k < 8; k++) byteVal = (byteVal << 1) | bits[p + k];
      codewords.push(byteVal);
    }
    var pads = [0xec, 0x11];
    var pi = 0;
    while (codewords.length < spec.data) {
      codewords.push(pads[pi % 2]);
      pi += 1;
    }

    // Split into blocks & interleave data + EC codewords
    var dataBlocks = [];
    var ecBlocks = [];
    var offset = 0;
    spec.blocks.forEach(function (len) {
      var blk = codewords.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEc(blk, spec.ecPerBlock));
    });

    var interleaved = [];
    var maxDataLen = Math.max.apply(null, spec.blocks);
    for (var di = 0; di < maxDataLen; di++) {
      dataBlocks.forEach(function (b) { if (di < b.length) interleaved.push(b[di]); });
    }
    for (var ei = 0; ei < spec.ecPerBlock; ei++) {
      ecBlocks.forEach(function (b) { interleaved.push(b[ei]); });
    }

    var finalBits = [];
    interleaved.forEach(function (cw) {
      for (var bi = 7; bi >= 0; bi--) finalBits.push((cw >>> bi) & 1);
    });

    var n = version * 4 + 17;
    var mat = [];
    var isFunc = [];
    for (var r = 0; r < n; r++) {
      mat.push(new Array(n).fill(false));
      isFunc.push(new Array(n).fill(false));
    }

    function setMod(row, col, dark, fn) {
      if (row < 0 || row >= n || col < 0 || col >= n) return;
      mat[row][col] = Boolean(dark);
      if (fn) isFunc[row][col] = true;
    }

    // Finder patterns + mandatory 1-module white separators
    function placeFinder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) {
        for (var dc = -1; dc <= 7; dc++) {
          var r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          var inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          var dark = inBox && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setMod(r, c, dark, true);
        }
      }
    }
    placeFinder(0, 0);
    placeFinder(0, n - 7);
    placeFinder(n - 7, 0);

    // Alignment patterns
    if (spec.align.length) {
      spec.align.forEach(function (ar) {
        spec.align.forEach(function (ac) {
          if (isFunc[ar][ac]) return;
          for (var dr = -2; dr <= 2; dr++) {
            for (var dc = -2; dc <= 2; dc++) {
              var dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setMod(ar + dr, ac + dc, dark, true);
            }
          }
        });
      });
    }

    // Timing patterns
    for (var i = 8; i < n - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // Dark module & reserve format info areas
    setMod(n - 8, 8, true, true);
    for (var fi = 0; fi < 9; fi++) {
      if (fi !== 6) {
        isFunc[8][fi] = true;
        isFunc[fi][8] = true;
      }
    }
    for (var fj = 0; fj < 8; fj++) {
      isFunc[8][n - 1 - fj] = true;
      isFunc[n - 1 - fj][8] = true;
    }

    // Zig-zag data placement
    var bitIdx = 0;
    var up = true;
    for (var col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col -= 1;
      for (var rowStep = 0; rowStep < n; rowStep++) {
        var row = up ? (n - 1 - rowStep) : rowStep;
        for (var dx = 0; dx < 2; dx++) {
          var cc = col - dx;
          if (isFunc[row][cc]) continue;
          var val = bitIdx < finalBits.length ? finalBits[bitIdx] === 1 : false;
          bitIdx += 1;
          // Mask pattern 0: (row + col) % 2 === 0
          if ((row + cc) % 2 === 0) val = !val;
          mat[row][cc] = val;
        }
      }
      up = !up;
    }

    // Write BCH Format Info for EC level M (00) + Mask 0 (000)
    var fmt = encodeQrFormatBits(0, 0);
    for (var b = 0; b <= 5; b++) setMod(8, b, ((fmt >>> b) & 1) === 1, true);
    setMod(8, 7, ((fmt >>> 6) & 1) === 1, true);
    setMod(8, 8, ((fmt >>> 7) & 1) === 1, true);
    setMod(7, 8, ((fmt >>> 8) & 1) === 1, true);
    for (var b2 = 9; b2 < 15; b2++) setMod(14 - b2, 8, ((fmt >>> b2) & 1) === 1, true);

    for (var c1 = 0; c1 < 8; c1++) setMod(8, n - 1 - c1, ((fmt >>> c1) & 1) === 1, true);
    for (var r1 = 0; r1 < 7; r1++) setMod(n - 7 + r1, 8, ((fmt >>> (8 + r1)) & 1) === 1, true);

    return { modules: mat, size: n, version: version };
  }

  function generateRealQrSvg(text, pxSize) {
    var qr = generateQrMatrix(text);
    var quiet = 4;
    var total = qr.size + quiet * 2;
    var s = pxSize || 168;
    var paths = [];
    for (var r = 0; r < qr.size; r++) {
      for (var c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          paths.push('M' + (c + quiet) + ',' + (r + quiet) + 'h1v1h-1z');
        }
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges" role="img" aria-label="Scannable booking QR code">' +
      '<rect width="' + total + '" height="' + total + '" fill="#FFFFFF"/>' +
      '<path d="' + paths.join('') + '" fill="#16181A"/>' +
      '</svg>';
  }

  function buildPrintableStandeeSvg(cfg, url) {
    var qr = generateQrMatrix(url);
    var quiet = 4;
    var totalMod = qr.size + quiet * 2;
    var paths = [];
    for (var r = 0; r < qr.size; r++) {
      for (var c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) paths.push('M' + (c + quiet) + ',' + (r + quiet) + 'h1v1h-1z');
      }
    }
    var qrRenderSize = 220;
    var qrX = 90;
    var qrY = 175;
    var scale = qrRenderSize / totalMod;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 400 560">' +
      '<rect width="400" height="560" rx="18" fill="#FAFAF8" stroke="#E7E5DF" stroke-width="2"/>' +
      '<rect x="176" y="42" width="48" height="48" rx="10" fill="#14534B"/>' +
      '<text x="200" y="73" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="20" font-weight="700">' + esc(initials(cfg.clinicName)) + '</text>' +
      '<text x="200" y="124" text-anchor="middle" fill="#16181A" font-family="Georgia, serif" font-size="24">' + esc(cfg.clinicName) + '</text>' +
      '<text x="200" y="148" text-anchor="middle" fill="#5E646C" font-family="Inter, sans-serif" font-size="12.5">' + esc(cfg.branch) + '</text>' +
      '<rect x="80" y="165" width="240" height="240" rx="12" fill="#FFFFFF" stroke="#E7E5DF"/>' +
      '<g transform="translate(' + qrX + ',' + qrY + ') scale(' + scale.toFixed(4) + ')">' +
        '<path d="' + paths.join('') + '" fill="#16181A"/>' +
      '</g>' +
      '<text x="200" y="446" text-anchor="middle" fill="#14534B" font-family="Inter, sans-serif" font-size="16" font-weight="600">Scan to Book in 30 Seconds</text>' +
      '<text x="200" y="472" text-anchor="middle" fill="#464B52" font-family="Inter, sans-serif" font-size="12">Pay in-clinic after your visit · Instant SMS confirmation</text>' +
      '<text x="200" y="514" text-anchor="middle" fill="#5E646C" font-family="monospace" font-size="11">' + esc(url) + '</text>' +
      '</svg>';
  }

  // ---------- Real RFC 5545 .ics Calendar File Generator ----------
  function downloadBookingIcs(receipt, cfg) {
    var dMeta = getDateMeta(receipt.date);
    var datePart = dMeta.isoDate.replace(/-/g, '');
    var startMin = parseSlotMinutes(receipt.timeSlot);
    var endMin = startMin + (receipt.durationMin || 45);
    function hhmm(m) {
      var h = Math.floor(m / 60) % 24;
      var mm = m % 60;
      return (h < 10 ? '0' : '') + h + (mm < 10 ? '0' : '') + mm + '00';
    }
    var uid = receipt.code + '@' + (cfg.domain.split('/')[0] || 'luminamedspa.com');
    var stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    var safeDesc = [
      'Appointment Code: ' + receipt.code,
      'Provider: ' + receipt.providerName + ' (' + receipt.resource + ')',
      'Estimated Fee: ' + fmtUsd(receipt.priceUsd) + ' (payable at clinic)',
      'Prep: ' + cfg.prepNote,
      'Free reschedule up to ' + engine.state.reservationPolicy.freeRescheduleHours + 'h prior.'
    ].join('\\n');

    var ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Clinic Command OS//Booking Portal//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:' + uid,
      'DTSTAMP:' + stamp,
      'DTSTART:' + datePart + 'T' + hhmm(startMin),
      'DTEND:' + datePart + 'T' + hhmm(endMin),
      'SUMMARY:' + receipt.serviceName + ' — ' + cfg.clinicName,
      'LOCATION:' + cfg.clinicName + ', ' + cfg.branch,
      'DESCRIPTION:' + safeDesc,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'TRIGGER:-PT24H',
      'ACTION:DISPLAY',
      'DESCRIPTION:Reminder: ' + receipt.serviceName + ' tomorrow at ' + receipt.timeSlot,
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER:-PT2H',
      'ACTION:DISPLAY',
      'DESCRIPTION:Reminder: ' + receipt.serviceName + ' in 2 hours (' + receipt.timeSlot + ')',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    triggerDownload(cfg.clinicName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + receipt.code + '.ics', ics, 'text/calendar;charset=utf-8');
    showToast('Downloaded calendar invite (' + receipt.code + '.ics)');
  }

  // ---------- Silent White-Label URL Configuration ----------
  function slugifyTenant(str) {
    var s = String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return s || 'wl';
  }

  function parseBootUrlConfig() {
    var params = new URLSearchParams(window.location.search);
    var wlRaw = (params.get('whiteLabel') || '').toLowerCase();
    var accentRaw = (params.get('accent') || '').trim();
    var accentHex = /^#?[0-9a-fA-F]{6}$/.test(accentRaw)
      ? (accentRaw.charAt(0) === '#' ? accentRaw : '#' + accentRaw).toUpperCase()
      : null;
    return {
      whiteLabel: wlRaw === '1' || wlRaw === 'true',
      clinic: (params.get('clinic') || '').trim().slice(0, 80),
      branch: (params.get('branch') || '').trim().slice(0, 80),
      domain: (params.get('domain') || '').trim().replace(/^https?:\/\//, '').slice(0, 120),
      staff: (params.get('staff') || '').trim().slice(0, 80),
      brand: (params.get('brand') || '').trim().slice(0, 60),
      accent: accentHex,
      view: (params.get('view') || '').trim().toLowerCase()
    };
  }

  var BOOT_URL = parseBootUrlConfig();
  if (BOOT_URL.accent) {
    document.documentElement.style.setProperty('--accent-primary', BOOT_URL.accent);
  }
  var ACTIVE_SCOPE_SLUG = BOOT_URL.clinic
    ? slugifyTenant(BOOT_URL.clinic)
    : (BOOT_URL.whiteLabel ? 'wl' : '');
  var ACTIVE_STORAGE_KEY = ACTIVE_SCOPE_SLUG ? (STORAGE_KEY + ':' + ACTIVE_SCOPE_SLUG) : STORAGE_KEY;
  var ACTIVE_CHANNEL_NAME = ACTIVE_SCOPE_SLUG ? (CHANNEL_NAME + ':' + ACTIVE_SCOPE_SLUG) : CHANNEL_NAME;

  // ---------- ClinicSyncEngine v3 ----------
  function ClinicSyncEngine(onChange) {
    this.onChange = onChange;
    this.channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(ACTIVE_CHANNEL_NAME) : null;
    this.state = this.initState();

    if (this.channel) {
      var self = this;
      this.channel.onmessage = function (e) {
        if (e.data && e.data.type === 'STATE_V3') {
          self.state = e.data.payload;
          self.onChange('Synced live from another window');
        }
      };
    }
  }

  ClinicSyncEngine.prototype.initState = function () {
    var state = null;
    try {
      var saved = localStorage.getItem(ACTIVE_STORAGE_KEY);
      if (saved) {
        var parsed = JSON.parse(saved);
        if (parsed && parsed.schemaVersion === 3 && parsed.config && Array.isArray(parsed.bookings)) {
          state = parsed;
        }
      }
    } catch (_e) {
      // ignore storage errors
    }
    if (!state) state = C.createInitialClinicState();

    // Silent white-label URL overrides (zero demo UI chrome)
    if (BOOT_URL.clinic) {
      var slug = slugifyTenant(BOOT_URL.clinic);
      state.config.clinicName = BOOT_URL.clinic;
      state.config.tenantId = slug + '-01';
      if (!BOOT_URL.domain) {
        state.config.domain = 'book.' + slug.replace(/-/g, '') + '.com';
      }
    }
    if (BOOT_URL.branch) state.config.branch = BOOT_URL.branch;
    if (BOOT_URL.domain) state.config.domain = BOOT_URL.domain;
    if (BOOT_URL.staff) {
      state.config.staffName = BOOT_URL.staff;
      state.config.staffInitials = initials(BOOT_URL.staff);
    }
    if (BOOT_URL.whiteLabel) {
      state.config.whiteLabel = true;
      state.config.brandLabel = BOOT_URL.brand || 'Operations Hub';
    } else if (BOOT_URL.brand) {
      state.config.brandLabel = BOOT_URL.brand;
    }
    return state;
  };

  ClinicSyncEngine.prototype.commit = function (toastMsg) {
    try {
      localStorage.setItem(ACTIVE_STORAGE_KEY, JSON.stringify(this.state));
    } catch (_e) {
      // ignore storage errors
    }
    if (this.channel) {
      this.channel.postMessage({ type: 'STATE_V3', payload: this.state });
    }
    this.onChange(toastMsg);
  };

  ClinicSyncEngine.prototype.activeActor = function () {
    var cfg = this.state.config;
    if (cfg.role === 'Owner') {
      return { name: cfg.staffName, initials: cfg.staffInitials, role: 'Owner' };
    }
    return { name: cfg.frontDeskName, initials: cfg.frontDeskInitials, role: 'Front Desk' };
  };

  ClinicSyncEngine.prototype.isOwner = function () {
    return this.state.config.role === 'Owner';
  };

  ClinicSyncEngine.prototype.requireOwner = function (actionLabel) {
    if (this.isOwner()) return true;
    var actor = this.activeActor();
    this.pushLog({
      status: 'DENIED',
      tier: 'RBAC · POLICY',
      toolName: 'rbac.enforce_owner_scope',
      decisionCode: 'DENY_RBAC',
      action: 'Blocked Restricted Action — ' + actionLabel,
      target: actor.name + ' (Front Desk) attempted owner-only operation',
      payload: { attempted_action: actionLabel, role: actor.role, required_role: 'Owner', outcome: 'BLOCKED_403' },
      latencyMs: 18
    });
    this.commit('Owner / Medical Director role required for: ' + actionLabel);
    return false;
  };

  ClinicSyncEngine.prototype.pushLog = function (opts) {
    var actor = this.activeActor();
    var entry = {
      id: makeId('ev'),
      traceId: opts.traceId || makeTraceId(),
      timestampIso: new Date().toISOString(),
      time: nowTime(),
      tenantId: this.state.config.tenantId,
      actor: opts.actor || actor.name,
      actorRole: opts.actorRole || actor.role,
      toolName: opts.toolName || 'workspace.event',
      tier: opts.tier || 'TIER 3 · AUDIT',
      status: opts.status || 'OK',
      decisionCode: opts.decisionCode || 'ALLOW_AUTO',
      idempotencyKey: opts.idempotencyKey || 'n/a',
      latencyMs: opts.latencyMs || (42 + Math.floor(Math.random() * 140)),
      piiRedacted: true,
      action: opts.action,
      target: opts.target,
      payload: opts.payload || {}
    };
    this.state.logs.unshift(entry);
    if (this.state.logs.length > MAX_AUDIT_LOGS) this.state.logs = this.state.logs.slice(0, MAX_AUDIT_LOGS);
    return entry;
  };

  ClinicSyncEngine.prototype.getPatient = function (id) {
    return this.state.patients.find(function (p) { return p.id === id; }) || null;
  };

  ClinicSyncEngine.prototype.getService = function (id) {
    return this.state.treatments.find(function (t) { return t.id === id; }) || this.state.treatments[0];
  };

  ClinicSyncEngine.prototype.getProvider = function (id) {
    return this.state.providers.find(function (pr) { return pr.id === id; }) || this.state.providers[0];
  };

  ClinicSyncEngine.prototype.getInternalNote = function (patientId) {
    return this.state.internalNotes[patientId] || { text: '', updatedBy: '—', updatedAt: '—' };
  };

  ClinicSyncEngine.prototype.getPatientLtv = function (pt) {
    if (!pt) return 0;
    var self = this;
    var activeSum = this.state.bookings.reduce(function (sum, b) {
      if (b.patientId !== pt.id) return sum;
      if (b.status === 'Cancelled' || b.status === 'No-Show' || b.status === 'Pending') return sum;
      var svc = self.getService(b.serviceId);
      return sum + (svc ? svc.priceUsd : 0);
    }, 0);
    return (pt.baseLtvUsd || 0) + activeSum;
  };

  ClinicSyncEngine.prototype.getPatientShowRate = function (pt) {
    var att = (pt && pt.attendance) || { completed: 0, lateCancels: 0, noShows: 0 };
    var total = att.completed + att.lateCancels + att.noShows;
    if (total === 0) return { pct: null, total: 0, label: 'New Patient', tier: 'muted', atRisk: false };
    var pct = Math.round((att.completed / total) * 100);
    var tier = (att.noShows > 0 || pct < 75) ? 'err' : (att.lateCancels > 0 || pct < 90 ? 'warn' : 'ok');
    var label = pct + '% · ' + att.completed + '/' + total;
    return { pct: pct, total: total, label: label, tier: tier, atRisk: tier !== 'ok' };
  };

  ClinicSyncEngine.prototype.isSlotBooked = function (date, slot, providerId, excludeBookingId) {
    return this.state.bookings.some(function (b) {
      if (excludeBookingId && b.id === excludeBookingId) return false;
      if (b.status === 'Cancelled' || b.status === 'No-Show') return false;
      if (b.date !== date || b.timeSlot !== slot) return false;
      if (providerId && b.providerId !== providerId) return false;
      return true;
    });
  };

  ClinicSyncEngine.prototype.findPatientAtSlot = function (date, slot, providerId) {
    var bk = this.state.bookings.find(function (b) {
      return b.status !== 'Cancelled' && b.status !== 'No-Show' && b.date === date && b.timeSlot === slot && b.providerId === providerId;
    });
    if (!bk) return null;
    var pt = this.getPatient(bk.patientId);
    return pt ? pt.name : bk.code;
  };

  ClinicSyncEngine.prototype.ensurePatient = function (opts) {
    var name = String(opts.name || '').trim();
    var phone = String(opts.phone || '').trim();
    var email = String(opts.email || '').trim();
    var existing = this.state.patients.find(function (p) {
      if (phone && p.phone.replace(/\D/g, '').length >= 7 && p.phone.replace(/\D/g, '') === phone.replace(/\D/g, '')) return true;
      return p.name.toLowerCase() === name.toLowerCase();
    });
    if (existing) return existing;

    var classes = ['av-sage', 'av-slate', 'av-stone', 'av-sand', 'av-moss'];
    var pt = {
      id: makeId('pt'),
      name: name,
      phone: phone || 'Direct Desk',
      email: email || '',
      preferredChannel: opts.preferredChannel || 'SMS',
      avatarCls: classes[this.state.patients.length % classes.length],
      tags: opts.tags ? opts.tags.slice() : ['New Patient'],
      baseLtvUsd: 0,
      consent: Boolean(opts.consent),
      consentTimestamp: opts.consent ? getDateMeta('Today').isoDate + ' ' + nowShort() + ' CST' : null,
      consentSource: opts.consentSource || 'Booking Portal',
      smsOptIn: Boolean(opts.smsOptIn),
      recallDue: false,
      lastVisitDaysAgo: null,
      recallIntervalDays: 45,
      recommendedServiceId: this.state.treatments[0].id,
      recallStatus: 'none',
      pkg: opts.pkg || null,
      attendance: { completed: 0, lateCancels: 0, noShows: 0 }
    };
    this.state.patients.unshift(pt);
    this.state.internalNotes[pt.id] = {
      text: opts.note || 'Created via live booking sync.',
      updatedBy: this.activeActor().name,
      updatedAt: getDateMeta('Today').monthDay
    };
    return pt;
  };

  ClinicSyncEngine.prototype.createBooking = function (opts) {
    var traceId = makeTraceId();
    var seq = this.state.nextSequence;
    var prefix = (this.state.config.clinicName.replace(/[^A-Za-z]/g, '').slice(0, 3) || 'CLN').toUpperCase();
    var proposedIdem = opts.idempotencyKey || ('idem_' + prefix.toLowerCase() + '_' + seq);

    // Real idempotency check
    if (this.state.idempotencyKeys[proposedIdem]) {
      var existingCode = this.state.idempotencyKeys[proposedIdem];
      this.pushLog({
        traceId: traceId,
        status: 'DEDUPED',
        tier: 'IDEMPOTENCY',
        toolName: 'bookings.create_verified',
        decisionCode: 'DEDUP_NOOP',
        idempotencyKey: proposedIdem,
        action: 'Blocked Duplicate Webhook Replay — ' + existingCode,
        target: 'Matching idempotency_key found · 0 duplicate writes created',
        payload: { trace_id: traceId, idempotency_key: proposedIdem, existing_booking: existingCode, action_taken: 'SAFE_NOOP_200', duplicates_created: 0 },
        latencyMs: 36
      });
      if (!opts.silentCommit) this.commit('Duplicate webhook blocked safely (' + existingCode + ')');
      return { duplicate: true, existingCode: existingCode };
    }

    var svc = this.getService(opts.serviceId);
    var prov = this.getProvider(opts.providerId || svc.providerId);

    // Enforce 2-way resource lock conflict check
    if (this.state.automations.gcalTwoWayLock && this.isSlotBooked(opts.date, opts.timeSlot, prov.id)) {
      this.pushLog({
        traceId: traceId,
        status: 'DENIED',
        tier: 'CONFLICT · LOCK',
        toolName: 'calendar.lock_resource',
        decisionCode: 'DENY_CONFLICT',
        idempotencyKey: proposedIdem,
        action: 'Prevented Double-Booking — ' + prov.resource,
        target: opts.date + ' ' + opts.timeSlot + ' already locked by another appointment',
        payload: { trace_id: traceId, provider: prov.name, resource: prov.resource, slot: opts.date + ' ' + opts.timeSlot, outcome: 'CONFLICT_409' },
        latencyMs: 49
      });
      if (!opts.silentCommit) this.commit('Slot conflict: ' + prov.resource + ' at ' + opts.timeSlot + ' is already booked');
      return { conflict: true };
    }

    var pt = opts.patientId ? this.getPatient(opts.patientId) : this.ensurePatient({
      name: opts.patientName,
      phone: opts.phone || opts.contact,
      consent: opts.consentDone !== false,
      smsOptIn: opts.smsOptIn !== false,
      consentSource: opts.source || 'Booking Portal'
    });
    if (!pt) return { error: 'Patient not found' };

    this.state.nextSequence += 1;
    var code = prefix + '-' + seq;
    var otpVerified = opts.otpVerified !== undefined ? Boolean(opts.otpVerified) : true;
    var confirmStage = opts.confirmStage || (otpVerified ? 'sms_confirmed' : 'soft_hold');
    var holdExpiresMin = confirmStage === 'soft_hold' ? (this.state.reservationPolicy.autoReleaseHours * 60) : null;
    var eventId = 'gcal_' + seq.toString(16) + Math.random().toString(16).slice(2, 5);
    var sheetRow = 1040 + this.state.bookings.length + 1;

    var booking = {
      id: 'bk-' + seq,
      code: code,
      patientId: pt.id,
      serviceId: svc.id,
      providerId: prov.id,
      date: opts.date,
      timeSlot: opts.timeSlot,
      status: confirmStage === 'soft_hold' ? 'Pending' : 'Confirmed',
      source: opts.source || 'Portal',
      otpVerified: otpVerified,
      otpRef: opts.otpRef || (otpVerified ? 'OTP-' + (1000 + Math.floor(Math.random() * 8999)) : ''),
      confirmStage: confirmStage,
      holdExpiresMin: holdExpiresMin,
      intakeDone: Boolean(opts.intakeDone !== false),
      consentDone: Boolean(opts.consentDone !== false),
      policyAck: Boolean(opts.policyAck !== false),
      nudgeCount: confirmStage === 'sms_sent' ? 1 : 0,
      lastNudgeAt: confirmStage === 'sms_sent' ? nowShort() : null,
      gcalEventId: eventId,
      sheetRow: sheetRow,
      idempotencyKey: proposedIdem,
      traceId: traceId,
      afterHours: Boolean(opts.afterHours),
      waitlistBackfilled: Boolean(opts.waitlistBackfilled)
    };

    this.state.bookings.unshift(booking);
    this.state.idempotencyKeys[proposedIdem] = code;

    if (booking.source === 'AI Desk') {
      this.state.metrics.aiHandledCount += 1;
    }
    if (booking.source === 'AI Desk' || booking.source === 'Portal') {
      this.state.metrics.adBookedCount = (this.state.metrics.adBookedCount || 18) + 1;
      this.state.metrics.adInquiriesCount = (this.state.metrics.adInquiriesCount || 28) + 1;
    }
    // Clear recall status if patient was due
    if (pt.recallDue) {
      pt.recallStatus = 'rebooked';
      pt.recallDue = false;
    }

    var pMasked = maskName(pt.name);
    var phMasked = maskPhone(pt.phone);

    // Correlated 3-Tier MCP Write -> Verify -> Audit logs
    this.pushLog({
      traceId: traceId,
      actor: opts.source || this.activeActor().name,
      toolName: 'calendar.lock_resource',
      tier: 'TIER 1 · MCP',
      status: 'OK',
      idempotencyKey: proposedIdem,
      action: 'Resource Lock & Sheets Write — ' + code,
      target: 'Locked ' + prov.resource + ' (' + booking.date + ' ' + booking.timeSlot + ') · Row #' + sheetRow,
      payload: { trace_id: traceId, booking_code: code, provider: prov.name, resource_lock: prov.resource, gcal_event_id: eventId, sheet_row: sheetRow, amount_due_today: 0, idempotency_key: proposedIdem },
      latencyMs: 174
    });

    this.pushLog({
      traceId: traceId,
      actor: 'Verification Worker',
      actorRole: 'System',
      toolName: 'mcp.verify_post_write',
      tier: 'TIER 2 · VERIFY',
      status: 'VERIFIED',
      idempotencyKey: proposedIdem,
      action: 'Post-Write Read-Back OK — ' + code,
      target: 'Verified GCal + Sheets schema · consent=true · 0 blank cells',
      payload: { trace_id: traceId, booking_code: code, gcal_event_id: eventId, sheet_row: sheetRow, otp_verified: otpVerified, privacy_consent: booking.consentDone, blank_fields: 0, verification: 'MATCH_VERIFIED' },
      latencyMs: 128
    });

    this.pushLog({
      traceId: traceId,
      actor: 'Audit Ledger',
      actorRole: 'System',
      toolName: 'audit.commit_trace',
      tier: 'TIER 3 · AUDIT',
      status: 'VERIFIED',
      idempotencyKey: proposedIdem,
      action: 'Immutable Audit Commit — ' + code,
      target: 'Trace ' + traceId + ' · PII masked · SMS slot lock',
      payload: { trace_id: traceId, booking_code: code, patient_masked: pMasked, phone_masked: phMasked, confirm_stage: confirmStage, pii_redacted: true },
      latencyMs: 42
    });

    if (!opts.silentCommit) {
      this.commit('Reserved ' + code + ' · ' + pt.name);
    }
    return { booking: booking };
  };

  ClinicSyncEngine.prototype.sendConfirmationNudge = function (bookingId) {
    var b = this.state.bookings.find(function (x) { return x.id === bookingId; });
    if (!b) return;
    var pt = this.getPatient(b.patientId);
    b.nudgeCount = (b.nudgeCount || 0) + 1;
    b.lastNudgeAt = nowShort();
    if (b.confirmStage === 'soft_hold') b.confirmStage = 'sms_sent';
    this.pushLog({
      tier: 'SMS · NUDGE',
      toolName: 'sms.send_2way_confirmation',
      status: 'OK',
      idempotencyKey: b.idempotencyKey,
      action: '2-Way SMS Confirmation Sent — ' + b.code,
      target: 'Nudge #' + b.nudgeCount + ' to ' + maskPhone(pt ? pt.phone : '') + ' (Reply 1 Confirm / 2 Reschedule)',
      payload: { booking_code: b.code, nudge_count: b.nudgeCount, channel: 'Twilio SMS', reply_options: ['1 Confirm', '2 Reschedule'] },
      latencyMs: 96
    });
    this.commit('2-way SMS confirmation sent to ' + (pt ? pt.name : b.code));
  };

  ClinicSyncEngine.prototype.sendAllConfirmations = function () {
    var count = 0;
    this.state.bookings.forEach(function (b) {
      if ((b.status === 'Pending' || b.status === 'Confirmed') && b.confirmStage !== 'sms_confirmed') {
        b.confirmStage = 'sms_sent';
        b.nudgeCount = (b.nudgeCount || 0) + 1;
        b.lastNudgeAt = nowShort();
        count += 1;
      }
    });
    if (count === 0) {
      this.commit('All upcoming sessions are already SMS-confirmed');
      return;
    }
    this.pushLog({
      tier: 'SMS · BATCH',
      toolName: 'sms.batch_confirmation_cadence',
      status: 'OK',
      action: 'Batch 24h SMS Cadence Dispatched (' + count + ')',
      target: 'Twilio 2-way confirm/reschedule sent to unconfirmed holds',
      payload: { recipients: count, cadence_window: '24h', channel: 'Twilio SMS' },
      latencyMs: 162
    });
    this.commit('Sent 2-way SMS confirmation to ' + count + ' unconfirmed session' + (count === 1 ? '' : 's'));
  };

  ClinicSyncEngine.prototype.confirmViaSms = function (bookingId) {
    var b = this.state.bookings.find(function (x) { return x.id === bookingId; });
    if (!b) return;
    b.otpVerified = true;
    b.confirmStage = 'sms_confirmed';
    b.holdExpiresMin = null;
    if (b.status === 'Pending') b.status = 'Confirmed';
    this.pushLog({
      tier: 'SMS · VERIFY',
      toolName: 'sms.verify_2way_confirmation',
      status: 'VERIFIED',
      idempotencyKey: b.idempotencyKey,
      action: 'Patient Replied "1" — Slot Locked (' + b.code + ')',
      target: 'Cleared soft-hold auto-release timer · status Confirmed',
      payload: { booking_code: b.code, reply_token: '1', slot_lock: 'CONFIRMED_ZERO_PAY', auto_release_cleared: true },
      latencyMs: 84
    });
    this.commit(b.code + ' confirmed via 2-way SMS');
  };

  ClinicSyncEngine.prototype.advanceBooking = function (bookingId) {
    var b = this.state.bookings.find(function (x) { return x.id === bookingId; });
    if (!b) return;
    var idx = STATUS_FLOW.indexOf(b.status);
    if (idx < 0 || idx >= STATUS_FLOW.length - 1) return;
    var next = STATUS_FLOW[idx + 1];
    b.status = next;
    // Keep confirmation state consistent when moving Pending -> Confirmed
    if (next === 'Confirmed' && b.confirmStage === 'soft_hold') {
      b.confirmStage = 'sms_confirmed';
      b.holdExpiresMin = null;
    }
    if (next === 'Completed') {
      var pt = this.getPatient(b.patientId);
      if (pt) {
        pt.attendance.completed += 1;
        pt.lastVisitDaysAgo = 0;
      }
    }
    this.pushLog({
      tier: 'TIER 2 · VERIFY',
      toolName: 'bookings.update_status',
      status: 'VERIFIED',
      idempotencyKey: b.idempotencyKey,
      action: 'Status Synced — ' + b.code + ' → ' + next,
      target: 'Updated Google Sheet Bookings Log & attendance ledger',
      payload: { booking_code: b.code, new_status: next, confirm_stage: b.confirmStage, verified: true },
      latencyMs: 112
    });
    this.commit(b.code + ' marked ' + next);
  };

  ClinicSyncEngine.prototype.markNoShow = function (bookingId) {
    var b = this.state.bookings.find(function (x) { return x.id === bookingId; });
    if (!b) return;
    b.status = 'No-Show';
    b.holdExpiresMin = null;
    var pt = this.getPatient(b.patientId);
    if (pt) pt.attendance.noShows += 1;
    this.pushLog({
      tier: 'ATTENDANCE · NOSHOW',
      toolName: 'attendance.mark_no_show',
      status: 'PAUSED',
      idempotencyKey: b.idempotencyKey,
      action: 'Marked No-Show — ' + b.code,
      target: 'Updated reliability score for ' + maskName(pt ? pt.name : '') + ' · 24h SMS enforced next visit',
      payload: { booking_code: b.code, status: 'No-Show', enforce_sms_confirm: true },
      latencyMs: 91
    });
    this.commit(b.code + ' marked No-Show — reliability score updated');
  };

  ClinicSyncEngine.prototype.rescheduleBooking = function (bookingId, newDate, newSlot, newProviderId, opts) {
    opts = opts || {};
    var b = this.state.bookings.find(function (x) { return x.id === bookingId; });
    if (!b) return { error: 'Not found' };
    var prov = this.getProvider(newProviderId || b.providerId);
    if (this.state.automations.gcalTwoWayLock && this.isSlotBooked(newDate, newSlot, prov.id, b.id)) {
      this.commit('Cannot move: ' + prov.resource + ' at ' + newSlot + ' is already occupied');
      return { conflict: true };
    }
    var oldSlot = b.date + ' ' + b.timeSlot;
    b.date = newDate;
    b.timeSlot = newSlot;
    b.providerId = prov.id;
    if (b.status === 'Cancelled' || b.status === 'Pending') b.status = 'Confirmed';
    b.confirmStage = 'sms_confirmed';
    b.holdExpiresMin = null;

    this.pushLog({
      tier: 'TIER 1 · MCP',
      actor: opts.byPatient ? 'Patient Self-Service' : this.activeActor().name,
      actorRole: opts.byPatient ? 'Patient' : this.activeActor().role,
      toolName: 'calendar.reschedule_slot',
      status: 'VERIFIED',
      idempotencyKey: b.idempotencyKey,
      action: (opts.byPatient ? 'Patient Self-Rescheduled — ' : 'Rescheduled — ') + b.code,
      target: oldSlot + ' → ' + newDate + ' ' + newSlot + ' (' + prov.resource + ')',
      payload: { booking_code: b.code, previous: oldSlot, updated: newDate + ' ' + newSlot, resource: prov.resource, fee_charged: 0 },
      latencyMs: 141
    });
    if (!opts.silentCommit) this.commit('Moved ' + b.code + ' to ' + newDate + ' ' + newSlot);
    return { booking: b };
  };

  ClinicSyncEngine.prototype.cancelAndOfferBackfill = function (bookingId, opts) {
    opts = opts || {};
    var b = this.state.bookings.find(function (x) { return x.id === bookingId; });
    if (!b) return null;
    b.status = 'Cancelled';
    b.holdExpiresMin = null;
    var prov = this.getProvider(b.providerId);
    if (opts.lateCancel) {
      var pt = this.getPatient(b.patientId);
      if (pt) pt.attendance.lateCancels += 1;
    }
    ui.freedSlot = {
      date: b.date,
      timeSlot: b.timeSlot,
      providerId: b.providerId,
      resource: prov.resource,
      freedFromCode: b.code
    };
    this.pushLog({
      tier: 'WAITLIST · TRIGGER',
      actor: opts.byPatient ? 'Patient Self-Service' : this.activeActor().name,
      actorRole: opts.byPatient ? 'Patient' : this.activeActor().role,
      toolName: 'waitlist.queue_backfill',
      status: 'OK',
      idempotencyKey: b.idempotencyKey,
      action: (opts.released ? 'Slot Released to Waitlist — ' : 'Slot Freed — ') + b.code,
      target: 'Released ' + prov.resource + ' (' + b.date + ' ' + b.timeSlot + ') for ranked backfill',
      payload: { cancelled_code: b.code, freed_slot: b.date + ' ' + b.timeSlot, resource: prov.resource, auto_backfill: this.state.reservationPolicy.autoWaitlistBackfill },
      latencyMs: 108
    });
    if (!opts.silentCommit) this.commit(b.code + ' released — open slot pinned in Waitlist rail');
    return b;
  };

  ClinicSyncEngine.prototype.sendWaitlistOffer = function (waitlistId) {
    var wl = this.state.waitlist.find(function (w) { return w.id === waitlistId; });
    if (!wl) return;
    var svc = this.getService(wl.serviceId);
    var pt = this.getPatient(wl.patientId);
    var target = ui.freedSlot && !this.isSlotBooked(ui.freedSlot.date, ui.freedSlot.timeSlot, ui.freedSlot.providerId)
      ? ui.freedSlot
      : {
          date: ui.scheduleDate,
          providerId: svc.providerId,
          timeSlot: TIME_SLOTS.find(function (s) { return !this.isSlotBooked(ui.scheduleDate, s, svc.providerId); }, this)
        };
    if (!target.timeSlot) {
      this.commit('No open slot on ' + ui.scheduleDate + ' — pick another day');
      return;
    }
    var key = target.date + '|' + target.providerId + '|' + target.timeSlot;
    this.state.waitlistOffers[key] = {
      waitlistId: wl.id,
      patientName: pt ? pt.name : 'Waitlist Patient',
      serviceName: svc.name,
      expiresMin: 15,
      sentAt: nowShort()
    };
    this.pushLog({
      tier: 'WAITLIST · OFFER',
      toolName: 'waitlist.send_claim_offer',
      status: 'OK',
      action: 'Sent 15m Claim Offer — ' + (pt ? pt.name : wl.id),
      target: target.date + ' ' + target.timeSlot + ' via ' + wl.channel + ' (15m soft claim)',
      payload: { waitlist_id: wl.id, slot: target.date + ' ' + target.timeSlot, channel: wl.channel, hold_minutes: 15 },
      latencyMs: 92
    });
    this.commit('Sent 15m SMS claim offer to ' + (pt ? pt.name : 'patient'));
  };

  ClinicSyncEngine.prototype.backfillWaitlist = function (waitlistId) {
    var idx = this.state.waitlist.findIndex(function (w) { return w.id === waitlistId; });
    if (idx === -1) return;
    var wl = this.state.waitlist[idx];
    var svc = this.getService(wl.serviceId);
    var pt = this.getPatient(wl.patientId);

    var targetDate = ui.freedSlot ? ui.freedSlot.date : ui.scheduleDate;
    var targetProv = ui.freedSlot ? ui.freedSlot.providerId : svc.providerId;
    var targetSlot = ui.freedSlot && !this.isSlotBooked(targetDate, ui.freedSlot.timeSlot, targetProv)
      ? ui.freedSlot.timeSlot
      : TIME_SLOTS.find(function (s) { return !this.isSlotBooked(targetDate, s, targetProv); }, this);

    if (!targetSlot) {
      this.commit('No open slot available on ' + targetDate + ' — select another date');
      return;
    }

    var res = this.createBooking({
      patientId: pt.id,
      serviceId: svc.id,
      providerId: targetProv,
      date: targetDate,
      timeSlot: targetSlot,
      source: 'Waitlist',
      otpVerified: true,
      confirmStage: 'sms_confirmed',
      intakeDone: true,
      consentDone: true,
      policyAck: true,
      waitlistBackfilled: true,
      silentCommit: true
    });
    if (!res || !res.booking) return;

    // Remove waitlist entry & clear ghost offer + freed banner
    this.state.waitlist.splice(idx, 1);
    delete this.state.waitlistOffers[targetDate + '|' + targetProv + '|' + targetSlot];
    ui.freedSlot = null;
    ui.scheduleDate = targetDate;

    this.pushLog({
      traceId: res.booking.traceId,
      tier: 'WAITLIST · FILLED',
      toolName: 'waitlist.backfill_slot',
      status: 'VERIFIED',
      idempotencyKey: res.booking.idempotencyKey,
      action: 'Waitlist Backfilled — ' + res.booking.code,
      target: pt.name + ' claimed ' + targetDate + ' ' + targetSlot + ' ($' + svc.priceUsd + ' recovered)',
      payload: { recovered_usd: svc.priceUsd, booking_code: res.booking.code, slot: targetDate + ' ' + targetSlot },
      latencyMs: 138
    });
    this.commit('Waitlist backfilled! ' + pt.name + ' booked ' + targetDate + ' ' + targetSlot);
  };

  ClinicSyncEngine.prototype.broadcastDelay = function (providerId, minutes) {
    var affected = this.state.bookings.filter(function (b) {
      if (b.date !== 'Today' || (b.status !== 'Confirmed' && b.status !== 'Pending')) return false;
      return providerId === 'all' || b.providerId === providerId;
    });
    var keys = providerId === 'all' ? this.state.providers.map(function (p) { return p.id; }) : [providerId];
    keys.forEach(function (pid) {
      this.state.providerDelays[pid] = { minutes: minutes, sentAt: nowShort() };
    }, this);
    var scopeName = providerId === 'all' ? 'All Providers' : this.getProvider(providerId).name;
    this.pushLog({
      tier: 'QUEUE · ALERT',
      toolName: 'sms.broadcast_delay_eta',
      status: 'OK',
      action: 'Running +' + minutes + 'm Delay ETA Sent (' + scopeName + ')',
      target: 'Notified ' + affected.length + ' remaining Today patient(s) via Twilio SMS',
      payload: { scope: scopeName, delay_minutes: minutes, recipients: affected.length, channel: 'Twilio SMS' },
      latencyMs: 118
    });
    this.commit('Sent +' + minutes + 'm SMS ETA alert to ' + affected.length + ' patient(s)');
  };

  ClinicSyncEngine.prototype.clearDelay = function (providerId) {
    delete this.state.providerDelays[providerId];
    this.pushLog({
      tier: 'QUEUE · ALERT',
      toolName: 'sms.clear_delay_banner',
      status: 'OK',
      action: 'Cleared Delay Alert — ' + this.getProvider(providerId).name,
      target: 'Schedule resumed normal arrival ETA',
      payload: { provider_id: providerId },
      latencyMs: 42
    });
    this.commit('Cleared delay alert for ' + this.getProvider(providerId).name);
  };

  ClinicSyncEngine.prototype.redeemPackageSession = function (patientId) {
    var pt = this.getPatient(patientId);
    if (!pt || !pt.pkg || pt.pkg.used >= pt.pkg.total) return;
    pt.pkg.used += 1;
    var rem = pt.pkg.total - pt.pkg.used;
    this.pushLog({
      tier: 'LEDGER · PKG',
      toolName: 'packages.redeem_session',
      status: 'VERIFIED',
      action: 'Package Session Redeemed — ' + pt.name,
      target: pt.pkg.name + ' (' + pt.pkg.used + '/' + pt.pkg.total + ' used · ' + rem + ' left)',
      payload: { patient_masked: maskName(pt.name), package: pt.pkg.name, used: pt.pkg.used, remaining: rem },
      latencyMs: 96
    });
    this.commit('Redeemed 1 session for ' + pt.name + ' (' + rem + ' remaining)');
  };

  ClinicSyncEngine.prototype.undoRedeemPackageSession = function (patientId) {
    var pt = this.getPatient(patientId);
    if (!pt || !pt.pkg || pt.pkg.used <= 0) return;
    pt.pkg.used -= 1;
    var rem = pt.pkg.total - pt.pkg.used;
    this.pushLog({
      tier: 'LEDGER · PKG',
      toolName: 'packages.undo_redeem',
      status: 'OK',
      action: 'Package Session Restored (+1) — ' + pt.name,
      target: pt.pkg.name + ' (' + pt.pkg.used + '/' + pt.pkg.total + ' used · ' + rem + ' left)',
      payload: { patient_masked: maskName(pt.name), used: pt.pkg.used, remaining: rem },
      latencyMs: 82
    });
    this.commit('Restored 1 session credit for ' + pt.name);
  };

  ClinicSyncEngine.prototype.assignPackage = function (patientId, pkgName, totalSessions) {
    var pt = this.getPatient(patientId);
    if (!pt) return;
    var total = Math.max(2, Math.min(12, Number(totalSessions) || 4));
    var expDate = new Date();
    expDate.setMonth(expDate.getMonth() + 6);
    var mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][expDate.getMonth()];
    pt.pkg = { name: pkgName, total: total, used: 0, expires: mo + ' ' + expDate.getFullYear() };
    if (pt.tags.indexOf('Package') === -1) pt.tags.push('Package');
    this.pushLog({
      tier: 'LEDGER · PKG',
      toolName: 'packages.enroll_patient',
      status: 'VERIFIED',
      action: 'Enrolled Package — ' + pt.name,
      target: pkgName + ' (' + total + ' sessions · exp ' + pt.pkg.expires + ')',
      payload: { patient_masked: maskName(pt.name), package: pkgName, sessions: total },
      latencyMs: 105
    });
    this.commit('Enrolled ' + pt.name + ' in ' + pkgName);
  };

  ClinicSyncEngine.prototype.saveInternalNote = function (patientId, text) {
    var pt = this.getPatient(patientId);
    if (!pt) return;
    var actor = this.activeActor();
    this.state.internalNotes[patientId] = {
      text: String(text || '').trim(),
      updatedBy: actor.name,
      updatedAt: getDateMeta('Today').monthDay + ' · ' + nowShort()
    };
    this.pushLog({
      tier: 'NOTES · INTERNAL',
      toolName: 'internal_notes.update',
      status: 'VERIFIED',
      action: 'Updated Staff-Only Note — ' + pt.name,
      target: 'Saved inside staff-isolated internal_notes path (hidden from portal)',
      payload: { patient_id: patientId, author: actor.name, zero_spoiler: true },
      latencyMs: 68
    });
    this.commit('Saved internal note for ' + pt.name);
  };

  ClinicSyncEngine.prototype.sendRecallNudge = function (patientId) {
    var pt = this.getPatient(patientId);
    if (!pt) return;
    if (!pt.smsOptIn) {
      this.commit('Skipped: ' + pt.name + ' has not opted in to SMS recall messages');
      return;
    }
    var svc = this.getService(pt.recommendedServiceId);
    pt.recallStatus = 'nudged';
    var th = this.state.threads.find(function (t) { return t.patientId === pt.id; });
    var msgText = 'Hi ' + pt.name.split(' ')[0] + '! It\'s been ' + (pt.lastVisitDaysAgo || 45) + ' days since your last visit. Ready for your next ' + svc.name + '? Tap to pick a slot with instant SMS confirmation — reply anytime!';
    if (th) {
      th.messages.push({ id: makeId('m'), role: 'outbound-ai', time: nowShort(), meta: 'Recall Campaign · Twilio SMS', text: msgText });
      th.updated = 'Just now';
      this.state.threads.splice(this.state.threads.indexOf(th), 1);
      this.state.threads.unshift(th);
    }
    this.pushLog({
      tier: 'RECALL · SMS',
      toolName: 'recall.send_nudge',
      status: 'OK',
      action: 'Recall Nudge Sent — ' + pt.name,
      target: 'Recommended ' + svc.name + ' via ' + maskPhone(pt.phone),
      payload: { patient_masked: maskName(pt.name), service: svc.name, tcpa_sms_opt_in: true },
      latencyMs: 102
    });
    this.commit('Sent recall SMS nudge to ' + pt.name);
  };

  ClinicSyncEngine.prototype.sendRecallCampaign = function () {
    var due = this.state.patients.filter(function (p) { return p.recallDue && p.recallStatus === 'due' && p.smsOptIn; });
    if (!due.length) {
      this.commit('No opted-in patients currently awaiting recall nudge');
      return;
    }
    due.forEach(function (pt) {
      pt.recallStatus = 'nudged';
    });
    this.pushLog({
      tier: 'RECALL · SMS',
      toolName: 'recall.batch_campaign',
      status: 'OK',
      action: 'Batch Recall Campaign Sent (' + due.length + ' patients)',
      target: 'TCPA SMS opt-in verified for all recipients',
      payload: { sent_count: due.length, tcpa_verified: true },
      latencyMs: 158
    });
    this.commit('Sent recall campaign to ' + due.length + ' patient(s)');
  };

  ClinicSyncEngine.prototype.resolveApproval = function (approvalId, approved, note) {
    if (!this.requireOwner('Resolve HITL Approval')) return;
    var idx = this.state.approvals.findIndex(function (a) { return a.id === approvalId; });
    if (idx === -1) return;
    var item = this.state.approvals.splice(idx, 1)[0];
    var actor = this.activeActor();

    // Real downstream state execution
    if (approved) {
      if (item.linkedThreadId) {
        var th = this.state.threads.find(function (t) { return t.id === item.linkedThreadId; });
        if (th) {
          th.escalated = false;
          th.messages.push({
            id: makeId('m'),
            role: 'internal-note',
            time: nowShort(),
            meta: actor.name + ' · RN/MD Sign-Off Recorded',
            text: 'Clinical review approved & signed off.' + (note ? ' Note: ' + note : '')
          });
        }
      }
      if (item.linkedBookingId) {
        var bk = this.state.bookings.find(function (b) { return b.id === item.linkedBookingId; });
        if (bk && bk.confirmStage === 'soft_hold') {
          bk.holdExpiresMin = (bk.holdExpiresMin || 0) + 120;
        }
      }
    }

    this.state.resolvedApprovals.unshift(Object.assign({}, item, {
      decision: approved ? 'APPROVED' : 'REJECTED',
      resolvedBy: actor.name,
      resolvedRole: actor.role,
      resolvedAt: nowShort(),
      note: note || ''
    }));

    this.pushLog({
      tier: 'HITL · POLICY',
      toolName: item.toolName || 'hitl.resolve',
      status: approved ? 'VERIFIED' : 'PAUSED',
      decisionCode: approved ? 'ALLOW_HITL' : 'DENY_HITL',
      action: (approved ? 'Approved: ' : 'Rejected: ') + item.title,
      target: 'Signed off by ' + actor.name + ' (' + actor.role + ')',
      payload: { approval_id: approvalId, decision: approved ? 'APPROVED' : 'REJECTED', actor: actor.name, role: actor.role, linked_thread: item.linkedThreadId, linked_booking: item.linkedBookingId },
      latencyMs: 74
    });
    this.commit((approved ? 'Approved & executed: ' : 'Rejected: ') + item.title);
  };

  ClinicSyncEngine.prototype.clearEscalation = function (threadId) {
    if (!this.requireOwner('Sign Off Clinical Escalation')) return;
    var th = this.state.threads.find(function (t) { return t.id === threadId; });
    if (!th) return;
    var actor = this.activeActor();
    th.escalated = false;
    // Sync linked HITL approval item if open
    var apIdx = this.state.approvals.findIndex(function (a) { return a.linkedThreadId === threadId; });
    if (apIdx !== -1) {
      var ap = this.state.approvals.splice(apIdx, 1)[0];
      this.state.resolvedApprovals.unshift(Object.assign({}, ap, {
        decision: 'APPROVED',
        resolvedBy: actor.name,
        resolvedRole: actor.role,
        resolvedAt: nowShort(),
        note: 'Cleared directly from Inbox escalation banner.'
      }));
    }
    this.pushLog({
      tier: 'GUARDRAIL · RN',
      toolName: 'clinical.clear_escalation',
      status: 'VERIFIED',
      decisionCode: 'ALLOW_HITL',
      action: 'Clinical Escalation Signed Off — ' + th.id,
      target: 'Reviewed & cleared by ' + actor.name,
      payload: { thread_id: th.id, signed_off_by: actor.name, role: actor.role },
      latencyMs: 62
    });
    this.commit('Clinical escalation signed off & synced to Ops');
  };

  ClinicSyncEngine.prototype.toggleKillSwitch = function () {
    if (!this.requireOwner('Toggle Global AI Kill-Switch')) return;
    var next = !this.state.automations.aiKillSwitch;
    this.state.automations.aiKillSwitch = next;
    if (next) {
      this.state.threads.forEach(function (t) { t.mode = 'human'; });
    }
    this.pushLog({
      tier: 'KILLSWITCH',
      toolName: 'governance.global_kill_switch',
      status: next ? 'PAUSED' : 'VERIFIED',
      decisionCode: next ? 'EMERGENCY_PAUSE' : 'ALLOW_AUTO',
      action: next ? 'GLOBAL AI KILL-SWITCH ENGAGED' : 'Autonomous AI Replies Resumed',
      target: next ? 'Paused all autonomous AI writes across Inbox & scheduling' : 'Restored normal guardrail-bounded operation',
      payload: { kill_switch_engaged: next, threads_paused: next ? this.state.threads.length : 0 },
      latencyMs: 28
    });
    this.commit(next ? 'Kill-switch engaged: all AI threads paused' : 'Kill-switch released: AI active under guardrails');
  };

  ClinicSyncEngine.prototype.runLiveVerificationCheck = function () {
    var active = this.state.bookings.filter(function (b) { return b.status !== 'Cancelled' && b.status !== 'No-Show'; });
    var seenSlots = {};
    var conflicts = 0;
    var missingConsent = 0;
    var unverified = 0;
    active.forEach(function (b) {
      var key = b.date + '|' + b.providerId + '|' + b.timeSlot;
      if (seenSlots[key]) conflicts += 1;
      seenSlots[key] = b.code;
      if (!b.consentDone) missingConsent += 1;
      if (!b.otpVerified) unverified += 1;
    });
    var ok = conflicts === 0 && missingConsent === 0;
    this.pushLog({
      tier: 'TIER 2 · VERIFY',
      toolName: 'mcp.full_sync_audit',
      status: ok ? 'VERIFIED' : 'PAUSED',
      action: 'Live 3-Tier Sync Audit (' + active.length + ' active bookings)',
      target: conflicts + ' slot conflicts · ' + missingConsent + ' missing consent · ' + unverified + ' unverified OTP',
      payload: { checked_records: active.length, resource_conflicts: conflicts, missing_consent: missingConsent, unverified_otp: unverified, blank_cells: 0, status: ok ? 'ALL_SYSTEMS_MATCH' : 'ATTENTION_REQUIRED' },
      latencyMs: 136
    });
    this.commit(ok ? 'Audit passed: 0 conflicts, 0 blank cells (' + active.length + ' records)' : 'Audit flagged ' + (conflicts + missingConsent) + ' issue(s)');
  };

  ClinicSyncEngine.prototype.simulateDuplicateWebhook = function () {
    var target = this.state.bookings[0];
    if (!target) {
      this.commit('No booking available to replay');
      return;
    }
    this.createBooking({
      idempotencyKey: target.idempotencyKey,
      patientId: target.patientId,
      serviceId: target.serviceId,
      providerId: target.providerId,
      date: target.date,
      timeSlot: target.timeSlot,
      source: 'Webhook Replay'
    });
  };

  ClinicSyncEngine.prototype.simulateApiRetry = function () {
    var traceId = makeTraceId();
    var target = this.state.bookings[0];
    var code = target ? target.code : 'LUM-1041';
    this.pushLog({
      traceId: traceId,
      tier: 'TIER 1 · RETRY',
      toolName: 'sheets.append_row',
      status: 'RETRY',
      decisionCode: 'BACKOFF_250MS',
      idempotencyKey: target ? target.idempotencyKey : 'idem_retry',
      action: 'Transient 503 Caught — Retrying (' + code + ')',
      target: 'Google Sheets API timeout · exponential backoff attempt 1/3',
      payload: { trace_id: traceId, http_status: 503, attempt: 1, backoff_ms: 250, idempotency_key: target ? target.idempotencyKey : 'idem_retry' },
      latencyMs: 254
    });
    this.pushLog({
      traceId: traceId,
      tier: 'TIER 2 · VERIFY',
      toolName: 'mcp.verify_post_write',
      status: 'VERIFIED',
      decisionCode: 'SELF_HEALED_OK',
      idempotencyKey: target ? target.idempotencyKey : 'idem_retry',
      action: 'Retry Succeeded & Read-Back Verified — ' + code,
      target: 'Attempt 2 committed cleanly · 0 duplicates created',
      payload: { trace_id: traceId, attempt: 2, http_status: 200, duplicates_created: 0, verification: 'MATCH_VERIFIED' },
      latencyMs: 118
    });
    this.commit('Retry resilience check passed (503 → 250ms backoff → VERIFIED)');
  };

  // ---------- UI View State ----------
  var ui = {
    view: 'overview',
    overviewWindow: 'Today', // 'Today' | 'All'
    overviewFilter: 'All',   // 'All' | 'Confirmed' | 'At Risk'
    overviewSearch: '',
    inboxFilter: 'all',      // 'all' | 'human' | 'ai'
    inboxChannel: 'all',     // 'all' | 'IG' | 'SM' | 'MC'
    inboxSearch: '',
    activeThreadId: null,
    composerMode: 'reply',   // 'reply' | 'note'
    mobileThreadOpen: false,
    scheduleDate: 'Today',
    scheduleView: 'grid',    // 'grid' | 'agenda'
    scheduleAtRiskOnly: false,
    scheduleProviderFilter: 'all',
    freedSlot: null,
    patientsFilter: 'all',   // 'all' | 'packages' | 'recall' | 'watch' | 'vip'
    patientsSearch: '',
    patientsSort: 'name',    // 'name' | 'reliability' | 'credits' | 'ltv'
    patientsSortDir: 1,
    portalDevice: 'mobile',  // 'mobile' | 'desktop'
    portalServiceId: null,
    portalDate: 'Tomorrow',
    portalTime: null,
    portalDraftName: '',
    portalDraftPhone: '',
    portalOtpCode: '',
    portalOtpSent: false,
    portalOtpInput: '',
    portalOtpVerified: false,
    portalReadiness: {},
    portalSafetyFlag: false,
    portalPrivacyConsent: false,
    portalPolicyConsent: false,
    portalReceipt: null,
    portalRescheduling: false,
    opsFilter: 'all',        // 'all' | 'write' | 'verify' | 'guard' | 'sms'
    opsStatusFilter: 'all',
    opsSearch: '',
    opsApprovalTab: 'pending', // 'pending' | 'resolved'
    drawer: null,
    drawerLastFocus: null,
    drawerRescheduleOpen: false,
    cmdQuery: '',
    cmdSelectedIdx: 0,
    editingSvcId: null
  };

  var toastTimer = null;
  var engine = new ClinicSyncEngine(function (toastMsg) {
    renderApp();
    if (toastMsg) showToast(toastMsg);
  });

  ui.activeThreadId = engine.state.threads[0] ? engine.state.threads[0].id : null;
  ui.portalServiceId = engine.state.treatments[0].id;

  // Check silent URL ?view=<name>
  var VALID_VIEWS = ['overview', 'inbox', 'schedule', 'patients', 'portal', 'ops', 'settings'];
  if (VALID_VIEWS.indexOf(BOOT_URL.view) !== -1) ui.view = BOOT_URL.view;

  // Restore sidebar collapse state (desktop)
  try {
    if (localStorage.getItem(SIDEBAR_KEY) === '1') {
      document.body.classList.add('sidebar-collapsed');
    }
  } catch (_e) {}

  // ---------- DOM Cache ----------
  var dom = {
    brandMonogram: document.getElementById('brandMonogram'),
    brandName: document.getElementById('brandName'),
    brandBranch: document.getElementById('brandBranch'),
    staffAvatar: document.getElementById('staffAvatar'),
    staffName: document.getElementById('staffName'),
    staffRole: document.getElementById('staffRole'),
    inboxBadge: document.getElementById('inboxBadge'),
    opsStatusDot: document.getElementById('opsStatusDot'),
    syncStatusPill: document.getElementById('syncStatusPill'),
    topbarTitle: document.getElementById('topbarTitle'),
    topbarCrumb: document.getElementById('topbarCrumb'),
    btnCollapseSidebar: document.getElementById('btnCollapseSidebar'),
    btnMobileMenu: document.getElementById('btnMobileMenu'),
    viewStage: document.getElementById('viewStage'),
    drawer: document.getElementById('drawer'),
    drawerTitle: document.getElementById('drawerTitle'),
    drawerSub: document.getElementById('drawerSub'),
    drawerBody: document.getElementById('drawerBody'),
    drawerFoot: document.getElementById('drawerFoot'),
    scrim: document.getElementById('scrim'),
    cmdModal: document.getElementById('cmdModal'),
    cmdInput: document.getElementById('cmdInput'),
    cmdResults: document.getElementById('cmdResults'),
    toast: document.getElementById('toast'),
    navItems: document.querySelectorAll('[data-nav]'),
    mobNavItems: document.querySelectorAll('[data-mob-nav]')
  };

  function showToast(msg) {
    dom.toast.innerHTML = '<span class="dot dot-ok" aria-hidden="true"></span><span>' + esc(msg) + '</span>';
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { dom.toast.hidden = true; }, 3200);
  }

  // ---------- Shared Zero-Payment Lock & Status Badges ----------
  function lockBadgeHtml(b) {
    if (b.status === 'Cancelled' || b.status === 'No-Show') {
      return '<span class="pill pill-muted">Released</span>';
    }
    if (b.confirmStage === 'sms_confirmed') {
      return '<span class="pill pill-ok">SMS Confirmed</span>';
    }
    if (b.confirmStage === 'sms_sent') {
      return '<span class="pill pill-info">OTP OK · 24h SMS Sent</span>';
    }
    var hrs = formatHoldCountdown(b.holdExpiresMin);
    return '<span class="pill pill-warn">Soft Hold · ' + esc(hrs) + '</span>';
  }

  function statusBadgeHtml(status) {
    var map = {
      Confirmed:    { cls: 'pill-ok',    dot: 'dot-ok' },
      Pending:      { cls: 'pill-warn',  dot: 'dot-warn' },
      'Checked In': { cls: 'pill-info',  dot: 'dot-info' },
      Completed:    { cls: 'pill-muted', dot: 'dot-muted' },
      Cancelled:    { cls: 'pill-err',   dot: 'dot-err' },
      'No-Show':    { cls: 'pill-err',   dot: 'dot-err' }
    };
    var m = map[status] || map.Pending;
    return '<span class="pill ' + m.cls + '"><span class="dot ' + m.dot + '" aria-hidden="true"></span>' + esc(status) + '</span>';
  }

  function nextStatusLabel(status) {
    var idx = STATUS_FLOW.indexOf(status);
    if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
    return STATUS_FLOW[idx + 1];
  }

  function logTagCls(status) {
    if (status === 'VERIFIED' || status === 'OK' || status === '200 OK') return 'ok';
    if (status === 'PAUSED' || status === 'RETRY') return 'warn';
    if (status === 'DENIED' || status === 'ERROR') return 'err';
    return 'info';
  }

  // ---------- Shell Chrome Rendering ----------
  function renderChrome() {
    var cfg = engine.state.config;
    var actor = engine.activeActor();
    var killOn = engine.state.automations.aiKillSwitch;

    document.title = cfg.clinicName + ' — ' + (cfg.brandLabel || (cfg.whiteLabel ? 'Operations Hub' : 'Clinic Command OS'));
    dom.brandMonogram.textContent = initials(cfg.clinicName);
    dom.brandName.textContent = cfg.clinicName;
    dom.brandBranch.textContent = cfg.branch;
    dom.staffAvatar.textContent = actor.initials;
    dom.staffName.textContent = actor.name;
    dom.staffRole.innerHTML = '<span class="dot dot-ok" aria-hidden="true"></span>' + esc(actor.role) + ' · Online';

    var escalations = engine.state.threads.filter(function (t) { return t.escalated || t.unread > 0; }).length;
    dom.inboxBadge.textContent = String(escalations);
    dom.inboxBadge.hidden = escalations === 0;

    if (dom.opsStatusDot) dom.opsStatusDot.classList.toggle('paused', killOn);
    if (dom.syncStatusPill) {
      dom.syncStatusPill.classList.toggle('paused', killOn);
      dom.syncStatusPill.innerHTML = killOn
        ? '<span class="dot dot-err" aria-hidden="true"></span><span>AI Paused (Kill-Switch)</span>'
        : '<span class="dot dot-ok" aria-hidden="true"></span><span>2-Way Sync Live</span>';
    }

    var titles = {
      overview: 'Overview',
      inbox: 'Omnichannel Inbox',
      schedule: 'Schedule & Resources',
      patients: 'Patients & Packages',
      portal: 'Booking Portal & QR',
      ops: 'Ops & Governance',
      settings: 'Settings & Policy'
    };
    dom.topbarTitle.textContent = titles[ui.view] || 'Overview';
    dom.topbarCrumb.textContent = DATES[0].weekday + ', ' + DATES[0].monthDay + ' · ' + cfg.branch + ' · SMS Lock ON';

    dom.navItems.forEach(function (el) {
      var active = el.getAttribute('data-nav') === ui.view;
      el.classList.toggle('active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
    dom.mobNavItems.forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-mob-nav') === ui.view);
    });

    dom.viewStage.classList.toggle('no-pad-scroll', ui.view === 'inbox' || ui.view === 'schedule');
    if (dom.btnCollapseSidebar) {
      dom.btnCollapseSidebar.setAttribute('aria-expanded', String(!document.body.classList.contains('sidebar-collapsed')));
    }
  }

  // ---------- VIEW 1: Overview ----------
  function getOverviewFilteredRows() {
    var st = engine.state;
    var rows = st.bookings.filter(function (b) {
      if (ui.overviewWindow === 'Today' && b.date !== 'Today') return false;
      if (ui.overviewFilter === 'Confirmed' && (b.status !== 'Confirmed' && b.status !== 'Checked In' && b.status !== 'Completed')) return false;
      if (ui.overviewFilter === 'At Risk' && (b.confirmStage === 'sms_confirmed' || b.status === 'Cancelled' || b.status === 'No-Show' || b.status === 'Completed')) return false;
      if (ui.overviewSearch) {
        var q = ui.overviewSearch.toLowerCase();
        var pt = engine.getPatient(b.patientId);
        var svc = engine.getService(b.serviceId);
        var prov = engine.getProvider(b.providerId);
        return ((pt ? pt.name : '') + ' ' + b.code + ' ' + svc.name + ' ' + prov.name + ' ' + prov.resource).toLowerCase().indexOf(q) !== -1;
      }
      return true;
    });

    // Strict chronological sort
    rows.sort(function (a, b) {
      var dDiff = dateOrder(a.date) - dateOrder(b.date);
      if (dDiff !== 0) return dDiff;
      return parseSlotMinutes(a.timeSlot) - parseSlotMinutes(b.timeSlot);
    });
    return rows;
  }

  function buildOverviewRowsHtml(rows) {
    if (!rows.length) {
      return '<tr><td colspan="5"><div class="empty-calm">No sessions match this filter. Click <strong>+ New Booking</strong> to schedule a slot.</div></td></tr>';
    }
    return rows.map(function (b) {
      var pt = engine.getPatient(b.patientId);
      var svc = engine.getService(b.serviceId);
      var prov = engine.getProvider(b.providerId);
      var nextSt = nextStatusLabel(b.status);
      var pkgNote = pt && pt.pkg ? ' · Pkg ' + pt.pkg.used + '/' + pt.pkg.total : '';
      var primaryBtn = '';
      if (b.status === 'Pending') {
        primaryBtn = '<button type="button" class="btn btn-xs btn-primary" data-stop-row data-nudge-booking="' + esc(b.id) + '">Send 24h SMS</button>';
      } else if (nextSt) {
        primaryBtn = '<button type="button" class="btn btn-xs btn-primary" data-stop-row data-advance-booking="' + esc(b.id) + '">' + esc(nextSt === 'Checked In' ? 'Check In' : nextSt) + '</button>';
      }

      return (
        '<tr class="clickable" tabindex="0" data-open-booking="' + esc(b.id) + '">' +
          '<td><div class="cell-stack"><span class="cell-primary tabular">' + esc(b.timeSlot) + '</span><span class="cell-secondary">' + esc(b.date + ' · ' + svc.duration) + '</span></div></td>' +
          '<td><div class="patient-cell"><span class="avatar avatar-sm ' + esc(pt ? pt.avatarCls : 'av-sage') + '" aria-hidden="true">' + esc(initials(pt ? pt.name : 'PT')) + '</span><div class="cell-stack"><span class="cell-primary">' + esc(pt ? pt.name : 'Patient') + '</span><span class="cell-secondary">' + esc(b.code + pkgNote) + '</span></div></div></td>' +
          '<td><div class="cell-stack"><span class="cell-primary">' + esc(svc.name) + '</span><span class="cell-secondary">' + esc(prov.name + ' · ' + prov.resource + ' · ' + fmtUsd(svc.priceUsd)) + '</span></div></td>' +
          '<td><div class="cell-stack" style="gap:4px;">' + lockBadgeHtml(b) +
            '<div class="readiness-chips">' +
              '<span class="r-chip ' + (b.otpVerified ? 'done' : 'warn') + '" aria-label="SMS OTP ' + (b.otpVerified ? 'verified' : 'pending') + '">' + (b.otpVerified ? '✓' : '!') + ' OTP</span>' +
              '<span class="r-chip ' + (b.intakeDone ? 'done' : 'warn') + '" aria-label="Intake ' + (b.intakeDone ? 'done' : 'pending') + '">' + (b.intakeDone ? '✓' : '!') + ' Intake</span>' +
              '<span class="r-chip ' + (b.consentDone ? 'done' : 'warn') + '" aria-label="Consent ' + (b.consentDone ? 'signed' : 'pending') + '">' + (b.consentDone ? '✓' : '!') + ' Consent</span>' +
            '</div>' +
          '</div></td>' +
          '<td><div class="row-actions" style="flex-wrap:wrap;">' +
            statusBadgeHtml(b.status) +
            primaryBtn +
          '</div></td>' +
        '</tr>'
      );
    }).join('');
  }

  function renderOverview() {
    var st = engine.state;
    var cfg = st.config;
    var windowBookings = st.bookings.filter(function (b) {
      if (b.status === 'Cancelled' || b.status === 'No-Show') return false;
      return ui.overviewWindow === 'Today' ? b.date === 'Today' : true;
    });

    var confirmedRev = 0;
    var softHoldRev = 0;
    var afterHoursRev = 0;
    var waitlistRev = 0;
    var confirmedCount = 0;
    var verifiedReadyCount = 0;
    var unconfirmedCount = 0;

    windowBookings.forEach(function (b) {
      var svc = engine.getService(b.serviceId);
      var val = svc ? svc.priceUsd : 0;
      if (b.status === 'Pending') {
        softHoldRev += val;
      } else {
        confirmedRev += val;
        confirmedCount += 1;
        if (b.afterHours) afterHoursRev += val;
        if (b.waitlistBackfilled) waitlistRev += val;
      }
      if (b.otpVerified && b.confirmStage === 'sms_confirmed' && b.intakeDone) verifiedReadyCount += 1;
      if (b.confirmStage !== 'sms_confirmed' && (b.status === 'Pending' || b.status === 'Confirmed')) unconfirmedCount += 1;
    });

    var recovered = afterHoursRev + waitlistRev;
    var daysInWindow = ui.overviewWindow === 'Today' ? 1 : DATES.length;
    var totalSlots = st.providers.length * TIME_SLOTS.length * daysInWindow;
    var utilPct = totalSlots ? Math.min(100, Math.round((windowBookings.length / totalSlots) * 100)) : 0;
    var shieldPct = windowBookings.length ? Math.round((verifiedReadyCount / windowBookings.length) * 100) : 100;

    var escalatedThreads = st.threads.filter(function (t) { return t.escalated; });
    var totalInquiries = st.metrics.aiHandledCount + escalatedThreads.length;
    var aiPct = totalInquiries ? Math.round((st.metrics.aiHandledCount / totalInquiries) * 100) : 100;
    var adInquiries = st.metrics.adInquiriesCount || 28;
    var adBooked = st.metrics.adBookedCount || 18;
    var adConvPct = adInquiries ? Math.min(100, Math.round((adBooked / adInquiries) * 100)) : 0;

    // Real dynamic slot revenue bars
    var slotRevs = TIME_SLOTS.map(function (slot) {
      return windowBookings.reduce(function (sum, b) {
        if (b.timeSlot !== slot || b.status === 'Pending') return sum;
        return sum + (engine.getService(b.serviceId).priceUsd || 0);
      }, 0);
    });
    var maxSlotRev = Math.max.apply(null, slotRevs.concat([100]));
    var barsHtml = '<div class="kpi-bars" aria-hidden="true">' + slotRevs.map(function (v) {
      var h = v > 0 ? Math.max(5, Math.round((v / maxSlotRev) * 24)) : 3;
      return '<span class="kpi-bar' + (v > 0 ? ' filled' : '') + '" style="height:' + h + 'px;"></span>';
    }).join('') + '</div>';

    // Deduplicated Needs Attention queue
    var attentionItems = [];
    var seenThreads = {};
    escalatedThreads.forEach(function (th) {
      seenThreads[th.id] = true;
      var pt = engine.getPatient(th.patientId);
      attentionItems.push(
        '<div class="attention-item">' +
          '<div class="attention-head"><span class="cell-primary">' + esc(pt ? pt.name : 'Patient') + '</span><span class="pill pill-warn">Clinical Escalation</span></div>' +
          '<p class="attention-desc">AI paused on ' + esc(th.channel) + ' (' + esc((th.escalationReasons || ['safety check']).join(', ')) + '). RN review requested.</p>' +
          '<div class="flex-row"><button type="button" class="btn btn-xs btn-primary" data-jump-thread="' + esc(th.id) + '">Open in Inbox ' + ICONS.arrowRight + '</button></div>' +
        '</div>'
      );
    });
    st.approvals.forEach(function (ap) {
      if (ap.linkedThreadId && seenThreads[ap.linkedThreadId]) return;
      attentionItems.push(
        '<div class="attention-item">' +
          '<div class="attention-head"><span class="cell-primary">' + esc(ap.risk) + '</span><span class="pill pill-info">HITL Queue</span></div>' +
          '<p class="attention-desc">' + esc(ap.title) + '</p>' +
          '<div class="flex-row"><button type="button" class="btn btn-xs btn-primary" data-approve-hitl="' + esc(ap.id) + '"' + (!engine.isOwner() ? ' disabled title="Owner role required"' : '') + '>' + esc(ap.actionLabel) + '</button><button type="button" class="btn btn-xs" data-reject-hitl="' + esc(ap.id) + '"' + (!engine.isOwner() ? ' disabled' : '') + '>Dismiss</button></div>' +
        '</div>'
      );
    });

    var filteredRows = getOverviewFilteredRows();
    var allWinCount = st.bookings.filter(function (b) { return b.status !== 'Cancelled' && b.status !== 'No-Show' && (ui.overviewWindow === 'Today' ? b.date === 'Today' : true); }).length;
    var confWinCount = st.bookings.filter(function (b) { return (b.status === 'Confirmed' || b.status === 'Checked In' || b.status === 'Completed') && (ui.overviewWindow === 'Today' ? b.date === 'Today' : true); }).length;
    var riskWinCount = st.bookings.filter(function (b) { return b.confirmStage !== 'sms_confirmed' && (b.status === 'Pending' || b.status === 'Confirmed') && (ui.overviewWindow === 'Today' ? b.date === 'Today' : true); }).length;

    var compactFeedHtml = st.logs.slice(0, 4).map(function (log) {
      return (
        '<button type="button" class="feed-row-stacked" data-open-log="' + esc(log.id) + '">' +
          '<div class="feed-row-top"><span class="mono-tag ' + logTagCls(log.status) + '">' + esc(log.status) + '</span><span class="mono" style="font-size:11px;color:var(--ink-tertiary);">' + esc(log.time) + '</span></div>' +
          '<span class="cell-primary cell-wrap" style="font-size:12.5px;">' + esc(log.action) + '</span>' +
          '<span class="cell-secondary cell-wrap" style="font-size:11.5px;">' + esc(log.target) + '</span>' +
        '</button>'
      );
    }).join('');

    var quickWaitlistHtml = st.waitlist.slice(0, 2).map(function (w) {
      var pt = engine.getPatient(w.patientId);
      var svc = engine.getService(w.serviceId);
      return (
        '<div class="attention-item">' +
          '<div class="attention-head"><span class="cell-primary">' + esc(pt ? pt.name : 'Patient') + '</span><span class="pill pill-accent tabular">' + esc(fmtUsd(svc.priceUsd)) + '</span></div>' +
          '<span class="cell-secondary">' + esc(svc.name + ' · ' + w.preferredWindow) + '</span>' +
          '<div><button type="button" class="btn btn-xs btn-primary" data-backfill-wl="' + esc(w.id) + '">1-Tap SMS Fill</button></div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="page-wrap">' +
        '<section class="ops-header-strip">' +
          '<div class="ops-header-copy">' +
            '<h2>' + nowGreeting() + ', ' + esc(engine.activeActor().name) + '</h2>' +
            '<p class="ops-header-summary">' +
              windowBookings.length + ' scheduled (' + ui.overviewWindow.toLowerCase() + ') · ' + confirmedCount + ' confirmed via SMS lock · ' +
              (escalatedThreads.length ? escalatedThreads.length + ' RN escalation' + (escalatedThreads.length === 1 ? '' : 's') + ' open.' : 'Zero clinical escalations.') +
            '</p>' +
          '</div>' +
          '<div class="ops-header-actions">' +
            '<button type="button" class="btn btn-sm" data-open-delay-drawer>' + ICONS.clock + ' Running Late (+15m)</button>' +
            (unconfirmedCount > 0 ? '<button type="button" class="btn btn-sm" data-send-all-reminders>' + ICONS.bell + ' Send 24h Confirmations</button>' : '') +
            '<button type="button" class="btn btn-sm btn-ghost" data-go-view="portal">Booking Portal ' + ICONS.arrowRight + '</button>' +
          '</div>' +
          '<div class="ops-header-bg" aria-hidden="true"><img src="' + esc(cfg.heroImage) + '" alt="" /></div>' +
        '</section>' +

        '<div class="ops-window-bar">' +
          '<div class="segmented" role="group" aria-label="KPI timeframe">' +
            '<button type="button" class="seg-btn' + (ui.overviewWindow === 'Today' ? ' active' : '') + '" data-ov-window="Today">Today</button>' +
            '<button type="button" class="seg-btn' + (ui.overviewWindow === 'All' ? ' active' : '') + '" data-ov-window="All">Next 5 Days</button>' +
          '</div>' +
          '<span class="cell-secondary tabular">' + esc(DATES[0].label + ' · ' + cfg.timezone) + '</span>' +
        '</div>' +

        '<section class="kpi-grid" aria-label="Key performance metrics">' +
          '<article class="kpi-card">' +
            '<div class="kpi-top"><span class="kpi-label">Booked Revenue (' + esc(ui.overviewWindow === 'Today' ? 'Today' : '5-Day') + ')</span><span class="pill pill-ok tabular">' + utilPct + '% util</span></div>' +
            '<div class="kpi-main"><span class="kpi-value">' + esc(fmtUsdMetric(confirmedRev)) + '</span>' + barsHtml + '</div>' +
            '<div class="kpi-foot"><span>' + confirmedCount + ' confirmed' + (softHoldRev ? ' · +' + fmtUsdMetric(softHoldRev) + ' soft hold' : '') + '</span><span class="tabular">' + windowBookings.length + '/' + totalSlots + ' slots</span></div>' +
          '</article>' +

          '<article class="kpi-card">' +
            '<div class="kpi-top"><span class="kpi-label">Recovered Revenue</span><span class="pill pill-accent">After-Hrs + Waitlist</span></div>' +
            '<div class="kpi-main"><span class="kpi-value">' + esc(fmtUsdMetric(recovered)) + '</span></div>' +
            '<div class="kpi-foot"><span class="kpi-delta-ok">' + esc(fmtUsdMetric(afterHoursRev)) + ' after-hrs · ' + esc(fmtUsdMetric(waitlistRev)) + ' waitlist</span><span>$0 extra ad spend</span></div>' +
          '</article>' +

          '<article class="kpi-card">' +
            '<div class="kpi-top"><span class="kpi-label">No-Show Shield</span><span class="pill pill-accent">SMS Lock ON</span></div>' +
            '<div class="kpi-main"><span class="kpi-value">' + shieldPct + '%</span></div>' +
            '<div class="progress-track"><div class="progress-fill' + (shieldPct < 75 ? ' warn' : '') + '" style="width:' + shieldPct + '%"></div></div>' +
            '<div class="kpi-foot">' +
              (unconfirmedCount > 0 ? '<button type="button" class="inline-link-btn" data-send-all-reminders>Run 24h SMS cadence (' + unconfirmedCount + ') &rarr;</button>' : '<span class="kpi-delta-ok">All slots verified</span>') +
              '<span>&lt;6% target</span>' +
            '</div>' +
          '</article>' +

          '<article class="kpi-card">' +
            '<div class="kpi-top"><span class="kpi-label">Ad-to-Booked Rate</span><span class="mono" style="font-size:11px;color:var(--ink-tertiary);">' + st.metrics.avgReplySec + 's reply</span></div>' +
            '<div class="kpi-main"><span class="kpi-value">' + adConvPct + '%</span></div>' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + adConvPct + '%"></div></div>' +
            '<div class="kpi-foot"><span>' + aiPct + '% AI resolved</span><button type="button" class="inline-link-btn" data-go-view="inbox">' + escalatedThreads.length + ' RN escalation' + (escalatedThreads.length === 1 ? '' : 's') + '</button></div>' +
          '</article>' +
        '</section>' +

        '<section class="overview-grid">' +
          '<div class="card">' +
            '<div class="card-header">' +
              '<div><h3 class="card-title">Chair Flow &amp; Reservation Locks</h3><p class="card-sub">Click any row to inspect SMS verification, reschedule, or release to waitlist.</p></div>' +
              '<div class="flex-row">' +
                '<div class="segmented" role="group" aria-label="Filter sessions">' +
                  '<button type="button" class="seg-btn' + (ui.overviewFilter === 'All' ? ' active' : '') + '" data-ov-filter="All">All (' + allWinCount + ')</button>' +
                  '<button type="button" class="seg-btn' + (ui.overviewFilter === 'Confirmed' ? ' active' : '') + '" data-ov-filter="Confirmed">Confirmed (' + confWinCount + ')</button>' +
                  '<button type="button" class="seg-btn' + (ui.overviewFilter === 'At Risk' ? ' active' : '') + '" data-ov-filter="At Risk">At Risk (' + riskWinCount + ')</button>' +
                '</div>' +
                '<label for="ovSearch" class="visually-hidden">Filter sessions</label>' +
                '<input id="ovSearch" type="search" class="input input-sm" style="width:170px;" placeholder="Filter sessions..." value="' + esc(ui.overviewSearch) + '" />' +
              '</div>' +
            '</div>' +
            '<div class="table-scroll" tabindex="0" role="region" aria-label="Upcoming sessions table">' +
              '<table class="data-table overview-table">' +
                '<thead><tr><th scope="col">Time</th><th scope="col">Patient</th><th scope="col">Treatment &amp; Room</th><th scope="col">Lock &amp; Readiness</th><th scope="col" style="text-align:right;">Status &amp; Action</th></tr></thead>' +
                '<tbody id="ovTableBody">' + buildOverviewRowsHtml(filteredRows) + '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +

          '<aside class="pulse-stack">' +
            '<div class="card">' +
              '<div class="card-header"><h3 class="card-title">Needs Attention</h3><span class="pill ' + (attentionItems.length ? 'pill-warn' : 'pill-ok') + '">' + attentionItems.length + ' open</span></div>' +
              '<div class="attention-list">' + (attentionItems.length ? attentionItems.join('') : '<div class="empty-calm">All clear — AI operating within policy guardrails.</div>') + '</div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="card-header"><h3 class="card-title">Waitlist Quick-Fill</h3><button type="button" class="inline-link-btn" data-go-view="schedule">View all (' + st.waitlist.length + ') &rarr;</button></div>' +
              '<div class="attention-list">' + (quickWaitlistHtml || '<div class="empty-calm">Waitlist queue is empty.</div>') + '</div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="card-header"><h3 class="card-title">Verified Sync Stream</h3><button type="button" class="inline-link-btn" data-go-view="ops">Audit log &rarr;</button></div>' +
              '<div class="compact-feed">' + compactFeedHtml + '</div>' +
            '</div>' +
          '</aside>' +
        '</section>' +
      '</div>'
    );
  }

  // ---------- VIEW 2: Omnichannel AI Inbox ----------
  function getInboxFilteredThreads() {
    var st = engine.state;
    return st.threads.filter(function (t) {
      if (ui.inboxFilter === 'human' && !(t.mode === 'human' || t.escalated)) return false;
      if (ui.inboxFilter === 'ai' && !(t.mode === 'ai' && !t.escalated)) return false;
      if (ui.inboxChannel !== 'all' && t.channelCode !== ui.inboxChannel) return false;
      if (ui.inboxSearch) {
        var pt = engine.getPatient(t.patientId);
        var q = ui.inboxSearch.toLowerCase();
        var bodyTxt = t.messages.map(function (m) { return m.text; }).join(' ');
        if (((pt ? pt.name : '') + ' ' + t.channel + ' ' + bodyTxt).toLowerCase().indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function buildThreadQueueHtml(threads, activeId) {
    if (!threads.length) return '<div class="empty-calm">No conversations match this filter.</div>';
    return threads.map(function (t) {
      var pt = engine.getPatient(t.patientId);
      var last = t.messages[t.messages.length - 1];
      var isAct = activeId && t.id === activeId;
      var chCls = t.channelCode === 'IG' ? 'ch-ig' : (t.channelCode === 'MC' ? 'ch-mc' : 'ch-sm');
      return (
        '<button type="button" class="thread-item' + (isAct ? ' active' : '') + '" data-select-thread="' + esc(t.id) + '">' +
          '<div class="avatar-wrap"><span class="avatar avatar-md ' + esc(pt ? pt.avatarCls : 'av-sage') + '" aria-hidden="true">' + esc(initials(pt ? pt.name : 'PT')) + '</span><span class="channel-mini ' + chCls + '">' + esc(t.channelCode) + '</span></div>' +
          '<div class="thread-body">' +
            '<div class="thread-top">' +
              '<span class="thread-name-wrap">' + (t.unread > 0 ? '<span class="unread-dot" aria-label="Unread"></span>' : '') + '<span class="thread-name">' + esc(pt ? pt.name : 'Patient') + '</span></span>' +
              '<span class="thread-time">' + esc(t.updated) + '</span>' +
            '</div>' +
            '<div class="thread-preview">' + esc(last ? last.text : '') + '</div>' +
            '<div class="thread-tags">' +
              (t.escalated
                ? '<span class="pill pill-warn">RN Escalation</span>'
                : (t.mode === 'human' ? '<span class="pill pill-info">Staff Control</span>' : '<span class="pill pill-accent">AI Active</span>')) +
              ((t.escalated || t.mode === 'human') && t.waitMinutes > 0 ? '<span class="sla-pill">' + t.waitMinutes + 'm wait · &lt;15m SLA</span>' : '<span class="cell-secondary">' + esc(t.channel) + '</span>') +
            '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');
  }

  function renderInbox() {
    var st = engine.state;
    var cfg = st.config;
    var filteredThreads = getInboxFilteredThreads();

    var active = filteredThreads.find(function (t) { return t.id === ui.activeThreadId; }) || filteredThreads[0] || null;
    if (active) ui.activeThreadId = active.id;

    var activePt = active ? engine.getPatient(active.patientId) : null;
    var activeNote = activePt ? engine.getInternalNote(activePt.id) : null;
    var allCount = st.threads.length;
    var humanCount = st.threads.filter(function (t) { return t.mode === 'human' || t.escalated; }).length;
    var aiCount = st.threads.filter(function (t) { return t.mode === 'ai' && !t.escalated; }).length;

    var upcomingBk = activePt ? st.bookings.find(function (b) {
      return b.patientId === activePt.id && b.status !== 'Cancelled' && b.status !== 'No-Show' && b.status !== 'Completed';
    }) : null;

    var messagesHtml = active
      ? active.messages.map(function (m) {
          var embedHtml = '';
          if (m.bookingCard) {
            var bc = m.bookingCard;
            var svc = engine.getService(bc.serviceId);
            var prov = engine.getProvider(bc.providerId);
            var isTaken = !bc.confirmedCode && engine.isSlotBooked(bc.date, bc.timeSlot, bc.providerId);
            embedHtml =
              '<div class="embed-card">' +
                '<div class="embed-card-top">' +
                  '<span>Verified Slot Lock</span>' +
                  (bc.confirmedCode
                    ? '<span class="pill pill-ok">Locked · ' + esc(bc.confirmedCode) + '</span>'
                    : (isTaken ? '<span class="pill pill-err">Slot Taken</span>' : '<span class="pill pill-accent">Slot Open</span>')) +
                '</div>' +
                '<div class="embed-card-grid">' +
                  '<div><strong>' + esc(svc.name) + '</strong><br/>' + esc(fmtUsd(svc.priceUsd) + ' · ' + svc.duration + ' · Pay at clinic') + '</div>' +
                  '<div><strong>' + esc(bc.date + ' · ' + bc.timeSlot) + '</strong><br/>' + esc(prov.resource) + '</div>' +
                '</div>' +
                (!bc.confirmedCode
                  ? '<div class="embed-card-actions">' +
                      (!isTaken
                        ? '<button type="button" class="btn btn-xs btn-primary" data-chat-book="' + esc(m.id) + '">Lock Slot &amp; Send 1-Tap SMS</button>'
                        : '<button type="button" class="btn btn-xs" data-offer-alt-slot="' + esc(active.id) + '">Offer Different Time</button>') +
                    '</div>'
                  : '') +
              '</div>';
          }
          var senderLabel = m.role === 'inbound'
            ? (activePt ? activePt.name : 'Patient')
            : (m.role === 'internal-note' ? (m.meta || 'Staff Internal Note') : (m.role === 'outbound-human' ? (m.meta || engine.activeActor().name) : (m.meta || 'AI Concierge')));
          return (
            '<div class="chat-msg ' + esc(m.role) + '">' +
              '<div class="chat-meta"><span>' + esc(senderLabel) + '</span><span>&middot;</span><span>' + esc(m.time) + '</span></div>' +
              '<div class="chat-bubble">' + esc(m.text) + embedHtml + '</div>' +
            '</div>'
          );
        }).join('')
      : '';

    var ctxSvcId = activePt ? (activePt.recommendedServiceId || st.treatments[0].id) : st.treatments[0].id;
    var ctxSvc = engine.getService(ctxSvcId);
    var openTomorrowSlots = TIME_SLOTS.filter(function (s) {
      return !engine.isSlotBooked('Tomorrow', s, ctxSvc.providerId);
    });

    return (
      '<div class="inbox-shell' + (ui.mobileThreadOpen ? ' mobile-thread-open' : '') + '">' +
        '<aside class="inbox-queue">' +
          '<div class="inbox-queue-head">' +
            '<div class="flex-between">' +
              '<span style="font-weight:600;font-size:13.5px;">Conversations (' + filteredThreads.length + ')</span>' +
              '<span class="pill pill-muted">SMS · IG · Calls</span>' +
            '</div>' +
            '<label for="inboxSearch" class="visually-hidden">Search conversations</label>' +
            '<input id="inboxSearch" type="search" class="input input-sm" placeholder="Search threads..." value="' + esc(ui.inboxSearch) + '" />' +
            '<div class="filter-strip" role="group" aria-label="Filter thread status">' +
              '<button type="button" class="chip-filter' + (ui.inboxFilter === 'all' ? ' active' : '') + '" data-inbox-filter="all">All (' + allCount + ')</button>' +
              '<button type="button" class="chip-filter' + (ui.inboxFilter === 'human' ? ' active' : '') + '" data-inbox-filter="human">Needs Human (' + humanCount + ')</button>' +
              '<button type="button" class="chip-filter' + (ui.inboxFilter === 'ai' ? ' active' : '') + '" data-inbox-filter="ai">AI Active (' + aiCount + ')</button>' +
            '</div>' +
            '<div class="filter-strip" role="group" aria-label="Filter channel">' +
              '<button type="button" class="chip-filter' + (ui.inboxChannel === 'all' ? ' active' : '') + '" data-inbox-ch="all">All Channels</button>' +
              '<button type="button" class="chip-filter' + (ui.inboxChannel === 'IG' ? ' active' : '') + '" data-inbox-ch="IG">Instagram</button>' +
              '<button type="button" class="chip-filter' + (ui.inboxChannel === 'SM' ? ' active' : '') + '" data-inbox-ch="SM">SMS</button>' +
              '<button type="button" class="chip-filter' + (ui.inboxChannel === 'MC' ? ' active' : '') + '" data-inbox-ch="MC">Missed Call</button>' +
            '</div>' +
          '</div>' +
          '<div id="inboxThreadList" class="thread-list">' + buildThreadQueueHtml(filteredThreads, active ? active.id : null) + '</div>' +
        '</aside>' +

        '<section class="inbox-stage">' +
          (st.automations.aiKillSwitch
            ? '<div class="killswitch-banner"><span>Global AI Kill-Switch is engaged — all automated replies are paused.</span><button type="button" class="btn btn-xs" data-go-view="ops">Manage in Ops</button></div>'
            : '') +
          (active ? (
            '<div class="stage-header">' +
              '<div class="stage-patient">' +
                '<button type="button" class="icon-btn bordered inbox-back-btn" data-inbox-back aria-label="Back to conversation list">' + ICONS.arrowLeft + '</button>' +
                '<span class="avatar avatar-md ' + esc(activePt ? activePt.avatarCls : 'av-sage') + '" aria-hidden="true">' + esc(initials(activePt ? activePt.name : 'PT')) + '</span>' +
                '<div class="cell-stack"><span class="cell-primary">' + esc(activePt ? activePt.name : 'Patient') + '</span><span class="cell-secondary">' + esc(active.channel + ' · ' + (activePt ? activePt.phone : '')) + '</span></div>' +
              '</div>' +
              '<div class="takeover-cluster">' +
                (activePt ? '<button type="button" class="icon-btn bordered stage-info-btn" data-open-patient="' + esc(activePt.id) + '" aria-label="Open patient profile" title="Patient profile">' + ICONS.user + '</button>' : '') +
                (active.mode === 'ai'
                  ? '<span class="pill pill-ok"><span class="dot dot-ok" aria-hidden="true"></span>AI Active</span><button type="button" class="btn btn-sm" data-toggle-takeover="' + esc(active.id) + '">Take Over Chat</button>'
                  : '<span class="pill pill-warn"><span class="dot dot-warn" aria-hidden="true"></span>Staff Control</span><button type="button" class="btn btn-sm btn-primary" data-toggle-takeover="' + esc(active.id) + '"' + (st.automations.aiKillSwitch ? ' disabled' : '') + '>Hand Back to AI</button>') +
              '</div>' +
            '</div>' +
            (active.escalated
              ? '<div class="guardrail-banner">' +
                  '<span><strong>Clinical Safety Auto-Pause:</strong> Flagged <strong>' + esc((active.escalationReasons || ['medical query']).join(', ')) + '</strong> · Assigned to <strong>' + esc(active.assignedClinician || 'Claire Dizon, RN') + '</strong> (' + active.waitMinutes + 'm wait).</span>' +
                  '<button type="button" class="btn btn-xs btn-primary" data-clear-escalation="' + esc(active.id) + '"' + (!engine.isOwner() ? ' disabled title="Owner / RN sign-off required"' : '') + '>Sign Off &amp; Clear (RN)</button>' +
                '</div>'
              : '') +
            '<div id="msgStream" class="message-stream">' + messagesHtml + '</div>' +
            '<div class="composer-box' + (ui.composerMode === 'note' ? ' note-mode' : '') + '">' +
              '<div class="composer-head">' +
                '<div class="segmented" role="group" aria-label="Composer mode">' +
                  '<button type="button" class="seg-btn' + (ui.composerMode === 'reply' ? ' active' : '') + '" data-comp-mode="reply">Reply via ' + esc(active.channelCode === 'IG' ? 'IG DM' : 'SMS') + '</button>' +
                  '<button type="button" class="seg-btn' + (ui.composerMode === 'note' ? ' active' : '') + '" data-comp-mode="note">Internal Note (Staff Only)</button>' +
                '</div>' +
                '<span class="cell-secondary">' + (ui.composerMode === 'reply' ? 'Enter to send · Shift+Enter newline' : 'Hidden from patient portal &amp; DMs') + '</span>' +
              '</div>' +
              (ui.composerMode === 'reply'
                ? '<div class="macro-strip">' +
                    '<button type="button" class="prompt-chip" data-inbox-offer-slot="' + esc(active.id) + '">+ Offer Open Slot</button>' +
                    '<button type="button" class="prompt-chip" data-macro="Avoid active retinoids 48h prior to laser treatments and arrive 10 min early for numbing.">Pre-Visit Prep</button>' +
                    '<button type="button" class="prompt-chip" data-macro="We are located at Austin Flagship, Suite 402 with complimentary garage validation right beneath the lobby.">Directions &amp; Parking</button>' +
                    '<button type="button" class="prompt-chip" data-macro="Need a different time? You can reschedule penalty-free up to 12 hours before your visit — just reply with a day that works!">Reschedule Link</button>' +
                    '<button type="button" class="prompt-chip" data-macro-escalate="' + esc(active.id) + '">Escalate to RN</button>' +
                  '</div>'
                : '') +
              '<form id="inboxComposerForm" class="composer-form">' +
                '<label for="inboxComposerInput" class="visually-hidden">' + (ui.composerMode === 'reply' ? 'Reply message' : 'Internal staff note') + '</label>' +
                '<textarea id="inboxComposerInput" class="textarea" rows="1" placeholder="' + (ui.composerMode === 'reply' ? 'Reply as ' + esc(engine.activeActor().name) + ' (pauses AI automatically)...' : 'Add a staff-only note (@Claire RN...)') + '"></textarea>' +
                '<button type="submit" class="btn ' + (ui.composerMode === 'note' ? '' : 'btn-primary') + '">' + ICONS.send + (ui.composerMode === 'reply' ? 'Send' : 'Add Note') + '</button>' +
              '</form>' +
            '</div>'
          ) : '<div class="empty-calm">No conversation selected. Adjust your filters above.</div>') +
        '</section>' +

        '<aside class="inbox-context">' +
          (activePt ? (
            '<div class="context-section">' +
              '<span class="context-title">Patient Context</span>' +
              '<div class="patient-cell"><span class="avatar avatar-md ' + esc(activePt.avatarCls) + '" aria-hidden="true">' + esc(initials(activePt.name)) + '</span><div class="cell-stack"><span class="cell-primary">' + esc(activePt.name) + '</span><span class="cell-secondary">' + esc(activePt.phone) + '</span></div></div>' +
              '<div class="flex-row" style="gap:5px;">' +
                '<span class="pill ' + (activePt.smsOptIn ? 'pill-ok' : 'pill-warn') + '">' + (activePt.smsOptIn ? '✓ SMS Opt-In' : '! No SMS Opt-In') + '</span>' +
                '<span class="pill ' + (activePt.consent ? 'pill-ok' : 'pill-warn') + '">' + (activePt.consent ? '✓ Privacy' : '! Pending') + '</span>' +
              '</div>' +
              '<button type="button" class="btn btn-xs" style="align-self:flex-start;" data-open-patient="' + esc(activePt.id) + '">Open Full Profile ' + ICONS.arrowRight + '</button>' +
            '</div>' +
            '<div class="context-section">' +
              '<span class="context-title">Upcoming Appointment</span>' +
              (upcomingBk
                ? '<div class="card card-body" style="padding:10px 11px;display:grid;gap:4px;font-size:12px;">' +
                    '<div class="flex-between"><strong>' + esc(upcomingBk.code) + '</strong>' + lockBadgeHtml(upcomingBk) + '</div>' +
                    '<span>' + esc(engine.getService(upcomingBk.serviceId).name) + '</span>' +
                    '<span class="cell-secondary">' + esc(upcomingBk.date + ' · ' + upcomingBk.timeSlot) + '</span>' +
                    '<div class="flex-row" style="margin-top:4px;"><button type="button" class="btn btn-xs" data-open-booking="' + esc(upcomingBk.id) + '">Inspect</button><button type="button" class="btn btn-xs" data-nudge-booking="' + esc(upcomingBk.id) + '">Send Prep</button></div>' +
                  '</div>'
                : '<span class="cell-secondary">No active appointment booked.</span>') +
            '</div>' +
            '<div class="context-section">' +
              '<span class="context-title">Active Package</span>' +
              (activePt.pkg
                ? '<div class="package-bar-wrap"><span class="cell-primary" style="font-size:12.5px;">' + esc(activePt.pkg.name) + '</span>' +
                    '<div class="progress-track"><div class="progress-fill" style="width:' + Math.round((activePt.pkg.used / activePt.pkg.total) * 100) + '%"></div></div>' +
                    '<div class="package-bar-meta"><span class="tabular">' + activePt.pkg.used + ' / ' + activePt.pkg.total + ' used</span><span>Exp ' + esc(activePt.pkg.expires) + '</span></div>' +
                  '</div>'
                : '<span class="cell-secondary">Single Visit · LTV ' + esc(fmtUsd(engine.getPatientLtv(activePt))) + '</span>') +
            '</div>' +
            '<div class="context-section">' +
              '<span class="context-title">Offer Open Slot · ' + esc(ctxSvc.name.split(' ')[0]) + ' (Tomorrow)</span>' +
              '<div class="slot-pills">' +
                (openTomorrowSlots.length
                  ? openTomorrowSlots.map(function (slot) {
                      return '<button type="button" class="slot-pill-btn" data-drop-slot-offer="' + esc(active.id) + '" data-slot="' + esc(slot) + '" data-svc="' + esc(ctxSvc.id) + '" data-prov="' + esc(ctxSvc.providerId) + '">' + esc(slot) + '</button>';
                    }).join('')
                  : '<span class="cell-secondary">Tomorrow fully booked for this room.</span>') +
              '</div>' +
            '</div>' +
            '<div class="context-section">' +
              '<span class="context-title">Staff-Only Note</span>' +
              '<span class="cell-secondary cell-wrap">' + esc(activeNote && activeNote.text ? activeNote.text : 'No operational notes logged.') + '</span>' +
            '</div>'
          ) : '') +
        '</aside>' +
      '</div>'
    );
  }

  // ---------- VIEW 3: Resource Schedule Grid & Waitlist Backfill ----------
  function scoreWaitlistMatch(w, target) {
    var pt = engine.getPatient(w.patientId);
    var score = 0;
    var targetSvcId = target && target.providerId
      ? (engine.state.treatments.find(function (t) { return t.providerId === target.providerId; }) || {}).id
      : null;
    if (w.serviceId === targetSvcId) score += 45;
    else score += 20;
    if (w.preferredWindow && target && w.preferredWindow.toLowerCase().indexOf(target.date.toLowerCase()) !== -1) score += 25;
    else score += 10;
    if (pt && (pt.tags.indexOf('VIP') !== -1 || pt.pkg)) score += 20;
    if (w.waitingSince && w.waitingSince.indexOf('d') !== -1) score += 10;
    else score += 5;
    return Math.min(99, score);
  }

  function renderSchedule() {
    var st = engine.state;
    var providers = ui.scheduleProviderFilter === 'all'
      ? st.providers
      : st.providers.filter(function (pr) { return pr.id === ui.scheduleProviderFilter; });

    var colsStyle = 'grid-template-columns: 74px repeat(' + providers.length + ', minmax(' + (providers.length === 1 ? '260px' : '210px') + ', 1fr));';
    var atRiskTotal = st.bookings.filter(function (b) {
      return b.date === ui.scheduleDate && b.confirmStage !== 'sms_confirmed' && (b.status === 'Pending' || b.status === 'Confirmed');
    }).length;

    var curHour = new Date().getHours();
    var nowSlotIdx = ui.scheduleDate === 'Today'
      ? TIME_SLOTS.findIndex(function (s) { return Math.floor(parseSlotMinutes(s) / 60) >= curHour; })
      : -1;

    var bodyHtml = '';
    if (ui.scheduleView === 'agenda') {
      var dayBookings = st.bookings
        .filter(function (b) {
          if (b.date !== ui.scheduleDate || b.status === 'Cancelled') return false;
          if (ui.scheduleProviderFilter !== 'all' && b.providerId !== ui.scheduleProviderFilter) return false;
          if (ui.scheduleAtRiskOnly && b.confirmStage === 'sms_confirmed') return false;
          return true;
        })
        .sort(function (a, b) { return parseSlotMinutes(a.timeSlot) - parseSlotMinutes(b.timeSlot); });

      bodyHtml = '<div class="agenda-list">' + (dayBookings.length ? dayBookings.map(function (b) {
        var pt = engine.getPatient(b.patientId);
        var svc = engine.getService(b.serviceId);
        var prov = engine.getProvider(b.providerId);
        var delay = st.providerDelays[prov.id];
        return (
          '<div class="agenda-row">' +
            '<div class="flex-row" style="gap:14px;">' +
              '<div class="cell-stack" style="width:84px;"><strong class="tabular">' + esc(b.timeSlot) + '</strong>' + (delay ? '<span style="font-size:11px;color:var(--status-warn-fg);">ETA ' + esc(shiftSlotLabel(b.timeSlot, delay.minutes)) + '</span>' : '<span class="cell-secondary">' + esc(svc.duration) + '</span>') + '</div>' +
              '<div class="cell-stack"><span class="cell-primary">' + esc(pt ? pt.name : 'Patient') + ' · ' + esc(b.code) + '</span><span class="cell-secondary">' + esc(svc.name + ' · ' + prov.name + ' · ' + prov.resource) + '</span></div>' +
            '</div>' +
            '<div class="flex-row">' + lockBadgeHtml(b) + statusBadgeHtml(b.status) + '<button type="button" class="btn btn-xs" data-open-booking="' + esc(b.id) + '">Inspect</button></div>' +
          '</div>'
        );
      }).join('') : '<div class="empty-calm">No appointments match the current schedule filter.</div>') + '</div>';
    } else {
      var cells = ['<div class="cal-corner">Time</div>'];
      providers.forEach(function (pr) {
        var count = st.bookings.filter(function (b) {
          return b.date === ui.scheduleDate && b.providerId === pr.id && b.status !== 'Cancelled' && b.status !== 'No-Show';
        }).length;
        var delay = ui.scheduleDate === 'Today' ? st.providerDelays[pr.id] : null;
        cells.push(
          '<div class="cal-col-head">' +
            '<div class="cal-col-head-top">' +
              '<div class="patient-cell">' +
                '<span class="avatar avatar-sm ' + esc(pr.avatarCls) + '" aria-hidden="true">' + esc(pr.initials) + '</span>' +
                '<div class="cell-stack"><span class="cell-primary" style="font-size:12.5px;">' + esc(pr.name) + '</span><span class="cell-secondary">' + esc(pr.resource) + '</span></div>' +
              '</div>' +
              '<span class="pill pill-muted tabular">' + count + '/' + TIME_SLOTS.length + '</span>' +
            '</div>' +
            (delay
              ? '<div class="provider-delay-banner"><span>+' + delay.minutes + 'm Delay Active</span><button type="button" class="inline-link-btn" style="color:var(--status-warn-fg);font-size:11px;" data-clear-delay="' + esc(pr.id) + '">Clear</button></div>'
              : '') +
          '</div>'
        );
      });

      TIME_SLOTS.forEach(function (slot, sIdx) {
        var isNow = sIdx === nowSlotIdx;
        cells.push('<div class="cal-time-cell' + (isNow ? ' is-now-row' : '') + '">' + esc(slot) + (isNow ? '<div style="font-size:9.5px;letter-spacing:0.04em;">NOW</div>' : '') + '</div>');
        providers.forEach(function (pr) {
          var b = st.bookings.find(function (x) {
            return x.date === ui.scheduleDate && x.timeSlot === slot && x.providerId === pr.id && x.status !== 'Cancelled' && x.status !== 'No-Show';
          });
          var ghost = st.waitlistOffers[ui.scheduleDate + '|' + pr.id + '|' + slot];
          var delay = ui.scheduleDate === 'Today' ? st.providerDelays[pr.id] : null;
          if (b) {
            var pt = engine.getPatient(b.patientId);
            var svc = engine.getService(b.serviceId);
            var isRisk = b.confirmStage !== 'sms_confirmed' && (b.status === 'Pending' || b.status === 'Confirmed');
            var stCls = 'st-' + b.status.toLowerCase().replace(/\s+/g, '-');
            var dim = ui.scheduleAtRiskOnly && !isRisk;
            var lockLine = b.confirmStage === 'sms_confirmed'
              ? '<div class="cal-event-lock">✓ OTP · ✓ 24h SMS' + (b.intakeDone ? ' · ✓ Intake' : '') + '</div>'
              : '<div class="cal-event-lock warn">' + (b.confirmStage === 'soft_hold' ? 'Hold expires ' + esc(formatHoldCountdown(b.holdExpiresMin)) : '24h SMS Sent · Awaiting') + '</div>';
            cells.push(
              '<div class="cal-slot-cell' + (isNow ? ' is-now-row' : '') + '">' +
                '<button type="button" class="cal-event ' + stCls + (isRisk ? ' at-risk' : '') + (dim ? ' dimmed' : '') + '" data-open-booking="' + esc(b.id) + '">' +
                  '<div class="cal-event-top"><span class="mono">' + esc(b.code) + '</span><span>' + esc(delay ? 'ETA ' + shiftSlotLabel(slot, delay.minutes) : b.source) + '</span></div>' +
                  '<div class="cal-event-name">' + esc(pt ? pt.name : 'Patient') + '</div>' +
                  '<div class="cal-event-sub"><span>' + esc(svc.name) + '</span><span class="tabular">' + esc(svc.duration + ' (+' + svc.prepMin + 'm)') + '</span></div>' +
                  lockLine +
                '</button>' +
              '</div>'
            );
          } else if (ghost) {
            cells.push(
              '<div class="cal-slot-cell' + (isNow ? ' is-now-row' : '') + '">' +
                '<div class="waitlist-ghost-card">' +
                  '<strong>Offer Sent · ' + ghost.expiresMin + 'm left</strong>' +
                  '<span>' + esc(ghost.patientName) + '</span>' +
                  '<span class="cell-secondary" style="font-size:11px;">' + esc(ghost.serviceName) + '</span>' +
                  '<button type="button" class="btn btn-xs btn-primary" style="margin-top:4px;" data-backfill-wl="' + esc(ghost.waitlistId) + '">Confirm Claim</button>' +
                '</div>' +
              '</div>'
            );
          } else {
            cells.push(
              '<div class="cal-slot-cell' + (isNow ? ' is-now-row' : '') + '">' +
                '<button type="button" class="cal-empty-btn" data-empty-slot="' + esc(slot) + '" data-empty-prov="' + esc(pr.id) + '" aria-label="Book ' + esc(pr.name + ' at ' + slot) + '">+ Book ' + esc(slot) + '</button>' +
              '</div>'
            );
          }
        });
      });

      bodyHtml = '<div class="calendar-grid' + (providers.length === 1 ? ' single-col' : '') + '" style="' + colsStyle + '">' + cells.join('') + '</div>';
    }

    var targetCtx = ui.freedSlot || { date: ui.scheduleDate, providerId: providers[0] ? providers[0].id : null };
    var rankedWl = st.waitlist.map(function (w) {
      return { w: w, score: scoreWaitlistMatch(w, targetCtx) };
    }).sort(function (a, b) { return b.score - a.score; });

    var waitlistHtml = rankedWl.length
      ? rankedWl.map(function (item) {
          var w = item.w;
          var pt = engine.getPatient(w.patientId);
          var svc = engine.getService(w.serviceId);
          return (
            '<div class="waitlist-card">' +
              '<div class="flex-between" style="gap:6px;">' +
                '<span class="cell-primary" style="font-size:13px;">' + esc(pt ? pt.name : 'Patient') + '</span>' +
                '<span class="pill pill-ok tabular">' + item.score + '% Match</span>' +
              '</div>' +
              '<span class="cell-secondary cell-wrap">' + esc(svc.name + ' (' + fmtUsd(svc.priceUsd) + ') · ' + w.preferredWindow) + '</span>' +
              '<div class="flex-row" style="gap:5px;"><span class="pill pill-muted">' + esc(w.channel) + '</span><span class="cell-secondary" style="font-size:11px;">' + esc(w.priorityNote + ' · ' + w.waitingSince) + '</span></div>' +
              '<div class="flex-row" style="gap:6px;">' +
                '<button type="button" class="btn btn-xs" data-offer-wl="' + esc(w.id) + '">Send 15m Offer</button>' +
                '<button type="button" class="btn btn-xs btn-primary" data-backfill-wl="' + esc(w.id) + '">Backfill Now</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<div class="empty-calm">All waitlisted patients have been scheduled.</div>';

    var curDateIdx = Math.max(0, dateOrder(ui.scheduleDate));
    return (
      '<div class="schedule-shell">' +
        '<div class="schedule-toolbar">' +
          '<div class="toolbar-group">' +
            '<button type="button" class="icon-btn bordered" data-sched-step="-1" aria-label="Previous day"' + (curDateIdx <= 0 ? ' disabled' : '') + '>' + ICONS.chevronLeft + '</button>' +
            '<div class="segmented" role="group" aria-label="Schedule dates">' +
              DATES.map(function (d) {
                var dayRisk = st.bookings.some(function (b) { return b.date === d.id && b.confirmStage !== 'sms_confirmed' && b.status === 'Pending'; });
                return '<button type="button" class="seg-btn' + (ui.scheduleDate === d.id ? ' active' : '') + '" data-sched-date="' + esc(d.id) + '">' + esc(d.short) + (dayRisk ? '<span class="date-dot" title="Unconfirmed hold"></span>' : '') + '</button>';
              }).join('') +
            '</div>' +
            '<button type="button" class="icon-btn bordered" data-sched-step="1" aria-label="Next day"' + (curDateIdx >= DATES.length - 1 ? ' disabled' : '') + '>' + ICONS.chevronRight + '</button>' +
            '<label for="schedProvSelect" class="visually-hidden">Filter provider</label>' +
            '<select id="schedProvSelect" class="select select-sm" style="width:190px;">' +
              '<option value="all"' + (ui.scheduleProviderFilter === 'all' ? ' selected' : '') + '>All Rooms (' + st.providers.length + ')</option>' +
              st.providers.map(function (pr) {
                return '<option value="' + esc(pr.id) + '"' + (ui.scheduleProviderFilter === pr.id ? ' selected' : '') + '>' + esc(pr.name + ' · ' + pr.resource) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="toolbar-group">' +
            (atRiskTotal > 0 ? '<button type="button" class="btn btn-sm' + (ui.scheduleAtRiskOnly ? ' btn-primary' : '') + '" data-toggle-atrisk>' + atRiskTotal + ' At-Risk Hold' + (atRiskTotal === 1 ? '' : 's') + '</button>' : '') +
            '<div class="segmented" role="group" aria-label="Schedule layout">' +
              '<button type="button" class="seg-btn' + (ui.scheduleView === 'grid' ? ' active' : '') + '" data-sched-view="grid">Grid</button>' +
              '<button type="button" class="seg-btn' + (ui.scheduleView === 'agenda' ? ' active' : '') + '" data-sched-view="agenda">Agenda</button>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-open-delay-drawer>' + ICONS.clock + ' Delay ETA</button>' +
          '</div>' +
        '</div>' +

        '<div class="schedule-body">' +
          '<div class="calendar-scroll">' + bodyHtml + '</div>' +
          '<aside class="waitlist-rail">' +
            '<div class="flex-between">' +
              '<div><h3 class="card-title">Waitlist Auto-Backfill</h3><p class="card-sub">Ranked by room &amp; window fit.</p></div>' +
              '<button type="button" class="btn btn-xs" data-open-addwaitlist>+ Add</button>' +
            '</div>' +
            (ui.freedSlot
              ? '<div class="waitlist-freed-banner">' +
                  '<strong>Open Slot Ready for Backfill</strong>' +
                  '<span>' + esc(ui.freedSlot.date + ' · ' + ui.freedSlot.timeSlot + ' · ' + ui.freedSlot.resource) + '</span>' +
                  '<span style="font-size:11px;">Freed from ' + esc(ui.freedSlot.freedFromCode) + '</span>' +
                '</div>'
              : '') +
            waitlistHtml +
          '</aside>' +
        '</div>' +
      '</div>'
    );
  }

  // ---------- VIEW 4: Patients Mini-CRM & Package Ledger ----------
  function getPatientsFilteredRows() {
    var st = engine.state;
    var rows = st.patients.filter(function (pt) {
      var hasActivePkg = pt.pkg && pt.pkg.used < pt.pkg.total;
      var sr = engine.getPatientShowRate(pt);
      if (ui.patientsFilter === 'packages' && !hasActivePkg) return false;
      if (ui.patientsFilter === 'recall' && !pt.recallDue && pt.recallStatus !== 'nudged') return false;
      if (ui.patientsFilter === 'watch' && !sr.atRisk) return false;
      if (ui.patientsFilter === 'vip' && pt.tags.indexOf('VIP') === -1) return false;
      if (ui.patientsSearch) {
        var q = ui.patientsSearch.toLowerCase();
        var note = engine.getInternalNote(pt.id).text;
        var hay = (pt.name + ' ' + pt.phone + ' ' + (pt.email || '') + ' ' + pt.tags.join(' ') + ' ' + (pt.pkg ? pt.pkg.name : '') + ' ' + note).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    rows.sort(function (a, b) {
      var dir = ui.patientsSortDir;
      if (ui.patientsSort === 'reliability') {
        var sa = engine.getPatientShowRate(a).pct;
        var sb = engine.getPatientShowRate(b).pct;
        return ((sa == null ? -1 : sa) - (sb == null ? -1 : sb)) * dir;
      }
      if (ui.patientsSort === 'credits') {
        var ca = a.pkg ? (a.pkg.total - a.pkg.used) : 0;
        var cb = b.pkg ? (b.pkg.total - b.pkg.used) : 0;
        return (ca - cb) * dir;
      }
      if (ui.patientsSort === 'ltv') {
        return (engine.getPatientLtv(a) - engine.getPatientLtv(b)) * dir;
      }
      return a.name.localeCompare(b.name) * dir;
    });
    return rows;
  }

  function buildPatientsRowsHtml(rows) {
    if (!rows.length) return '<tr><td colspan="7"><div class="empty-calm">No matching patients found.</div></td></tr>';
    return rows.map(function (pt) {
      var sr = engine.getPatientShowRate(pt);
      var pkgHtml = pt.pkg
        ? '<div class="package-bar-wrap"><span class="cell-primary" style="font-size:12.5px;">' + esc(pt.pkg.name) + '</span>' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + Math.round((pt.pkg.used / pt.pkg.total) * 100) + '%"></div></div>' +
            '<div class="package-bar-meta"><span class="tabular">' + (pt.pkg.total - pt.pkg.used) + ' left (' + pt.pkg.used + '/' + pt.pkg.total + ')</span><span>Exp ' + esc(pt.pkg.expires) + '</span></div></div>'
        : '<span class="cell-secondary">Single Visit</span>';

      var cleanTags = pt.tags.filter(function (t) { return t.toLowerCase() !== 'recall due'; });
      var shownTags = cleanTags.slice(0, 2);
      var extraCount = Math.max(0, cleanTags.length - 2);
      var recallBadge = pt.recallDue
        ? '<span class="pill pill-warn">Recall Due</span>'
        : (pt.recallStatus === 'nudged' ? '<span class="pill pill-info">Nudged</span>' : '');

      var consentBadge = pt.consent
        ? '<span class="pill pill-ok">✓ Privacy</span>'
        : '<span class="pill pill-warn">! Pending</span>';

      return (
        '<tr class="clickable" tabindex="0" data-open-patient="' + esc(pt.id) + '">' +
          '<td><div class="patient-cell"><span class="avatar avatar-md ' + esc(pt.avatarCls) + '" aria-hidden="true">' + esc(initials(pt.name)) + '</span><div class="cell-stack"><span class="cell-primary">' + esc(pt.name) + '</span><span class="cell-secondary">' + esc(pt.phone + (pt.email ? ' · ' + pt.email : '')) + '</span></div></div></td>' +
          '<td><div class="flex-row" style="gap:4px;">' +
            shownTags.map(function (t) { return '<span class="pill pill-muted">' + esc(t) + '</span>'; }).join('') +
            (extraCount > 0 ? '<span class="pill pill-muted">+' + extraCount + '</span>' : '') +
            recallBadge +
          '</div></td>' +
          '<td><span class="pill pill-' + sr.tier + ' tabular">' + esc(sr.label) + '</span></td>' +
          '<td>' + pkgHtml + '</td>' +
          '<td>' + consentBadge + '</td>' +
          '<td class="tabular" style="font-weight:600;text-align:right;">' + esc(fmtUsd(engine.getPatientLtv(pt))) + '</td>' +
          '<td style="text-align:right;"><div class="row-actions">' +
            (pt.recallDue ? '<button type="button" class="btn btn-xs btn-primary" data-stop-row data-send-recall="' + esc(pt.id) + '">Send Recall</button>' : '') +
            '<button type="button" class="btn btn-xs" data-stop-row data-open-patient="' + esc(pt.id) + '">Profile</button>' +
          '</div></td>' +
        '</tr>'
      );
    }).join('');
  }

  function renderPatients() {
    var st = engine.state;
    var activePkgPatients = st.patients.filter(function (p) { return p.pkg && p.pkg.used < p.pkg.total; });
    var totalCreditsLeft = activePkgPatients.reduce(function (s, p) { return s + (p.pkg.total - p.pkg.used); }, 0);
    var recallDueCount = st.patients.filter(function (p) { return p.recallDue && p.recallStatus === 'due'; }).length;
    var watchCount = st.patients.filter(function (p) { return engine.getPatientShowRate(p).atRisk; }).length;
    var vipCount = st.patients.filter(function (p) { return p.tags.indexOf('VIP') !== -1; }).length;
    var optInCount = st.patients.filter(function (p) { return p.consent && p.smsOptIn; }).length;

    var totals = st.patients.reduce(function (acc, p) {
      var a = p.attendance || { completed: 0, lateCancels: 0, noShows: 0 };
      acc.completed += a.completed;
      acc.all += a.completed + a.lateCancels + a.noShows;
      return acc;
    }, { completed: 0, all: 0 });
    var clinicShowRate = totals.all ? Math.round((totals.completed / totals.all) * 100) : 100;

    var rows = getPatientsFilteredRows();

    return (
      '<div class="page-wrap">' +
        '<section class="crm-kpi-strip" aria-label="Patient retention metrics">' +
          '<article class="kpi-card"><span class="kpi-label">Clinic Show Rate</span><div class="kpi-value">' + clinicShowRate + '%</div><span class="kpi-foot">' + totals.completed + ' of ' + totals.all + ' historical visits kept</span></article>' +
          '<article class="kpi-card"><span class="kpi-label">Active Package Credits</span><div class="kpi-value">' + totalCreditsLeft + '</div><span class="kpi-foot">' + activePkgPatients.length + ' active package holder(s)</span></article>' +
          '<article class="kpi-card"><span class="kpi-label">Due for Recall</span><div class="kpi-value">' + recallDueCount + '</div><span class="kpi-foot">' + (recallDueCount ? '<button type="button" class="inline-link-btn" data-send-recall-campaign>Send Recall Campaign &rarr;</button>' : 'All due patients contacted') + '</span></article>' +
          '<article class="kpi-card"><span class="kpi-label">Consent &amp; SMS Opt-In</span><div class="kpi-value">' + optInCount + '/' + st.patients.length + '</div><span class="kpi-foot">TCPA verified for 2-way SMS</span></article>' +
        '</section>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div><h3 class="card-title">Patient Directory &amp; Package Ledger</h3><p class="card-sub">Attendance reliability, multi-session punch cards, and zero-spoiler staff notes.</p></div>' +
            '<div class="flex-row">' +
              '<div class="segmented" role="group" aria-label="Filter patients">' +
                '<button type="button" class="seg-btn' + (ui.patientsFilter === 'all' ? ' active' : '') + '" data-pt-filter="all">All (' + st.patients.length + ')</button>' +
                '<button type="button" class="seg-btn' + (ui.patientsFilter === 'packages' ? ' active' : '') + '" data-pt-filter="packages">Packages (' + activePkgPatients.length + ')</button>' +
                '<button type="button" class="seg-btn' + (ui.patientsFilter === 'recall' ? ' active' : '') + '" data-pt-filter="recall">Recall (' + recallDueCount + ')</button>' +
                '<button type="button" class="seg-btn' + (ui.patientsFilter === 'watch' ? ' active' : '') + '" data-pt-filter="watch">Watch (' + watchCount + ')</button>' +
                '<button type="button" class="seg-btn' + (ui.patientsFilter === 'vip' ? ' active' : '') + '" data-pt-filter="vip">VIP (' + vipCount + ')</button>' +
              '</div>' +
              '<label for="ptSearch" class="visually-hidden">Search patients</label>' +
              '<input id="ptSearch" type="search" class="input input-sm" style="width:185px;" placeholder="Search patients or notes..." value="' + esc(ui.patientsSearch) + '" />' +
              (recallDueCount ? '<button type="button" class="btn btn-sm" data-send-recall-campaign>Send Recall (' + recallDueCount + ')</button>' : '') +
              '<button type="button" class="btn btn-sm btn-primary" data-open-addpatient>' + ICONS.plus + ' Add Patient</button>' +
            '</div>' +
          '</div>' +
          '<div class="table-scroll" tabindex="0" role="region" aria-label="Patient directory table">' +
            '<table class="data-table">' +
              '<thead><tr>' +
                '<th scope="col"><button type="button" class="sort-th" data-pt-sort="name">Patient</button></th>' +
                '<th scope="col">Segments</th>' +
                '<th scope="col"><button type="button" class="sort-th" data-pt-sort="reliability">Reliability</button></th>' +
                '<th scope="col"><button type="button" class="sort-th" data-pt-sort="credits">Package Credits</button></th>' +
                '<th scope="col">Consent</th>' +
                '<th scope="col" style="text-align:right;"><button type="button" class="sort-th" data-pt-sort="ltv">LTV</button></th>' +
                '<th scope="col" style="text-align:right;">Actions</th>' +
              '</tr></thead>' +
              '<tbody id="ptTableBody">' + buildPatientsRowsHtml(rows) + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ---------- VIEW 5: Public Booking Portal (Zero-Payment Instant Lock + Real QR) ----------
  function findNextAvailableDate(providerId) {
    for (var i = 0; i < DATES.length; i++) {
      var d = DATES[i];
      var open = TIME_SLOTS.find(function (s) { return !engine.isSlotBooked(d.id, s, providerId); });
      if (open) return { date: d.id, label: d.label, slot: open };
    }
    return null;
  }

  function buildPortalQrUrl(cfg) {
    if (!window.location.origin || window.location.origin.indexOf('http') !== 0) {
      return 'https://' + cfg.domain;
    }
    var fullUrl = new URL(window.location.href);
    fullUrl.searchParams.set('view', 'portal');
    fullUrl.hash = '';
    var fullStr = fullUrl.toString();
    if (utf8Bytes(fullStr).length <= 104) return fullStr;

    var base = window.location.origin + window.location.pathname;
    var compact = new URL(base);
    compact.searchParams.set('view', 'portal');
    if (BOOT_URL.whiteLabel) {
      compact.searchParams.set('whiteLabel', '1');
    }
    var candidate = compact.toString();
    if (utf8Bytes(candidate).length > 104) {
      return base + '?view=portal';
    }
    if (BOOT_URL.clinic) {
      var withClinic = new URL(candidate);
      withClinic.searchParams.set('clinic', BOOT_URL.clinic);
      var withClinicStr = withClinic.toString();
      if (utf8Bytes(withClinicStr).length <= 104) {
        return withClinicStr;
      }
    }
    return candidate;
  }

  function renderPortal() {
    var st = engine.state;
    var cfg = st.config;
    var selectedSvc = engine.getService(ui.portalServiceId);
    var selectedProv = engine.getProvider(selectedSvc.providerId);
    var openSlots = TIME_SLOTS.filter(function (s) { return !engine.isSlotBooked(ui.portalDate, s, selectedSvc.providerId); });
    if (!ui.portalTime || openSlots.indexOf(ui.portalTime) === -1) {
      ui.portalTime = openSlots[0] || null;
    }

    var liveReachableUrl = 'https://' + cfg.domain;
    if (window.location.origin && window.location.origin.indexOf('http') === 0) {
      var portalUrl = new URL(window.location.href);
      portalUrl.searchParams.set('view', 'portal');
      portalUrl.hash = '';
      liveReachableUrl = portalUrl.toString();
    }
    var displayUrl = 'https://' + cfg.domain;
    var qrStandeeSvg = generateRealQrSvg(buildPortalQrUrl(cfg), 176);

    var nextAvail = !openSlots.length ? findNextAvailableDate(selectedSvc.providerId) : null;

    var otpSectionHtml = '';
    if (st.reservationPolicy.requireSmsOtp) {
      if (ui.portalOtpVerified) {
        otpSectionHtml =
          '<div class="sms-otp-box" style="background:var(--status-ok-bg);border-color:var(--status-ok-border);">' +
            '<div class="flex-between"><span style="font-size:12.5px;font-weight:600;color:var(--status-ok-fg);">✓ Mobile Verified via 6-Digit SMS Code</span><button type="button" class="inline-link-btn" style="font-size:11px;color:var(--status-ok-fg);" data-portal-reset-otp>Change</button></div>' +
            '<span style="font-size:11.5px;color:var(--status-ok-fg);">' + esc(ui.portalDraftPhone) + ' · Instant slot lock ready (pay in-clinic).</span>' +
          '</div>';
      } else {
        otpSectionHtml =
          '<div class="sms-otp-box">' +
            '<div class="flex-between"><strong style="font-size:12.5px;">Verify Mobile to Lock Your Room</strong><span class="pill pill-accent">SMS Verification</span></div>' +
            '<span style="font-size:11.5px;color:var(--ink-secondary);">We send a quick 6-digit SMS code to lock your room and enable 1-tap rescheduling. No card required.</span>' +
            (!ui.portalOtpSent
              ? '<button type="button" class="btn btn-sm btn-primary" style="align-self:flex-start;" data-portal-send-otp>Send 6-Digit SMS Code</button>'
              : '<div class="sms-sim-banner">' +
                  '<span><strong>SMS Preview:</strong> ' + esc(cfg.clinicName) + ': Your code is <strong class="mono">' + esc(ui.portalOtpCode) + '</strong></span>' +
                  '<button type="button" class="btn btn-xs btn-primary" data-portal-autofill-otp>Fill &amp; Verify</button>' +
                '</div>' +
                '<div class="field">' +
                  '<label for="portalOtpInput" class="field-label">6-digit verification code</label>' +
                  '<span id="portalOtpHint" style="font-size:11px;color:var(--ink-tertiary);">Enter the code sent to your phone (auto-fills on mobile Safari/Chrome).</span>' +
                  '<div class="flex-row" style="flex-wrap:nowrap;">' +
                    '<input id="portalOtpInput" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="\\d{6}" maxlength="6" aria-describedby="portalOtpHint" class="input otp-input-mono" placeholder="000000" value="' + esc(ui.portalOtpInput) + '" />' +
                    '<button type="button" class="btn btn-primary" data-portal-verify-otp>Verify</button>' +
                  '</div>' +
                '</div>'
            ) +
          '</div>';
      }
    }

    var receiptOrFormHtml = '';
    if (ui.portalReceipt) {
      var r = ui.portalReceipt;
      receiptOrFormHtml = r.released
        ? '<div class="receipt-pass">' +
            '<span class="pill pill-muted" style="align-self:flex-start;">Slot Released</span>' +
            '<h3 style="margin:0;font-size:18px;">Reservation released cleanly</h3>' +
            '<p style="margin:0;color:var(--ink-secondary);">Your ' + esc(r.date + ' · ' + r.timeSlot) + ' slot in ' + esc(r.resource) + ' has been opened for our waitlist. Zero fee charged.</p>' +
            '<button type="button" class="btn btn-primary" data-portal-reset>Book a New Time</button>' +
          '</div>'
        : '<div style="display:flex;flex-direction:column;gap:12px;">' +
            '<span class="pill pill-ok" style="align-self:flex-start;">' + ICONS.check + ' Reservation Confirmed</span>' +
            '<h3 style="margin:0;font-size:19px;">You are booked, ' + esc(r.patientName) + '</h3>' +
            '<div class="receipt-pass">' +
              '<div class="receipt-row"><span class="cell-secondary">Confirmation Code</span><strong class="mono">' + esc(r.code) + '</strong></div>' +
              '<div class="receipt-row"><span class="cell-secondary">Treatment</span><strong>' + esc(r.serviceName + ' · ' + r.duration) + '</strong></div>' +
              '<div class="receipt-row"><span class="cell-secondary">Provider &amp; Suite</span><strong>' + esc(r.providerName + ' · ' + r.resource) + '</strong></div>' +
              '<div class="receipt-row"><span class="cell-secondary">Schedule</span><strong>' + esc(getDateMeta(r.date).label + ' · ' + r.timeSlot) + '</strong></div>' +
              '<div class="receipt-row"><span class="cell-secondary">Estimated Fee</span><strong>' + esc(fmtUsd(r.priceUsd)) + ' (payable at clinic)</strong></div>' +
              '<div class="receipt-row"><span class="cell-secondary">Verification</span><span class="pill pill-ok">' + (r.otpVerified ? '✓ SMS Verified' : '✓ Confirmed') + '</span></div>' +
              '<div style="padding-top:6px;border-top:1px solid var(--border-subtle);font-size:11.5px;color:var(--ink-secondary);"><strong>Prep:</strong> ' + esc(cfg.prepNote) + '</div>' +
            '</div>' +
            '<div class="flex-row">' +
              '<button type="button" class="btn btn-sm btn-primary" data-download-ics>' + ICONS.calendarPlus + ' Add to Calendar (.ics)</button>' +
              '<button type="button" class="btn btn-sm" data-receipt-toggle-resched>Reschedule Slot</button>' +
              '<button type="button" class="btn btn-sm btn-danger-outline" data-receipt-release>Release Slot</button>' +
            '</div>' +
            (ui.portalRescheduling
              ? '<div class="reschedule-inline">' +
                  '<strong style="font-size:12.5px;">Pick a New Open Time (Free Penalty-Free Move)</strong>' +
                  '<div class="portal-dates-grid segmented">' +
                    DATES.slice(0, 4).map(function (d) {
                      return '<button type="button" class="seg-btn' + (ui.portalDate === d.id ? ' active' : '') + '" data-portal-date="' + esc(d.id) + '">' + esc(d.short) + '</button>';
                    }).join('') +
                  '</div>' +
                  '<div class="slot-btn-grid">' +
                    TIME_SLOTS.map(function (s) {
                      var taken = engine.isSlotBooked(ui.portalDate, s, r.providerId, r.bookingId);
                      return '<button type="button" class="slot-choice" data-receipt-move-slot="' + esc(s) + '"' + (taken ? ' disabled' : '') + '>' + esc(s) + '</button>';
                    }).join('') +
                  '</div>' +
                '</div>'
              : '') +
            '<button type="button" class="btn btn-ghost btn-sm" style="align-self:flex-start;" data-portal-reset>Book Another Appointment</button>' +
          '</div>';
    } else {
      receiptOrFormHtml =
        '<form id="portalBookingForm" style="display:flex;flex-direction:column;gap:14px;" novalidate>' +
          '<div class="zero-pay-banner">' +
            '<strong>Pay in-clinic at your visit</strong>' +
            '<span>No account or card required. Quick SMS verification confirms your room and reminders.</span>' +
          '</div>' +

          '<div>' +
            '<div class="portal-step-label">1. Select Treatment</div>' +
            '<div class="service-radio-list">' +
              st.treatments.map(function (t) {
                var sel = t.id === selectedSvc.id;
                return (
                  '<button type="button" class="service-radio' + (sel ? ' selected' : '') + '" aria-pressed="' + sel + '" data-portal-svc="' + esc(t.id) + '">' +
                    '<div style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1;">' +
                      '<div class="flex-row" style="gap:6px;"><span style="font-weight:600;font-size:13px;">' + esc(t.name) + '</span><span class="pill pill-muted tabular" style="font-size:10.5px;">' + esc(t.duration) + '</span></div>' +
                      '<span class="service-radio-blurb">' + esc(t.blurb) + '</span>' +
                    '</div>' +
                    '<span class="tabular" style="font-weight:600;color:var(--accent-primary);flex-shrink:0;">' + esc(fmtUsd(t.priceUsd)) + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="portal-step-label">2. Date &amp; Live Slot · ' + esc(selectedProv.name) + ' (' + esc(selectedProv.resource) + ')</div>' +
            '<div class="segmented portal-dates-grid" role="group" aria-label="Choose date">' +
              DATES.slice(0, 4).map(function (d) {
                return '<button type="button" class="seg-btn' + (ui.portalDate === d.id ? ' active' : '') + '" data-portal-date="' + esc(d.id) + '">' + esc(d.short) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="slot-btn-grid">' +
              TIME_SLOTS.map(function (slot) {
                var taken = engine.isSlotBooked(ui.portalDate, slot, selectedSvc.providerId);
                var sel = !taken && ui.portalTime === slot;
                return '<button type="button" class="slot-choice' + (sel ? ' selected' : '') + '" aria-pressed="' + sel + '" data-portal-slot="' + esc(slot) + '"' + (taken ? ' disabled title="Booked"' : '') + '>' + esc(slot) + '</button>';
              }).join('') +
            '</div>' +
            (!openSlots.length
              ? '<div class="sms-sim-banner" style="margin-top:8px;">' +
                  '<span>All slots taken on ' + esc(ui.portalDate) + '.</span>' +
                  (nextAvail ? '<button type="button" class="btn btn-xs btn-primary" data-portal-date="' + esc(nextAvail.date) + '">Jump to ' + esc(nextAvail.label + ' ' + nextAvail.slot) + '</button>' : '') +
                '</div>'
              : '') +
          '</div>' +

          '<div>' +
            '<div class="portal-step-label">3. Contact Details (Passwordless)</div>' +
            '<div class="form-stack" style="gap:9px;">' +
              '<div class="field"><label for="portalName" class="field-label">Full name</label><input id="portalName" type="text" class="input" autocomplete="name" placeholder="Hannah Brooks" value="' + esc(ui.portalDraftName) + '" required /></div>' +
              '<div class="field"><label for="portalContact" class="field-label">Mobile phone (for SMS lock &amp; reminders)</label><input id="portalContact" type="tel" inputmode="tel" class="input" autocomplete="tel" placeholder="+1 (512) 555-0194" value="' + esc(ui.portalDraftPhone) + '" required /></div>' +
            '</div>' +
          '</div>' +

          otpSectionHtml +

          '<div>' +
            '<div class="portal-step-label">4. Pre-Visit Readiness Check</div>' +
            '<div class="readiness-check-list">' +
              selectedSvc.readinessChecks.map(function (chk) {
                var checked = Boolean(ui.portalReadiness[chk.id]);
                return '<label class="check-row"><input type="checkbox" data-portal-readiness="' + esc(chk.id) + '"' + (checked ? ' checked' : '') + ' /><span>' + esc(chk.label) + '</span></label>';
              }).join('') +
              '<label class="check-row" style="color:var(--status-warn-fg);font-weight:500;">' +
                '<input type="checkbox" id="portalSafetyFlag"' + (ui.portalSafetyFlag ? ' checked' : '') + ' />' +
                '<span>I need an RN / MD clinical pre-screen before locking this room</span>' +
              '</label>' +
            '</div>' +
          '</div>' +

          '<div style="display:grid;gap:7px;">' +
            '<label class="check-row"><input id="portalConsent" type="checkbox"' + (ui.portalPrivacyConsent ? ' checked' : '') + ' /><span>I agree to the clinic privacy notice and 2-way SMS appointment reminders (no sensitive medical records stored here).</span></label>' +
            '<label class="check-row"><input id="portalPolicyAck" type="checkbox"' + (ui.portalPolicyConsent ? ' checked' : '') + ' /><span>I acknowledge the <strong>' + st.reservationPolicy.freeRescheduleHours + '-hour free reschedule / release policy</strong> so another patient can claim the room if plans change.</span></label>' +
          '</div>' +

          '<div id="portalErr" role="alert" style="display:none;color:var(--status-err-fg);font-size:12px;font-weight:500;"></div>' +
          '<button type="submit" class="btn btn-primary" style="width:100%;height:40px;font-size:13px;">' +
            (ui.portalSafetyFlag ? 'Request RN Pre-Screen (No Charge)' : 'Confirm Reservation') +
          '</button>' +
        '</form>';
    }

    return (
      '<div>' +
        '<div class="portal-toolbar">' +
          '<div class="toolbar-group">' +
            '<span class="url-chip" title="' + esc(displayUrl) + '">' + esc(displayUrl) + '</span>' +
            '<button type="button" class="btn btn-sm" data-copy-url="' + esc(liveReachableUrl) + '">' + ICONS.copy + ' Copy Link</button>' +
          '</div>' +
          '<div class="toolbar-group">' +
            '<div class="segmented" role="group" aria-label="Preview viewport">' +
              '<button type="button" class="seg-btn' + (ui.portalDevice === 'mobile' ? ' active' : '') + '" data-portal-device="mobile">Mobile (390px)</button>' +
              '<button type="button" class="seg-btn' + (ui.portalDevice === 'desktop' ? ' active' : '') + '" data-portal-device="desktop">Desktop Web</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="page-wrap">' +
          '<div class="portal-layout">' +
            '<div class="portal-stage">' +
              '<div class="portal-frame ' + esc(ui.portalDevice) + '">' +
                '<div class="portal-desktop-grid">' +
                  '<div class="portal-hero">' +
                    '<div class="flex-between">' +
                      '<span class="brand-monogram" style="width:26px;height:26px;font-size:11px;" aria-hidden="true">' + esc(initials(cfg.clinicName)) + '</span>' +
                      '<span class="pill pill-ok"><span class="dot dot-ok" aria-hidden="true"></span>Live Slots</span>' +
                    '</div>' +
                    '<h2 class="portal-brand-serif">' + esc(cfg.clinicName) + '</h2>' +
                    '<div class="cell-secondary cell-wrap">' + esc(cfg.branch + ' · ' + cfg.hours) + '</div>' +
                    '<div class="cell-secondary" style="font-size:11.5px;">Timezone: ' + esc(cfg.timezone) + '</div>' +
                    (ui.portalDevice === 'desktop'
                      ? '<div class="policy-callout" style="margin-top:8px;">' +
                          '<strong style="font-size:12px;color:var(--accent-primary);">Zero-Friction Booking</strong>' +
                          '<span style="font-size:12px;color:var(--ink-secondary);">No account creation. No card or deposit required. SMS verification confirms your room immediately.</span>' +
                          '<div style="border-top:1px solid var(--accent-border);padding-top:8px;font-size:12px;">' +
                            '<strong>' + esc(selectedProv.name) + '</strong><br/>' +
                            '<span style="color:var(--ink-secondary);">' + esc(selectedProv.role + ' · ' + selectedProv.resource) + '</span>' +
                          '</div>' +
                        '</div>'
                      : '') +
                  '</div>' +
                  '<div class="portal-body">' + receiptOrFormHtml + '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<aside class="pulse-stack">' +
              '<div class="qr-standee">' +
                '<span class="brand-monogram" aria-hidden="true">' + esc(initials(cfg.clinicName)) + '</span>' +
                '<div><div style="font-weight:600;font-size:15px;">' + esc(cfg.clinicName) + '</div><div class="cell-secondary">Scannable Front-Desk QR Standee</div></div>' +
                '<div class="qr-box" id="qrStandeeSvgWrap">' + qrStandeeSvg + '</div>' +
                '<div class="cell-secondary cell-wrap" style="max-width:30ch;">Standards-compliant ISO/IEC 18004 QR code — scan with any phone camera to open the live booking portal.</div>' +
                '<div class="flex-row" style="justify-content:center;">' +
                  '<button type="button" class="btn btn-sm btn-primary" data-download-qr>' + ICONS.download + ' Download 4×6 Standee SVG</button>' +
                  '<button type="button" class="btn btn-sm" data-copy-url="' + esc(liveReachableUrl) + '">' + ICONS.copy + ' Copy URL</button>' +
                '</div>' +
              '</div>' +

              '<div class="card">' +
                '<div class="card-header"><h3 class="card-title">Distribution Channels</h3></div>' +
                '<div class="card-body form-stack" style="gap:11px;font-size:12.5px;">' +
                  '<div class="cell-stack"><span class="cell-primary">Instagram Bio &amp; Linktree</span><span class="cell-secondary cell-wrap">Converts ad &amp; profile traffic 24/7 with live room locking and zero checkout drop-off.</span></div>' +
                  '<div class="cell-stack"><span class="cell-primary">Google Business "Book Online"</span><span class="cell-secondary cell-wrap">Sends high-intent local searchers straight into passwordless SMS-verified slots.</span></div>' +
                  '<div class="cell-stack"><span class="cell-primary">Missed-Call Text-Back Link</span><span class="cell-secondary cell-wrap">Auto-sent within 15 seconds whenever front desk misses a ring mid-treatment.</span></div>' +
                '</div>' +
              '</div>' +
            '</aside>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ---------- VIEW 6: Ops & Governance ----------
  function renderOps() {
    var st = engine.state;
    var cfg = st.config;
    var isOwner = engine.isOwner();
    var killOn = st.automations.aiKillSwitch;

    var filteredLogs = st.logs.filter(function (l) {
      if (ui.opsStatusFilter !== 'all' && l.status !== ui.opsStatusFilter) return false;
      if (ui.opsFilter === 'write' && !/TIER 1|WAITLIST · FILLED|LEDGER/.test(l.tier)) return false;
      if (ui.opsFilter === 'verify' && !/TIER 2|TIER 3|IDEMPOTENCY|CONFLICT/.test(l.tier)) return false;
      if (ui.opsFilter === 'guard' && !/GUARDRAIL|HITL|RBAC|KILLSWITCH|ATTENDANCE/.test(l.tier)) return false;
      if (ui.opsFilter === 'sms' && !/SMS|RECALL|QUEUE|BOT|WAITLIST · TRIGGER|WAITLIST · OFFER|INBOX/.test(l.tier)) return false;
      if (ui.opsSearch) {
        var q = ui.opsSearch.toLowerCase();
        var hay = (l.action + ' ' + l.target + ' ' + l.traceId + ' ' + l.toolName + ' ' + l.actor + ' ' + l.idempotencyKey).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var logRows = filteredLogs.length ? filteredLogs.map(function (log) {
      return (
        '<tr class="clickable" tabindex="0" data-open-log="' + esc(log.id) + '">' +
          '<td><span class="mono-tag ' + logTagCls(log.status) + '">' + esc(log.status) + '</span></td>' +
          '<td class="mono" style="font-size:11.5px;color:var(--ink-secondary);white-space:nowrap;">' + esc(log.time) + '</td>' +
          '<td><div class="cell-stack"><span class="cell-primary">' + esc(log.action) + '</span><span class="cell-secondary">' + esc(log.target) + '</span></div></td>' +
          '<td><span class="mono-tag muted">' + esc(log.tier) + '</span></td>' +
          '<td class="mono" style="font-size:11.5px;color:var(--ink-tertiary);">' + esc(log.actor) + '</td>' +
          '<td class="mono" style="text-align:right;font-size:11.5px;color:var(--ink-tertiary);">' + log.latencyMs + 'ms</td>' +
        '</tr>'
      );
    }).join('') : '<tr><td colspan="6"><div class="empty-calm">No audit entries match your current filter.</div></td></tr>';

    var permissions = [
      { tool: 'calendar.check_availability', ai: 'Allow', desk: 'Allow', owner: 'Allow' },
      { tool: 'bookings.create_verified',    ai: 'Allow (OTP)', desk: 'Allow', owner: 'Allow' },
      { tool: 'sms.send_2way_confirmation',  ai: 'Allow', desk: 'Allow', owner: 'Allow' },
      { tool: 'schedule.extend_soft_hold',   ai: 'HITL Queue', desk: 'Request', owner: 'Allow' },
      { tool: 'clinical.clear_escalation',   ai: 'Hard-Block', desk: 'Hard-Block', owner: 'Allow (RN/MD)' },
      { tool: 'governance.global_kill_switch', ai: 'Hard-Block', desk: 'Hard-Block', owner: 'Allow' },
      { tool: 'clinical.diagnose_or_rx',     ai: 'Hard-Block', desk: 'Hard-Block', owner: 'Outside App' },
      { tool: 'database.bulk_export_pii',    ai: 'Hard-Block', desk: 'Hard-Block', owner: 'Redacted Only' }
    ];

    function permPill(txt) {
      if (txt === 'Hard-Block') return '<span class="pill pill-err">' + esc(txt) + '</span>';
      if (txt === 'HITL Queue' || txt === 'Request') return '<span class="pill pill-warn">' + esc(txt) + '</span>';
      if (txt === 'Outside App' || txt === 'Redacted Only') return '<span class="pill pill-muted">' + esc(txt) + '</span>';
      return '<span class="pill pill-ok">' + esc(txt) + '</span>';
    }

    var approvalListHtml = ui.opsApprovalTab === 'pending'
      ? (st.approvals.length
          ? st.approvals.map(function (ap) {
              return (
                '<div class="attention-item">' +
                  '<div class="attention-head"><span class="cell-primary">' + esc(ap.title) + '</span><span class="pill pill-warn">' + esc(ap.risk) + '</span></div>' +
                  '<p class="attention-desc">' + esc(ap.detail) + '</p>' +
                  '<div class="cell-secondary mono" style="font-size:11px;">' + esc(ap.toolName + ' · Req: ' + ap.requester + ' · ' + ap.queuedAt) + '</div>' +
                  '<details style="font-size:11.5px;"><summary style="cursor:pointer;color:var(--accent-primary);font-weight:500;">Inspect proposed payload</summary><pre class="json-pre" style="margin-top:6px;">' + esc(JSON.stringify(ap.proposedPayload || {}, null, 2)) + '</pre></details>' +
                  '<div class="flex-row" style="margin-top:2px;">' +
                    '<button type="button" class="btn btn-xs btn-primary" data-approve-hitl="' + esc(ap.id) + '"' + (!isOwner ? ' disabled' : '') + '>' + esc(ap.actionLabel) + '</button>' +
                    '<button type="button" class="btn btn-xs" data-reject-hitl="' + esc(ap.id) + '"' + (!isOwner ? ' disabled' : '') + '>Reject</button>' +
                  '</div>' +
                '</div>'
              );
            }).join('')
          : '<div class="empty-calm">No pending HITL approvals — all actions operating within policy.</div>')
      : (st.resolvedApprovals.length
          ? st.resolvedApprovals.map(function (ra) {
              return (
                '<div class="attention-item">' +
                  '<div class="attention-head"><span class="cell-primary">' + esc(ra.title) + '</span><span class="pill ' + (ra.decision === 'APPROVED' ? 'pill-ok' : 'pill-err') + '">' + esc(ra.decision) + '</span></div>' +
                  '<span class="cell-secondary">By ' + esc(ra.resolvedBy + ' (' + ra.resolvedRole + ') at ' + ra.resolvedAt) + '</span>' +
                  (ra.note ? '<span class="cell-secondary cell-wrap">' + esc(ra.note) + '</span>' : '') +
                '</div>'
              );
            }).join('')
          : '<div class="empty-calm">No resolved decisions yet.</div>');

    return (
      '<div class="page-wrap">' +
        '<section class="killswitch-bar' + (killOn ? ' engaged' : '') + '">' +
          '<div class="flex-row" style="gap:12px;">' +
            '<span class="pill ' + (killOn ? 'pill-err' : 'pill-ok') + '"><span class="dot ' + (killOn ? 'dot-err' : 'dot-ok') + '" aria-hidden="true"></span>' + (killOn ? 'AI PAUSED' : 'Autonomous Guardrails Active') + '</span>' +
            '<div class="segmented" role="group" aria-label="Active operator role">' +
              '<button type="button" class="seg-btn' + (isOwner ? ' active' : '') + '" data-set-role="Owner">Owner / MD</button>' +
              '<button type="button" class="seg-btn' + (!isOwner ? ' active' : '') + '" data-set-role="Front Desk">Front Desk</button>' +
            '</div>' +
            (!isOwner ? '<span class="role-locked-note">Front Desk view — Owner controls locked &amp; audited</span>' : '') +
          '</div>' +
          '<button type="button" class="btn btn-sm ' + (killOn ? 'btn-primary' : 'btn-danger') + '" data-toggle-killswitch' + (!isOwner ? ' disabled title="Owner role required"' : '') + '>' +
            ICONS.lock + (killOn ? 'Resume Autonomous AI' : 'Pause All AI Writes') +
          '</button>' +
        '</section>' +

        '<section class="health-grid" aria-label="Integration health">' +
          '<article class="card card-body form-stack" style="gap:8px;">' +
            '<div class="flex-between"><strong style="font-size:13px;">Google Calendar</strong><span class="pill ' + (st.automations.gcalTwoWayLock ? 'pill-ok' : 'pill-muted') + '">' + (st.automations.gcalTwoWayLock ? '2-Way Lock' : 'Paused') + '</span></div>' +
            '<span class="cell-secondary cell-wrap">Prevents room/device double-booking across all providers.</span>' +
            '<div class="toggle-row" style="padding-top:8px;border-top:1px solid var(--border-subtle);"><span style="font-size:12px;">Enforce Slot Lock</span><label class="switch"><input type="checkbox" aria-label="Enforce Google Calendar 2-way slot lock" data-auto-toggle="gcalTwoWayLock"' + (st.automations.gcalTwoWayLock ? ' checked' : '') + (!isOwner ? ' disabled' : '') + ' /><span class="switch-track"></span></label></div>' +
          '</article>' +

          '<article class="card card-body form-stack" style="gap:8px;">' +
            '<div class="flex-between"><strong style="font-size:13px;">Google Sheets Sync</strong><span class="pill ' + (st.automations.sheetsSync ? 'pill-ok' : 'pill-muted') + '">' + (st.automations.sheetsSync ? '0 Drift' : 'Paused') + '</span></div>' +
            '<span class="cell-secondary cell-wrap">' + st.bookings.length + ' rows logged · post-write read-back verified.</span>' +
            '<div class="toggle-row" style="padding-top:8px;border-top:1px solid var(--border-subtle);"><span style="font-size:12px;">Auto-Append Bookings</span><label class="switch"><input type="checkbox" aria-label="Auto-append bookings to Google Sheets" data-auto-toggle="sheetsSync"' + (st.automations.sheetsSync ? ' checked' : '') + (!isOwner ? ' disabled' : '') + ' /><span class="switch-track"></span></label></div>' +
          '</article>' +

          '<article class="card card-body form-stack" style="gap:8px;">' +
            '<div class="flex-between"><strong style="font-size:13px;">Twilio 2-Way SMS</strong><span class="pill ' + (st.automations.smsVerification ? 'pill-ok' : 'pill-muted') + '">' + (st.automations.smsVerification ? 'Live' : 'Paused') + '</span></div>' +
            '<span class="cell-secondary cell-wrap">6-digit OTP slot lock, 48h/24h/2h confirm cadence &amp; ETA alerts.</span>' +
            '<div class="toggle-row" style="padding-top:8px;border-top:1px solid var(--border-subtle);"><span style="font-size:12px;">SMS Verification</span><label class="switch"><input type="checkbox" aria-label="Enable Twilio SMS verification" data-auto-toggle="smsVerification"' + (st.automations.smsVerification ? ' checked' : '') + (!isOwner ? ' disabled' : '') + ' /><span class="switch-track"></span></label></div>' +
          '</article>' +

          '<article class="card card-body form-stack" style="gap:8px;">' +
            '<div class="flex-between"><strong style="font-size:13px;">Meta Official Webhook</strong><span class="pill ' + (st.automations.metaWebhook ? 'pill-ok' : 'pill-muted') + '">' + (st.automations.metaWebhook ? 'HMAC OK' : 'Paused') + '</span></div>' +
            '<span class="cell-secondary cell-wrap">Instagram &amp; Messenger official bridge · auto-pauses on staff reply.</span>' +
            '<div class="toggle-row" style="padding-top:8px;border-top:1px solid var(--border-subtle);"><span style="font-size:12px;">Inbound DM Webhook</span><label class="switch"><input type="checkbox" aria-label="Enable Meta webhook" data-auto-toggle="metaWebhook"' + (st.automations.metaWebhook ? ' checked' : '') + (!isOwner ? ' disabled' : '') + ' /><span class="switch-track"></span></label></div>' +
          '</article>' +
        '</section>' +

        '<section class="protocol-bar">' +
          '<div class="protocol-steps">' +
            '<div class="p-step"><span class="p-step-num">01</span><span><strong>Tier 1 · Write</strong> (GCal + Sheets)</span></div>' +
            '<span aria-hidden="true" style="color:var(--ink-tertiary);">&rarr;</span>' +
            '<div class="p-step"><span class="p-step-num">02</span><span><strong>Tier 2 · Read-Back</strong> (0 blank cells)</span></div>' +
            '<span aria-hidden="true" style="color:var(--ink-tertiary);">&rarr;</span>' +
            '<div class="p-step"><span class="p-step-num">03</span><span><strong>Tier 3 · Audit</strong> (PII masked)</span></div>' +
          '</div>' +
          '<div class="flex-row">' +
            '<button type="button" class="btn btn-sm" data-sim-retry>Simulate 503 Retry</button>' +
            '<button type="button" class="btn btn-sm" data-sim-dup-webhook>Replay Duplicate Webhook</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-run-verify>Run Live Verification</button>' +
          '</div>' +
        '</section>' +

        '<section class="gov-split">' +
          '<div class="card">' +
            '<div class="card-header">' +
              '<div><h3 class="card-title">Human-in-the-Loop Approval Queue</h3><p class="card-sub">Executes downstream state only on Owner / MD sign-off.</p></div>' +
              '<div class="segmented" role="group" aria-label="Approval tabs">' +
                '<button type="button" class="seg-btn' + (ui.opsApprovalTab === 'pending' ? ' active' : '') + '" data-ops-aptab="pending">Pending (' + st.approvals.length + ')</button>' +
                '<button type="button" class="seg-btn' + (ui.opsApprovalTab === 'resolved' ? ' active' : '') + '" data-ops-aptab="resolved">Resolved (' + st.resolvedApprovals.length + ')</button>' +
              '</div>' +
            '</div>' +
            '<div class="attention-list">' + approvalListHtml + '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header"><div><h3 class="card-title">Scoped Tool Permission Matrix</h3><p class="card-sub">Cloud Firestore RBAC · Zero-PHI Chat Boundary · Active Role: <strong>' + esc(cfg.role) + '</strong></p></div></div>' +
            '<div class="table-scroll">' +
              '<table class="data-table perm-matrix-table">' +
                '<thead><tr><th scope="col">Tool</th><th scope="col">AI Agent</th><th scope="col">Front Desk</th><th scope="col">Owner / MD</th></tr></thead>' +
                '<tbody>' +
                  permissions.map(function (pm) {
                    return '<tr><td class="mono" style="font-size:11.5px;font-weight:600;">' + esc(pm.tool) + '</td><td>' + permPill(pm.ai) + '</td><td>' + permPill(pm.desk) + '</td><td>' + permPill(pm.owner) + '</td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div><h3 class="card-title">Append-Only Execution Audit Log</h3><p class="card-sub">Click any row for correlated trace_id, masked PII payload, and decision code.</p></div>' +
            '<div class="audit-toolbar">' +
              '<label for="opsSearch" class="visually-hidden">Search audit log</label>' +
              '<input id="opsSearch" type="search" class="input input-sm" style="width:170px;" placeholder="Search trace, code..." value="' + esc(ui.opsSearch) + '" />' +
              '<label for="opsStatusSel" class="visually-hidden">Filter status</label>' +
              '<select id="opsStatusSel" class="select select-sm" style="width:120px;">' +
                '<option value="all"' + (ui.opsStatusFilter === 'all' ? ' selected' : '') + '>All Status</option>' +
                ['VERIFIED', 'OK', 'PAUSED', 'RETRY', 'DEDUPED', 'DENIED'].map(function (s) {
                  return '<option value="' + s + '"' + (ui.opsStatusFilter === s ? ' selected' : '') + '>' + s + '</option>';
                }).join('') +
              '</select>' +
              '<div class="segmented" role="group" aria-label="Filter log tier">' +
                '<button type="button" class="seg-btn' + (ui.opsFilter === 'all' ? ' active' : '') + '" data-ops-filter="all">All (' + st.logs.length + ')</button>' +
                '<button type="button" class="seg-btn' + (ui.opsFilter === 'write' ? ' active' : '') + '" data-ops-filter="write">Writes</button>' +
                '<button type="button" class="seg-btn' + (ui.opsFilter === 'verify' ? ' active' : '') + '" data-ops-filter="verify">Verify/Dedup</button>' +
                '<button type="button" class="seg-btn' + (ui.opsFilter === 'sms' ? ' active' : '') + '" data-ops-filter="sms">SMS/Waitlist</button>' +
                '<button type="button" class="seg-btn' + (ui.opsFilter === 'guard' ? ' active' : '') + '" data-ops-filter="guard">Guardrails</button>' +
              '</div>' +
              '<button type="button" class="btn btn-sm" data-export-logs' + (!isOwner ? ' disabled title="Owner role required"' : '') + '>' + ICONS.download + ' Export JSON</button>' +
            '</div>' +
          '</div>' +
          '<div class="table-scroll" tabindex="0" role="region" aria-label="Execution audit log table">' +
            '<table class="data-table">' +
              '<thead><tr><th scope="col">Status</th><th scope="col">Time</th><th scope="col">Event &amp; Target</th><th scope="col">Tier</th><th scope="col">Actor</th><th scope="col" style="text-align:right;">Latency</th></tr></thead>' +
              '<tbody>' + logRows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  // ---------- VIEW 7: Settings & Reservation Policy ----------
  function renderSettings() {
    var st = engine.state;
    var cfg = st.config;
    var pol = st.reservationPolicy;
    var isOwner = engine.isOwner();
    var dis = !isOwner ? ' disabled' : '';

    return (
      '<div class="page-wrap">' +
        (!isOwner ? '<div class="role-locked-note">Viewing as <strong>Front Desk Coordinator</strong> — workspace policy, identity, and catalog edits require Owner / Medical Director role.</div>' : '') +

        '<div class="gov-split">' +
          '<div class="card">' +
            '<div class="card-header"><div><h3 class="card-title">Clinic Identity &amp; Public Presence</h3><p class="card-sub">Synced live across Command Center, Booking Portal, and QR Standee.</p></div></div>' +
            '<form id="settingsIdentityForm" class="card-body form-stack">' +
              '<label class="field"><span class="field-label">Clinic Name</span><input id="setClinicName" class="input" value="' + esc(cfg.clinicName) + '"' + dis + ' /></label>' +
              '<div class="form-grid-2">' +
                '<label class="field"><span class="field-label">Branch / Suite</span><input id="setBranch" class="input" value="' + esc(cfg.branch) + '"' + dis + ' /></label>' +
                '<label class="field"><span class="field-label">Public Booking Domain</span><input id="setDomain" class="input mono" value="' + esc(cfg.domain) + '"' + dis + ' /></label>' +
              '</div>' +
              '<div class="form-grid-2">' +
                '<label class="field"><span class="field-label">Medical Director / Lead</span><input id="setStaffName" class="input" value="' + esc(cfg.staffName) + '"' + dis + ' /></label>' +
                '<label class="field"><span class="field-label">Operating Hours &amp; TZ</span><input id="setHours" class="input" value="' + esc(cfg.hours) + '"' + dis + ' /></label>' +
              '</div>' +
              '<label class="field"><span class="field-label">Pre-Visit Patient Prep Note</span><textarea id="setPrepNote" class="textarea" rows="2"' + dis + '>' + esc(cfg.prepNote) + '</textarea></label>' +
              '<div class="flex-between">' +
                '<div class="segmented" role="group" aria-label="Switch access level">' +
                  '<button type="button" class="seg-btn' + (isOwner ? ' active' : '') + '" data-set-role="Owner">Owner / MD</button>' +
                  '<button type="button" class="seg-btn' + (!isOwner ? ' active' : '') + '" data-set-role="Front Desk">Front Desk</button>' +
                '</div>' +
                '<button type="submit" class="btn btn-sm btn-primary"' + dis + '>Save Identity</button>' +
              '</div>' +
            '</form>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header"><div><h3 class="card-title">Reservation Lock &amp; Reminder Policy</h3><p class="card-sub">Prevent no-shows with SMS verification, 2-way reminders &amp; waitlist backfill.</p></div></div>' +
            '<div class="card-body form-stack">' +
              '<div class="toggle-row">' +
                '<div class="cell-stack"><span class="cell-primary">Require 6-Digit SMS OTP Verification</span><span class="cell-secondary">Verifies mobile ownership before confirming any room (pay in-clinic).</span></div>' +
                '<label class="switch"><input type="checkbox" aria-label="Require 6-digit SMS OTP verification" data-pol-toggle="requireSmsOtp"' + (pol.requireSmsOtp ? ' checked' : '') + dis + ' /><span class="switch-track"></span></label>' +
              '</div>' +

              '<div class="field">' +
                '<span class="field-label">2-Way SMS Reminder Cadence (Reply 1 Confirm / 2 Reschedule)</span>' +
                '<div class="cadence-pills">' +
                  ['48h', '24h', '2h'].map(function (c) {
                    var on = pol.reminderCadence.indexOf(c) !== -1;
                    return '<label class="cadence-chip' + (on ? ' active' : '') + '"><input type="checkbox" data-pol-cadence="' + c + '"' + (on ? ' checked' : '') + dis + ' /><span>' + c + ' prior</span></label>';
                  }).join('') +
                '</div>' +
              '</div>' +

              '<div class="form-grid-2">' +
                '<label class="field"><span class="field-label">Unconfirmed Soft-Hold Auto-Release (Hours)</span><input id="setAutoRelease" type="number" min="1" max="24" class="input tabular" value="' + pol.autoReleaseHours + '"' + dis + ' /></label>' +
                '<label class="field"><span class="field-label">Free Self-Reschedule Window (Hours)</span><input id="setReschedWindow" type="number" min="4" max="72" class="input tabular" value="' + pol.freeRescheduleHours + '"' + dis + ' /></label>' +
              '</div>' +

              '<div class="toggle-row">' +
                '<div class="cell-stack"><span class="cell-primary">Automatic Waitlist Backfill</span><span class="cell-secondary">Instantly alerts ranked waitlist matches when a soft-hold expires or cancels.</span></div>' +
                '<label class="switch"><input type="checkbox" aria-label="Automatic waitlist backfill" data-pol-toggle="autoWaitlistBackfill"' + (pol.autoWaitlistBackfill ? ' checked' : '') + dis + ' /><span class="switch-track"></span></label>' +
              '</div>' +

              '<div class="policy-callout" style="font-size:12px;color:var(--ink-secondary);">' +
                '<strong style="color:var(--accent-primary);">Zero-PHI Chat Boundary &amp; Clinical Safety</strong>' +
                '<span>Booking portal and chat channels collect scheduling logistics only — no diagnoses, clinical charts, or card numbers stored. Contraindication queries auto-pause AI for RN/MD review. Production stack: Cloud Firestore + Identity Platform + Cloud Run.</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header">' +
            '<div><h3 class="card-title">Approved Service &amp; Price Catalog (USD)</h3><p class="card-sub">AI Concierge is locked strictly to these approved treatments and rates.</p></div>' +
            '<button type="button" class="btn btn-sm btn-primary" data-open-addservice' + dis + '>' + ICONS.plus + ' Add Treatment</button>' +
          '</div>' +
          '<div class="table-scroll">' +
            '<table class="data-table">' +
              '<thead><tr><th scope="col">Service</th><th scope="col">Assigned Room / Provider</th><th scope="col">Duration</th><th scope="col" style="text-align:right;">Price (USD)</th><th scope="col" style="text-align:right;">Edit</th></tr></thead>' +
              '<tbody>' +
                st.treatments.map(function (t) {
                  var pr = engine.getProvider(t.providerId);
                  if (ui.editingSvcId === t.id && isOwner) {
                    return '<tr>' +
                      '<td><input id="editSvcName" class="input input-sm" value="' + esc(t.name) + '" /></td>' +
                      '<td class="cell-secondary">' + esc(pr.name + ' · ' + pr.resource) + '</td>' +
                      '<td><input id="editSvcDur" type="number" min="15" max="180" step="5" class="input input-sm tabular" style="width:80px;" value="' + esc(t.durationMin) + '" /></td>' +
                      '<td style="text-align:right;"><input id="editSvcPrice" type="number" min="0" step="5" class="input input-sm tabular" style="width:90px;margin-left:auto;" value="' + esc(t.priceUsd) + '" /></td>' +
                      '<td style="text-align:right;"><div class="row-actions"><button type="button" class="btn btn-xs btn-primary" data-save-svc="' + esc(t.id) + '">Save</button><button type="button" class="btn btn-xs" data-cancel-svc>Cancel</button></div></td>' +
                    '</tr>';
                  }
                  return '<tr>' +
                    '<td class="cell-primary">' + esc(t.name) + '</td>' +
                    '<td class="cell-secondary">' + esc(pr.name + ' · ' + pr.resource) + '</td>' +
                    '<td class="tabular">' + esc(t.duration) + '</td>' +
                    '<td class="tabular" style="text-align:right;font-weight:600;">' + esc(fmtUsd(t.priceUsd)) + '</td>' +
                    '<td style="text-align:right;"><button type="button" class="btn btn-xs" data-edit-svc="' + esc(t.id) + '"' + dis + '>Edit</button></td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Providers, Suites &amp; Equipment Resources</h3></div>' +
          '<div class="card-body" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">' +
            st.providers.map(function (pr) {
              return (
                '<div class="card card-body" style="padding:12px 14px;background:var(--bg-surface-subtle);display:flex;gap:10px;align-items:center;">' +
                  '<span class="avatar avatar-md ' + esc(pr.avatarCls) + '" aria-hidden="true">' + esc(pr.initials) + '</span>' +
                  '<div class="cell-stack" style="flex:1;"><span class="cell-primary">' + esc(pr.name) + '</span><span class="cell-secondary">' + esc(pr.role) + '</span><span class="pill pill-ok" style="align-self:flex-start;margin-top:3px;">Locked: ' + esc(pr.resource) + '</span></div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ---------- Slide-Over Context Drawers ----------
  function openDrawer(spec) {
    if (!ui.drawer) ui.drawerLastFocus = document.activeElement;
    ui.drawer = spec;
    ui.drawerRescheduleOpen = false;
    renderDrawer();
    dom.scrim.classList.add('open');
    dom.drawer.classList.add('open');
    dom.drawer.removeAttribute('inert');
    dom.drawer.setAttribute('aria-hidden', 'false');
    var closeBtn = dom.drawer.querySelector('[data-close-drawer]');
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer() {
    if (!ui.drawer) return;
    ui.drawer = null;
    dom.drawer.classList.remove('open');
    dom.drawer.setAttribute('inert', '');
    dom.drawer.setAttribute('aria-hidden', 'true');
    if (!dom.cmdModal.open && !document.body.classList.contains('mobile-nav-open')) {
      dom.scrim.classList.remove('open');
    }
    if (ui.drawerLastFocus && typeof ui.drawerLastFocus.focus === 'function') {
      ui.drawerLastFocus.focus();
      ui.drawerLastFocus = null;
    }
  }

  function refreshQuickBookSlots() {
    var dEl = document.getElementById('qbDate');
    var pEl = document.getElementById('qbProvider');
    var tEl = document.getElementById('qbTime');
    var hintEl = document.getElementById('qbLockHint');
    if (!dEl || !pEl || !tEl) return;
    var date = dEl.value;
    var provId = pEl.value;
    var prevVal = tEl.value;
    tEl.innerHTML = TIME_SLOTS.map(function (s) {
      var who = engine.findPatientAtSlot(date, s, provId);
      return '<option value="' + esc(s) + '"' + (who ? ' disabled' : '') + '>' + esc(s + (who ? ' (Booked — ' + who + ')' : ' — Available')) + '</option>';
    }).join('');
    var openOpt = Array.prototype.find.call(tEl.options, function (o) { return !o.disabled && o.value === prevVal; }) ||
      Array.prototype.find.call(tEl.options, function (o) { return !o.disabled; });
    if (openOpt) tEl.value = openOpt.value;
    if (hintEl) {
      var prov = engine.getProvider(provId);
      hintEl.textContent = openOpt ? ('✓ ' + prov.resource + ' available at ' + openOpt.value) : ('All slots locked on ' + date + ' for ' + prov.resource);
      hintEl.className = 'pill ' + (openOpt ? 'pill-ok' : 'pill-warn');
    }
  }

  function renderDrawer() {
    var d = ui.drawer;
    if (!d) return;
    var st = engine.state;
    var cfg = st.config;

    if (d.type === 'booking') {
      var b = st.bookings.find(function (x) { return x.id === d.id; });
      if (!b) { closeDrawer(); return; }
      var pt = engine.getPatient(b.patientId);
      var svc = engine.getService(b.serviceId);
      var prov = engine.getProvider(b.providerId);
      var curIdx = STATUS_FLOW.indexOf(b.status);
      var nextSt = nextStatusLabel(b.status);
      var isTerminal = b.status === 'Cancelled' || b.status === 'No-Show';

      dom.drawerTitle.textContent = b.code + ' · ' + (pt ? pt.name : 'Patient');
      dom.drawerSub.textContent = svc.name + ' (' + fmtUsd(svc.priceUsd) + ' · payable in-clinic)';
      dom.drawerBody.innerHTML =
        (isTerminal
          ? '<div class="role-locked-note" style="background:var(--status-err-bg);border-color:var(--status-err-border);color:var(--status-err-fg);">This appointment is marked <strong>' + esc(b.status) + '</strong> — room released from active grid.</div>'
          : '<div class="stepper">' +
              STATUS_FLOW.map(function (step, i) {
                var cls = i < curIdx ? 'done' : (i === curIdx ? 'current' : '');
                return '<div class="step-node ' + cls + '">' + esc(step) + '</div>';
              }).join('') +
            '</div>') +
        '<div class="card card-body form-stack" style="gap:8px;font-size:13px;">' +
          '<div class="flex-between"><span class="cell-secondary">Schedule</span><strong>' + esc(b.date + ' · ' + b.timeSlot) + '</strong></div>' +
          '<div class="flex-between"><span class="cell-secondary">Provider &amp; Room</span><strong>' + esc(prov.name + ' · ' + prov.resource) + '</strong></div>' +
          '<div class="flex-between"><span class="cell-secondary">Source</span><strong>' + esc(b.source) + '</strong></div>' +
          '<div class="flex-between"><span class="cell-secondary">Reservation Lock</span>' + lockBadgeHtml(b) + '</div>' +
          (b.otpRef ? '<div class="flex-between"><span class="cell-secondary">SMS OTP Ref</span><span class="mono">' + esc(b.otpRef) + '</span></div>' : '') +
          '<div class="flex-between"><span class="cell-secondary">Readiness</span><div class="readiness-chips">' +
            '<span class="r-chip ' + (b.otpVerified ? 'done' : 'warn') + '">' + (b.otpVerified ? '✓' : '!') + ' OTP</span>' +
            '<span class="r-chip ' + (b.intakeDone ? 'done' : 'warn') + '">' + (b.intakeDone ? '✓' : '!') + ' Intake</span>' +
            '<span class="r-chip ' + (b.consentDone ? 'done' : 'warn') + '">' + (b.consentDone ? '✓' : '!') + ' Consent</span>' +
          '</div></div>' +
        '</div>' +
        (!isTerminal && b.confirmStage !== 'sms_confirmed'
          ? '<div class="policy-callout">' +
              '<strong style="font-size:12.5px;color:var(--accent-primary);">SMS Confirmation Actions</strong>' +
              '<span style="font-size:12px;color:var(--ink-secondary);">' + (b.nudgeCount ? 'Last SMS nudge sent ' + esc(b.lastNudgeAt) + ' (#' + b.nudgeCount + ').' : 'No SMS confirmation nudge sent yet.') + '</span>' +
              '<div class="flex-row">' +
                '<button type="button" class="btn btn-xs btn-primary" data-nudge-booking="' + esc(b.id) + '">Send Confirmation Nudge</button>' +
                '<button type="button" class="btn btn-xs" data-confirm-sms="' + esc(b.id) + '">Mark SMS Confirmed ("1")</button>' +
              '</div>' +
            '</div>'
          : '') +
        (!isTerminal
          ? '<div class="card card-body form-stack" style="gap:8px;">' +
              '<div class="flex-between"><span class="context-title">Move / Reschedule Slot</span><button type="button" class="btn btn-xs" data-drawer-toggle-resched>' + (ui.drawerRescheduleOpen ? 'Hide' : 'Reschedule') + '</button></div>' +
              (ui.drawerRescheduleOpen
                ? '<form id="drawerReschedForm" class="form-stack" style="gap:10px;">' +
                    '<div class="form-grid-2">' +
                      '<label class="field"><span class="field-label">New Date</span><select id="rsDate" class="select select-sm">' + DATES.map(function (dt) { return '<option value="' + esc(dt.id) + '"' + (dt.id === b.date ? ' selected' : '') + '>' + esc(dt.label) + '</option>'; }).join('') + '</select></label>' +
                      '<label class="field"><span class="field-label">New Time</span><select id="rsTime" class="select select-sm">' + TIME_SLOTS.map(function (s) { return '<option value="' + esc(s) + '"' + (s === b.timeSlot ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></label>' +
                    '</div>' +
                    '<label class="field"><span class="field-label">Provider / Room</span><select id="rsProv" class="select select-sm">' + st.providers.map(function (pr) { return '<option value="' + esc(pr.id) + '"' + (pr.id === b.providerId ? ' selected' : '') + '>' + esc(pr.name + ' · ' + pr.resource) + '</option>'; }).join('') + '</select></label>' +
                    '<button type="submit" class="btn btn-xs btn-primary" style="align-self:flex-start;">Move &amp; Re-Sync Calendar</button>' +
                  '</form>'
                : '') +
            '</div>'
          : '') +
        (pt
          ? '<div class="card card-body form-stack" style="gap:8px;">' +
              '<div class="context-title">Patient &amp; Reliability</div>' +
              '<div class="patient-cell"><span class="avatar avatar-md ' + esc(pt.avatarCls) + '" aria-hidden="true">' + esc(initials(pt.name)) + '</span><div class="cell-stack"><span class="cell-primary">' + esc(pt.name) + '</span><span class="cell-secondary">' + esc(pt.phone) + '</span></div></div>' +
              '<div class="flex-row">' +
                '<span class="pill ' + (b.consentDone ? 'pill-ok' : 'pill-warn') + '">' + (b.consentDone ? '✓ Privacy Signed' : '! Pending Consent') + '</span>' +
                '<span class="pill pill-' + engine.getPatientShowRate(pt).tier + '">' + esc(engine.getPatientShowRate(pt).label) + '</span>' +
                '<button type="button" class="btn btn-xs" data-open-patient="' + esc(pt.id) + '">View Profile &rarr;</button>' +
              '</div>' +
            '</div>'
          : '');

      dom.drawerFoot.innerHTML =
        (!isTerminal && b.status !== 'Completed'
          ? '<button type="button" class="btn btn-sm btn-danger-outline" data-drawer-cancel="' + esc(b.id) + '">Release to Waitlist</button>' +
            (b.status !== 'Pending' ? '<button type="button" class="btn btn-sm" data-mark-noshow="' + esc(b.id) + '">Mark No-Show</button>' : '')
          : '') +
        (nextSt
          ? '<button type="button" class="btn btn-sm btn-primary" data-advance-booking="' + esc(b.id) + '">Mark ' + esc(nextSt) + '</button>'
          : '<button type="button" class="btn btn-sm" data-close-drawer>Close</button>');
      return;
    }

    if (d.type === 'quickbook') {
      var preDate = d.date || ui.scheduleDate || 'Tomorrow';
      var preSvc = d.serviceId ? engine.getService(d.serviceId) : (d.providerId ? (st.treatments.find(function (t) { return t.providerId === d.providerId; }) || st.treatments[0]) : st.treatments[0]);
      var preProv = d.providerId || preSvc.providerId;
      var prePt = d.patientId ? engine.getPatient(d.patientId) : null;

      dom.drawerTitle.textContent = 'New Appointment';
      dom.drawerSub.textContent = 'Pay in-clinic · enforces 2-way room lock & 3-tier Google sync.';
      dom.drawerBody.innerHTML =
        '<form id="quickBookForm" class="form-stack">' +
          '<input type="hidden" id="qbPatientId" value="' + esc(prePt ? prePt.id : '') + '" />' +
          '<label class="field"><span class="field-label">Patient Full Name</span><input id="qbName" class="input" required value="' + esc(prePt ? prePt.name : '') + '" placeholder="e.g. Olivia Grant" /></label>' +
          '<label class="field"><span class="field-label">Mobile Phone (US SMS)</span><input id="qbContact" type="tel" class="input" required value="' + esc(prePt ? prePt.phone : '') + '" placeholder="+1 (512) 555-0188" /></label>' +
          '<label class="field"><span class="field-label">Treatment</span><select id="qbService" class="select">' +
            st.treatments.map(function (t) {
              return '<option value="' + esc(t.id) + '"' + (t.id === preSvc.id ? ' selected' : '') + '>' + esc(t.name + ' — ' + fmtUsd(t.priceUsd) + ' (' + t.duration + ')') + '</option>';
            }).join('') +
          '</select></label>' +
          '<label class="field"><span class="field-label">Provider &amp; Room / Machine</span><select id="qbProvider" class="select">' +
            st.providers.map(function (pr) {
              return '<option value="' + esc(pr.id) + '"' + (pr.id === preProv ? ' selected' : '') + '>' + esc(pr.name + ' · ' + pr.resource) + '</option>';
            }).join('') +
          '</select></label>' +
          '<div class="form-grid-2">' +
            '<label class="field"><span class="field-label">Date</span><select id="qbDate" class="select">' +
              DATES.map(function (dt) { return '<option value="' + esc(dt.id) + '"' + (dt.id === preDate ? ' selected' : '') + '>' + esc(dt.label) + '</option>'; }).join('') +
            '</select></label>' +
            '<label class="field"><span class="field-label">Time Slot</span><select id="qbTime" class="select"></select></label>' +
          '</div>' +
          '<span id="qbLockHint" class="pill pill-ok" style="align-self:flex-start;">Checking room lock...</span>' +
          '<label class="check-row"><input id="qbOtpVerified" type="checkbox" checked /><span>SMS OTP Verified (confirms room immediately · pay in-clinic)</span></label>' +
          '<label class="check-row"><input id="qbEnrollCadence" type="checkbox" checked /><span>Enroll in automated 48h / 24h / 2h 2-way SMS reminders</span></label>' +
        '</form>';
      dom.drawerFoot.innerHTML =
        '<button type="button" class="btn btn-sm" data-close-drawer>Cancel</button>' +
        '<button type="submit" form="quickBookForm" class="btn btn-sm btn-primary">Confirm &amp; Lock Slot</button>';
      refreshQuickBookSlots();
      return;
    }

    if (d.type === 'patient') {
      var ptObj = engine.getPatient(d.id);
      if (!ptObj) { closeDrawer(); return; }
      var sr = engine.getPatientShowRate(ptObj);
      var noteObj = engine.getInternalNote(ptObj.id);
      var ptBookings = st.bookings.filter(function (x) { return x.patientId === ptObj.id; });
      var linkedThread = st.threads.find(function (t) { return t.patientId === ptObj.id; });

      dom.drawerTitle.textContent = ptObj.name;
      dom.drawerSub.textContent = ptObj.phone + ' · LTV ' + fmtUsd(engine.getPatientLtv(ptObj));

      var pkgCard = '';
      if (ptObj.pkg) {
        var cells = [];
        for (var i = 1; i <= ptObj.pkg.total; i++) {
          cells.push('<div class="punch-cell' + (i <= ptObj.pkg.used ? ' used' : '') + '">' + (i <= ptObj.pkg.used ? '✓' : i) + '</div>');
        }
        var rem = ptObj.pkg.total - ptObj.pkg.used;
        pkgCard =
          '<div class="card card-body form-stack" style="gap:10px;">' +
            '<div class="flex-between"><strong style="font-size:13.5px;">' + esc(ptObj.pkg.name) + '</strong><span class="pill pill-accent tabular">' + rem + ' left</span></div>' +
            '<div class="punch-grid">' + cells.join('') + '</div>' +
            '<div class="flex-between" style="padding-top:8px;border-top:1px solid var(--border-subtle);">' +
              '<span class="cell-secondary">Expires ' + esc(ptObj.pkg.expires) + '</span>' +
              '<div class="flex-row">' +
                '<button type="button" class="btn btn-xs" data-undo-pkg="' + esc(ptObj.id) + '"' + (ptObj.pkg.used <= 0 ? ' disabled' : '') + '>Undo +1</button>' +
                '<button type="button" class="btn btn-xs btn-primary" data-redeem-pkg="' + esc(ptObj.id) + '"' + (rem <= 0 ? ' disabled' : '') + '>Redeem 1 Session</button>' +
              '</div>' +
            '</div>' +
          '</div>';
      } else {
        pkgCard =
          '<div class="card card-body flex-between">' +
            '<div class="cell-stack"><span class="cell-primary">No active package</span><span class="cell-secondary">Enroll a multi-session pack for recurring visits.</span></div>' +
            '<button type="button" class="btn btn-xs" data-assign-pkg="' + esc(ptObj.id) + '">Assign 6-Pack</button>' +
          '</div>';
      }

      dom.drawerBody.innerHTML =
        '<div class="flex-row" style="gap:6px;">' +
          '<span class="pill ' + (ptObj.consent ? 'pill-ok' : 'pill-warn') + '">' + (ptObj.consent ? '✓ Privacy On File' : '! Consent Pending') + '</span>' +
          '<span class="pill ' + (ptObj.smsOptIn ? 'pill-ok' : 'pill-muted') + '">' + (ptObj.smsOptIn ? '✓ SMS Opt-In' : 'No SMS Opt-In') + '</span>' +
          '<span class="pill pill-' + sr.tier + ' tabular">' + esc(sr.label) + '</span>' +
          ptObj.tags.map(function (t) { return '<span class="pill pill-muted">' + esc(t) + '</span>'; }).join('') +
        '</div>' +
        (ptObj.recallDue
          ? '<div class="guardrail-banner" style="border-radius:var(--radius-md);border:1px solid var(--status-warn-border);">' +
              '<span><strong>Recall Due:</strong> ' + (ptObj.lastVisitDaysAgo || 45) + 'd since last visit (interval ' + ptObj.recallIntervalDays + 'd).</span>' +
              '<button type="button" class="btn btn-xs btn-primary" data-send-recall="' + esc(ptObj.id) + '">Send Recall SMS</button>' +
            '</div>'
          : '') +
        pkgCard +
        '<div class="card card-body form-stack" style="gap:8px;">' +
          '<div class="flex-between"><span class="context-title">Internal Scheduling Note</span><span class="staff-only-lock">' + ICONS.lock + ' Staff Only</span></div>' +
          '<textarea id="ptNoteInput" class="textarea" rows="3">' + esc(noteObj.text) + '</textarea>' +
          '<div class="macro-strip">' +
            '<button type="button" class="prompt-chip" data-append-note="SMS Confirm Required. ">+ SMS Confirm Required</button>' +
            '<button type="button" class="prompt-chip" data-append-note="Prefers afternoon slots. ">+ Afternoon Only</button>' +
            '<button type="button" class="prompt-chip" data-append-note="Arrive 10m early for prep. ">+ 10m Prep</button>' +
          '</div>' +
          '<div class="flex-between">' +
            '<span class="cell-secondary" style="font-size:11px;">Updated by ' + esc(noteObj.updatedBy + ' · ' + noteObj.updatedAt) + '</span>' +
            '<button type="button" class="btn btn-xs" data-save-pt-note="' + esc(ptObj.id) + '">Save Note</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header"><h4 class="card-title">Appointment History (' + ptBookings.length + ')</h4></div>' +
          '<div class="compact-feed">' +
            (ptBookings.length
              ? ptBookings.map(function (bk) {
                  var s = engine.getService(bk.serviceId);
                  return '<button type="button" class="feed-row" data-open-booking="' + esc(bk.id) + '"><div class="cell-stack"><span class="cell-primary">' + esc(s.name) + '</span><span class="cell-secondary">' + esc(bk.date + ' · ' + bk.timeSlot + ' · ' + bk.code) + '</span></div>' + statusBadgeHtml(bk.status) + '</button>';
                }).join('')
              : '<div class="empty-calm">No appointments logged yet.</div>') +
          '</div>' +
        '</div>';

      dom.drawerFoot.innerHTML =
        (linkedThread ? '<button type="button" class="btn btn-sm" data-jump-thread="' + esc(linkedThread.id) + '">Message in Inbox</button>' : '') +
        '<button type="button" class="btn btn-sm btn-primary" data-quickbook-for="' + esc(ptObj.id) + '">Book Appointment</button>';
      return;
    }

    if (d.type === 'log') {
      var lg = st.logs.find(function (x) { return x.id === d.id; });
      if (!lg) { closeDrawer(); return; }
      var traceSiblings = st.logs.filter(function (x) { return x.traceId === lg.traceId && x.id !== lg.id; });
      dom.drawerTitle.textContent = lg.action;
      dom.drawerSub.textContent = lg.tier + ' · ' + lg.time + ' · ' + lg.latencyMs + 'ms';
      dom.drawerBody.innerHTML =
        '<div class="flex-row"><span class="mono-tag ' + logTagCls(lg.status) + '">' + esc(lg.status) + '</span><span class="mono-tag muted">' + esc(lg.decisionCode) + '</span><span class="cell-secondary cell-wrap">' + esc(lg.target) + '</span></div>' +
        '<div class="card card-body form-stack" style="gap:6px;font-size:12px;">' +
          '<div class="flex-between"><span class="cell-secondary">Trace ID</span><span class="mono">' + esc(lg.traceId) + '</span></div>' +
          '<div class="flex-between"><span class="cell-secondary">Actor</span><span>' + esc(lg.actor + ' (' + lg.actorRole + ')') + '</span></div>' +
          '<div class="flex-between"><span class="cell-secondary">Tool</span><span class="mono">' + esc(lg.toolName) + '</span></div>' +
          '<div class="flex-between"><span class="cell-secondary">Idempotency Key</span><span class="mono">' + esc(lg.idempotencyKey) + '</span></div>' +
        '</div>' +
        '<div><div class="flex-between" style="margin-bottom:6px;"><span class="context-title">Execution Payload (PII-Masked)</span><button type="button" class="btn btn-xs" data-copy-json="' + esc(lg.id) + '">' + ICONS.copy + ' Copy JSON</button></div><pre class="json-pre">' + esc(JSON.stringify(lg.payload, null, 2)) + '</pre></div>' +
        (traceSiblings.length
          ? '<div class="card"><div class="card-header"><h4 class="card-title">Correlated Events (Same Trace)</h4></div><div class="compact-feed">' +
              traceSiblings.map(function (sb) {
                return '<button type="button" class="feed-row" data-open-log="' + esc(sb.id) + '"><div class="cell-stack"><span class="cell-primary" style="font-size:12.5px;">' + esc(sb.action) + '</span><span class="cell-secondary">' + esc(sb.tier) + '</span></div><span class="mono-tag ' + logTagCls(sb.status) + '">' + esc(sb.status) + '</span></button>';
              }).join('') +
            '</div></div>'
          : '');
      dom.drawerFoot.innerHTML = '<button type="button" class="btn btn-sm btn-primary" data-close-drawer>Done</button>';
      return;
    }

    if (d.type === 'addpatient') {
      dom.drawerTitle.textContent = 'Add Patient';
      dom.drawerSub.textContent = 'Create a US front-office CRM record with explicit consent tracking.';
      dom.drawerBody.innerHTML =
        '<form id="addPatientForm" class="form-stack">' +
          '<label class="field"><span class="field-label">Full Name *</span><input id="apName" class="input" required placeholder="e.g. Sophia Bennett" /></label>' +
          '<div class="form-grid-2">' +
            '<label class="field"><span class="field-label">Mobile Phone (US) *</span><input id="apPhone" type="tel" class="input" required placeholder="+1 (512) 555-0188" /></label>' +
            '<label class="field"><span class="field-label">Email (optional)</span><input id="apEmail" type="email" class="input" placeholder="sophia@example.com" /></label>' +
          '</div>' +
          '<div class="form-grid-2">' +
            '<label class="field"><span class="field-label">Segment Tag</span><select id="apTag" class="select"><option value="New Lead">New Lead</option><option value="Returning">Returning</option><option value="VIP">VIP</option></select></label>' +
            '<label class="field"><span class="field-label">Enroll Package (optional)</span><select id="apPkg" class="select"><option value="">Single Visit (None)</option><option value="Pico Laser 6-Session Pack|6">Pico Laser 6-Pack</option><option value="Hydrafacial Glow 4-Pack|4">Hydrafacial 4-Pack</option><option value="Collagen & Peptide 6-Pack|6">Peptide IV 6-Pack</option></select></label>' +
          '</div>' +
          '<label class="field"><span class="field-label">Internal Scheduling Note (Non-EMR)</span><textarea id="apNotes" class="textarea" rows="2" placeholder="Prefers morning appointments..."></textarea></label>' +
          '<div class="readiness-check-list">' +
            '<label class="check-row"><input id="apConsent" type="checkbox" /><span>Patient signed scheduling privacy notice</span></label>' +
            '<label class="check-row"><input id="apSmsOptIn" type="checkbox" /><span>Patient opted in to 2-way SMS reminders &amp; recalls (TCPA)</span></label>' +
          '</div>' +
          '<div id="apErr" role="alert" style="display:none;color:var(--status-err-fg);font-size:12px;"></div>' +
        '</form>';
      dom.drawerFoot.innerHTML =
        '<button type="button" class="btn btn-sm" data-close-drawer>Cancel</button>' +
        '<button type="submit" form="addPatientForm" class="btn btn-sm btn-primary">Add to Directory</button>';
      return;
    }

    if (d.type === 'delay') {
      dom.drawerTitle.textContent = 'Running-Late ETA Broadcast';
      dom.drawerSub.textContent = 'Proactively alert upcoming Today patients via Twilio SMS.';
      var remainingToday = st.bookings.filter(function (b) { return b.date === 'Today' && (b.status === 'Confirmed' || b.status === 'Pending'); });
      dom.drawerBody.innerHTML =
        '<form id="delayForm" class="form-stack">' +
          '<label class="field"><span class="field-label">Affected Provider / Room</span><select id="dlProv" class="select">' +
            '<option value="all">Entire Clinic (' + remainingToday.length + ' Today patients)</option>' +
            st.providers.map(function (pr) {
              var c = remainingToday.filter(function (b) { return b.providerId === pr.id; }).length;
              return '<option value="' + esc(pr.id) + '">' + esc(pr.name + ' · ' + pr.resource + ' (' + c + ')') + '</option>';
            }).join('') +
          '</select></label>' +
          '<label class="field"><span class="field-label">Estimated Delay</span><select id="dlMin" class="select"><option value="10">+10 minutes</option><option value="15" selected>+15 minutes</option><option value="20">+20 minutes</option><option value="30">+30 minutes</option></select></label>' +
          '<div class="policy-callout" style="font-size:12px;color:var(--ink-secondary);">' +
            '<strong style="color:var(--accent-primary);">SMS Preview</strong>' +
            '<span id="dlPreview">"Hi there, our team is running ~15m behind schedule. We\'ll text you the moment your suite is ready — thanks for your patience!"</span>' +
          '</div>' +
        '</form>';
      dom.drawerFoot.innerHTML =
        '<button type="button" class="btn btn-sm" data-close-drawer>Cancel</button>' +
        '<button type="submit" form="delayForm" class="btn btn-sm btn-primary">' + ICONS.send + ' Send SMS ETA Alert</button>';
      return;
    }

    if (d.type === 'addwaitlist') {
      dom.drawerTitle.textContent = 'Add to Waitlist';
      dom.drawerSub.textContent = 'Automatically ranked whenever a cancellation or soft-hold expires.';
      dom.drawerBody.innerHTML =
        '<form id="addWaitlistForm" class="form-stack">' +
          '<label class="field"><span class="field-label">Patient</span><select id="wlPatient" class="select">' + st.patients.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span class="field-label">Desired Treatment</span><select id="wlService" class="select">' + st.treatments.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.name + ' (' + fmtUsd(t.priceUsd) + ')') + '</option>'; }).join('') + '</select></label>' +
          '<div class="form-grid-2">' +
            '<label class="field"><span class="field-label">Preferred Window</span><input id="wlWindow" class="input" value="Today Afternoon" /></label>' +
            '<label class="field"><span class="field-label">Channel</span><select id="wlChannel" class="select"><option value="SMS">SMS</option><option value="IG DM">IG DM</option></select></label>' +
          '</div>' +
        '</form>';
      dom.drawerFoot.innerHTML =
        '<button type="button" class="btn btn-sm" data-close-drawer>Cancel</button>' +
        '<button type="submit" form="addWaitlistForm" class="btn btn-sm btn-primary">Add to Queue</button>';
      return;
    }

    if (d.type === 'addservice') {
      dom.drawerTitle.textContent = 'Add Treatment to Catalog';
      dom.drawerSub.textContent = 'Available immediately in Booking Portal, Schedule, and AI quoting.';
      dom.drawerBody.innerHTML =
        '<form id="addServiceForm" class="form-stack">' +
          '<label class="field"><span class="field-label">Treatment Name *</span><input id="nsName" class="input" required placeholder="e.g. Microneedling RF" /></label>' +
          '<label class="field"><span class="field-label">Short Description</span><input id="nsBlurb" class="input" placeholder="Collagen remodeling & texture refinement." /></label>' +
          '<div class="form-grid-2">' +
            '<label class="field"><span class="field-label">Duration (min)</span><input id="nsDur" type="number" min="15" max="180" step="5" class="input tabular" value="45" /></label>' +
            '<label class="field"><span class="field-label">Price (USD)</span><input id="nsPrice" type="number" min="0" step="5" class="input tabular" value="350" /></label>' +
          '</div>' +
          '<label class="field"><span class="field-label">Assigned Provider / Room</span><select id="nsProv" class="select">' + st.providers.map(function (pr) { return '<option value="' + esc(pr.id) + '">' + esc(pr.name + ' · ' + pr.resource) + '</option>'; }).join('') + '</select></label>' +
        '</form>';
      dom.drawerFoot.innerHTML =
        '<button type="button" class="btn btn-sm" data-close-drawer>Cancel</button>' +
        '<button type="submit" form="addServiceForm" class="btn btn-sm btn-primary">Save Treatment</button>';
    }
  }

  // ---------- Native Command Palette (Cmd+K) ----------
  function getCmdActions() {
    var q = ui.cmdQuery.toLowerCase().trim();
    var actions = [
      { label: 'Overview Dashboard', hint: 'View', run: function () { navigate('overview'); } },
      { label: 'Omnichannel Inbox', hint: 'View', run: function () { navigate('inbox'); } },
      { label: 'Schedule & Waitlist', hint: 'View', run: function () { navigate('schedule'); } },
      { label: 'Patients & Packages', hint: 'View', run: function () { navigate('patients'); } },
      { label: 'Booking Portal & QR', hint: 'View', run: function () { navigate('portal'); } },
      { label: 'Ops & Governance', hint: 'View', run: function () { navigate('ops'); } },
      { label: 'Settings & Policy', hint: 'View', run: function () { navigate('settings'); } },
      { label: 'New Appointment (Quick Book)', hint: 'Action', run: function () { openDrawer({ type: 'quickbook' }); } },
      { label: 'Add Patient', hint: 'Action', run: function () { openDrawer({ type: 'addpatient' }); } },
      { label: 'Send 24h SMS Confirmations', hint: 'Action', run: function () { engine.sendAllConfirmations(); } },
      { label: 'Run 3-Tier Live Verification Audit', hint: 'Ops', run: function () { engine.runLiveVerificationCheck(); navigate('ops'); } },
      { label: 'Broadcast Running-Late ETA (SMS)', hint: 'Action', run: function () { openDrawer({ type: 'delay' }); } }
    ];

    engine.state.patients.forEach(function (pt) {
      actions.push({ label: 'Patient: ' + pt.name, hint: pt.phone, run: function () { openDrawer({ type: 'patient', id: pt.id }); } });
    });

    return actions.filter(function (a) {
      return !q || (a.label + ' ' + a.hint).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 10);
  }

  function renderCmdPalette() {
    var matched = getCmdActions();
    if (ui.cmdSelectedIdx >= matched.length) ui.cmdSelectedIdx = 0;
    dom.cmdResults.innerHTML = matched.map(function (a, i) {
      return '<button type="button" role="option" aria-selected="' + (i === ui.cmdSelectedIdx) + '" class="cmd-row" data-cmd-idx="' + i + '"><span>' + esc(a.label) + '</span><span class="cell-secondary">' + esc(a.hint) + '</span></button>';
    }).join('') || '<div class="empty-calm">No matching commands</div>';
    dom.cmdResults._actions = matched;
  }

  function openCmdPalette() {
    ui.cmdQuery = '';
    ui.cmdSelectedIdx = 0;
    dom.cmdInput.value = '';
    if (!dom.cmdModal.open) dom.cmdModal.showModal();
    renderCmdPalette();
    dom.cmdInput.focus();
  }

  // Safari fallback for native <dialog closedby="any"> light-dismiss
  if (dom.cmdModal && !('closedBy' in HTMLDialogElement.prototype)) {
    dom.cmdModal.addEventListener('click', function (ev) {
      if (ev.target !== dom.cmdModal) return;
      var rect = dom.cmdModal.getBoundingClientRect();
      var inside = rect.top <= ev.clientY && ev.clientY <= rect.top + rect.height &&
        rect.left <= ev.clientX && ev.clientX <= rect.left + rect.width;
      if (!inside) dom.cmdModal.close();
    });
  }

  // ---------- Main Render Dispatcher ----------
  function renderApp() {
    renderChrome();
    var html = '';
    if (ui.view === 'overview') html = renderOverview();
    else if (ui.view === 'inbox') html = renderInbox();
    else if (ui.view === 'schedule') html = renderSchedule();
    else if (ui.view === 'patients') html = renderPatients();
    else if (ui.view === 'portal') html = renderPortal();
    else if (ui.view === 'ops') html = renderOps();
    else if (ui.view === 'settings') html = renderSettings();
    dom.viewStage.innerHTML = html;

    if (ui.view === 'inbox') {
      var stream = document.getElementById('msgStream');
      if (stream) stream.scrollTop = stream.scrollHeight;
    }
    if (ui.drawer) {
      // Preserve typing focus inside internal staff note textarea if re-rendered
      var activeId = document.activeElement && document.activeElement.id;
      if (activeId !== 'ptNoteInput') renderDrawer();
    }
  }

  function closeMobileNav() {
    document.body.classList.remove('mobile-nav-open');
    if (dom.btnMobileMenu) dom.btnMobileMenu.setAttribute('aria-expanded', 'false');
    if (!ui.drawer) dom.scrim.classList.remove('open');
  }

  function navigate(view) {
    ui.view = view;
    closeMobileNav();
    renderApp();
  }

  // ---------- Global Delegated Event Wiring ----------
  document.addEventListener('click', function (e) {
    var stopRow = e.target.closest('[data-stop-row]');
    var target;

    if ((target = e.target.closest('[data-nav]'))) { navigate(target.getAttribute('data-nav')); return; }
    if ((target = e.target.closest('[data-mob-nav]'))) { navigate(target.getAttribute('data-mob-nav')); return; }
    if ((target = e.target.closest('[data-go-view]'))) { navigate(target.getAttribute('data-go-view')); return; }

    if (e.target.closest('#btnCollapseSidebar')) {
      var col = document.body.classList.toggle('sidebar-collapsed');
      try { localStorage.setItem(SIDEBAR_KEY, col ? '1' : '0'); } catch (_e) {}
      dom.btnCollapseSidebar.setAttribute('aria-expanded', String(!col));
      return;
    }
    if (e.target.closest('#btnMobileMenu')) {
      var open = document.body.classList.toggle('mobile-nav-open');
      dom.btnMobileMenu.setAttribute('aria-expanded', String(open));
      dom.scrim.classList.toggle('open', open || Boolean(ui.drawer));
      return;
    }
    if (e.target.closest('#btnCloseMobileNav')) { closeMobileNav(); return; }
    if (e.target.closest('#btnCmdPalette') || e.target.closest('#btnMobileCmd')) { openCmdPalette(); return; }
    if (e.target.closest('[data-close-drawer]')) { closeDrawer(); return; }
    if (e.target === dom.scrim) { closeDrawer(); closeMobileNav(); return; }

    if ((target = e.target.closest('[data-cmd-idx]'))) {
      var idx = Number(target.getAttribute('data-cmd-idx'));
      var act = dom.cmdResults._actions && dom.cmdResults._actions[idx];
      dom.cmdModal.close();
      if (act) act.run();
      return;
    }

    // Overview
    if ((target = e.target.closest('[data-ov-window]'))) { ui.overviewWindow = target.getAttribute('data-ov-window'); renderApp(); return; }
    if ((target = e.target.closest('[data-ov-filter]'))) { ui.overviewFilter = target.getAttribute('data-ov-filter'); renderApp(); return; }
    if ((target = e.target.closest('[data-advance-booking]'))) { engine.advanceBooking(target.getAttribute('data-advance-booking')); return; }
    if ((target = e.target.closest('[data-nudge-booking]'))) { engine.sendConfirmationNudge(target.getAttribute('data-nudge-booking')); return; }
    if ((target = e.target.closest('[data-confirm-sms]'))) { engine.confirmViaSms(target.getAttribute('data-confirm-sms')); return; }
    if ((target = e.target.closest('[data-mark-noshow]'))) { engine.markNoShow(target.getAttribute('data-mark-noshow')); return; }
    if (e.target.closest('[data-send-all-reminders]')) { engine.sendAllConfirmations(); return; }
    if (e.target.closest('[data-drawer-toggle-resched]')) { ui.drawerRescheduleOpen = !ui.drawerRescheduleOpen; renderDrawer(); return; }
    if ((target = e.target.closest('[data-drawer-cancel]'))) {
      var bk = engine.cancelAndOfferBackfill(target.getAttribute('data-drawer-cancel'));
      closeDrawer();
      if (bk) { ui.scheduleDate = bk.date; navigate('schedule'); }
      return;
    }

    // Drawer openers
    if (e.target.closest('[data-open-quickbook]')) { openDrawer({ type: 'quickbook' }); return; }
    if ((target = e.target.closest('[data-quickbook-for]'))) { openDrawer({ type: 'quickbook', patientId: target.getAttribute('data-quickbook-for') }); return; }
    if (e.target.closest('[data-open-addpatient]')) { openDrawer({ type: 'addpatient' }); return; }
    if (e.target.closest('[data-open-delay-drawer]')) { openDrawer({ type: 'delay' }); return; }
    if (e.target.closest('[data-open-addwaitlist]')) { openDrawer({ type: 'addwaitlist' }); return; }
    if (e.target.closest('[data-open-addservice]')) { openDrawer({ type: 'addservice' }); return; }
    if ((target = e.target.closest('[data-open-patient]'))) { openDrawer({ type: 'patient', id: target.getAttribute('data-open-patient') }); return; }
    if ((target = e.target.closest('[data-open-log]'))) { openDrawer({ type: 'log', id: target.getAttribute('data-open-log') }); return; }
    if (!stopRow && (target = e.target.closest('[data-open-booking]'))) { openDrawer({ type: 'booking', id: target.getAttribute('data-open-booking') }); return; }

    // Patient CRM actions
    if ((target = e.target.closest('[data-redeem-pkg]'))) { engine.redeemPackageSession(target.getAttribute('data-redeem-pkg')); return; }
    if ((target = e.target.closest('[data-undo-pkg]'))) { engine.undoRedeemPackageSession(target.getAttribute('data-undo-pkg')); return; }
    if ((target = e.target.closest('[data-assign-pkg]'))) { engine.assignPackage(target.getAttribute('data-assign-pkg'), 'Pico Laser 6-Session Pack', 6); return; }
    if ((target = e.target.closest('[data-send-recall]'))) { engine.sendRecallNudge(target.getAttribute('data-send-recall')); return; }
    if (e.target.closest('[data-send-recall-campaign]')) { engine.sendRecallCampaign(); return; }
    if ((target = e.target.closest('[data-append-note]'))) {
      var ta = document.getElementById('ptNoteInput');
      if (ta) { ta.value = (ta.value ? ta.value.trim() + ' ' : '') + target.getAttribute('data-append-note'); ta.focus(); }
      return;
    }
    if ((target = e.target.closest('[data-save-pt-note]'))) {
      var noteEl = document.getElementById('ptNoteInput');
      if (noteEl) engine.saveInternalNote(target.getAttribute('data-save-pt-note'), noteEl.value);
      return;
    }
    if ((target = e.target.closest('[data-pt-filter]'))) { ui.patientsFilter = target.getAttribute('data-pt-filter'); renderApp(); return; }
    if ((target = e.target.closest('[data-pt-sort]'))) {
      var sk = target.getAttribute('data-pt-sort');
      if (ui.patientsSort === sk) ui.patientsSortDir *= -1;
      else { ui.patientsSort = sk; ui.patientsSortDir = sk === 'name' ? 1 : -1; }
      renderApp();
      return;
    }

    // Inbox actions
    if ((target = e.target.closest('[data-jump-thread]'))) {
      ui.activeThreadId = target.getAttribute('data-jump-thread');
      var jt = engine.state.threads.find(function (t) { return t.id === ui.activeThreadId; });
      if (jt) jt.unread = 0;
      ui.mobileThreadOpen = true;
      closeDrawer();
      navigate('inbox');
      return;
    }
    if ((target = e.target.closest('[data-select-thread]'))) {
      ui.activeThreadId = target.getAttribute('data-select-thread');
      ui.mobileThreadOpen = true;
      var selTh = engine.state.threads.find(function (t) { return t.id === ui.activeThreadId; });
      if (selTh) selTh.unread = 0;
      renderApp();
      return;
    }
    if (e.target.closest('[data-inbox-back]')) { ui.mobileThreadOpen = false; renderApp(); return; }
    if ((target = e.target.closest('[data-inbox-filter]'))) { ui.inboxFilter = target.getAttribute('data-inbox-filter'); renderApp(); return; }
    if ((target = e.target.closest('[data-inbox-ch]'))) { ui.inboxChannel = target.getAttribute('data-inbox-ch'); renderApp(); return; }
    if ((target = e.target.closest('[data-comp-mode]'))) { ui.composerMode = target.getAttribute('data-comp-mode'); renderApp(); return; }
    if ((target = e.target.closest('[data-toggle-takeover]'))) {
      var th = engine.state.threads.find(function (t) { return t.id === target.getAttribute('data-toggle-takeover'); });
      if (th) {
        th.mode = th.mode === 'ai' ? 'human' : 'ai';
        engine.pushLog({ tier: 'INBOX · MODE', toolName: 'inbox.set_mode', status: 'OK', action: th.mode === 'human' ? 'Staff Takeover Activated' : 'Handed Back to AI Concierge', target: th.id + ' (' + th.channel + ')', payload: { thread_id: th.id, mode: th.mode }, latencyMs: 54 });
        engine.commit(th.mode === 'human' ? 'AI paused — you control this chat' : 'AI Concierge resumed for this thread');
      }
      return;
    }
    if ((target = e.target.closest('[data-clear-escalation]'))) { engine.clearEscalation(target.getAttribute('data-clear-escalation')); return; }
    if ((target = e.target.closest('[data-macro]'))) {
      var inp = document.getElementById('inboxComposerInput');
      if (inp) { inp.value = target.getAttribute('data-macro'); inp.focus(); }
      return;
    }
    if ((target = e.target.closest('[data-macro-escalate]'))) {
      var thEsc = engine.state.threads.find(function (t) { return t.id === target.getAttribute('data-macro-escalate'); });
      if (thEsc) {
        thEsc.mode = 'human';
        thEsc.escalated = true;
        thEsc.escalationReasons = ['manual RN consult'];
        thEsc.assignedClinician = 'Claire Dizon, RN';
        thEsc.waitMinutes = 1;
        engine.state.approvals.unshift({
          id: makeId('ap'),
          title: 'Clinical Review Requested — ' + (engine.getPatient(thEsc.patientId) || { name: 'Patient' }).name,
          detail: 'Staff manually escalated ' + thEsc.channel + ' thread for RN/MD review.',
          risk: 'Clinical Guardrail',
          toolName: 'clinical.escalate_rn_review',
          requester: engine.activeActor().name,
          queuedAt: nowShort(),
          linkedThreadId: thEsc.id,
          linkedBookingId: null,
          actionLabel: 'Approve RN Sign-Off',
          proposedPayload: { thread_id: thEsc.id, manual_escalation: true }
        });
        engine.pushLog({ tier: 'GUARDRAIL · RN', toolName: 'clinical.escalate_rn_review', status: 'PAUSED', action: 'Manual RN Escalation — ' + thEsc.id, target: 'Routed to Claire Dizon, RN', payload: { thread_id: thEsc.id }, latencyMs: 62 });
        engine.commit('Escalated thread to Claire Dizon, RN');
      }
      return;
    }
    if ((target = e.target.closest('[data-inbox-offer-slot]'))) {
      var thOf = engine.state.threads.find(function (t) { return t.id === target.getAttribute('data-inbox-offer-slot'); });
      if (thOf) {
        var ptOf = engine.getPatient(thOf.patientId);
        var svcOf = engine.getService(ptOf && ptOf.recommendedServiceId ? ptOf.recommendedServiceId : engine.state.treatments[0].id);
        var openS = TIME_SLOTS.find(function (s) { return !engine.isSlotBooked('Tomorrow', s, svcOf.providerId); }) || TIME_SLOTS[0];
        thOf.messages.push({
          id: makeId('m'),
          role: 'outbound-human',
          time: nowShort(),
          meta: engine.activeActor().name + ' · Offered Live Slot Lock',
          text: 'Here is our next open time for ' + svcOf.name + ' (payable at clinic — tap below to lock via 1-tap SMS confirmation):',
          bookingCard: { serviceId: svcOf.id, providerId: svcOf.providerId, date: 'Tomorrow', timeSlot: openS, confirmedCode: null }
        });
        thOf.updated = 'Just now';
        engine.commit('Inserted live Verified Slot Lock card');
      }
      return;
    }
    if ((target = e.target.closest('[data-drop-slot-offer]'))) {
      var thD = engine.state.threads.find(function (t) { return t.id === target.getAttribute('data-drop-slot-offer'); });
      if (thD) {
        var sId = target.getAttribute('data-svc');
        var pId = target.getAttribute('data-prov');
        var sl = target.getAttribute('data-slot');
        var svcD = engine.getService(sId);
        thD.messages.push({
          id: makeId('m'),
          role: 'outbound-human',
          time: nowShort(),
          meta: engine.activeActor().name + ' · Offered Live Slot Lock',
          text: 'We have Tomorrow at ' + sl + ' open for ' + svcD.name + ' (payable at clinic). Tap below to lock via 1-tap SMS confirmation.',
          bookingCard: { serviceId: sId, providerId: pId, date: 'Tomorrow', timeSlot: sl, confirmedCode: null }
        });
        thD.updated = 'Just now';
        engine.commit('Offered Tomorrow ' + sl + ' in chat');
      }
      return;
    }
    if ((target = e.target.closest('[data-offer-alt-slot]'))) {
      var thAlt = engine.state.threads.find(function (t) { return t.id === target.getAttribute('data-offer-alt-slot'); });
      if (thAlt) {
        var altSvc = engine.state.treatments[0];
        var nextS = TIME_SLOTS.find(function (s) { return !engine.isSlotBooked('Tomorrow', s, altSvc.providerId); });
        if (nextS) {
          thAlt.messages.push({
            id: makeId('m'),
            role: 'outbound-ai',
            time: nowShort(),
            meta: 'AI Concierge · Found Alternate Open Room',
            text: 'That earlier time was just claimed — here is the next open slot for ' + altSvc.name + ' (payable at clinic):',
            bookingCard: { serviceId: altSvc.id, providerId: altSvc.providerId, date: 'Tomorrow', timeSlot: nextS, confirmedCode: null }
          });
          engine.commit('Offered alternate slot Tomorrow ' + nextS);
        } else {
          showToast('No remaining open slots tomorrow');
        }
      }
      return;
    }
    if ((target = e.target.closest('[data-chat-book]'))) {
      var msgId = target.getAttribute('data-chat-book');
      var curTh = engine.state.threads.find(function (t) { return t.id === ui.activeThreadId; });
      if (!curTh) return;
      var msg = curTh.messages.find(function (m) { return m.id === msgId; });
      if (!msg || !msg.bookingCard || msg.bookingCard.confirmedCode) return;
      var bc = msg.bookingCard;
      var res = engine.createBooking({
        patientId: curTh.patientId,
        serviceId: bc.serviceId,
        providerId: bc.providerId,
        date: bc.date,
        timeSlot: bc.timeSlot,
        source: curTh.mode === 'ai' ? 'AI Desk' : 'Front Desk',
        otpVerified: true,
        confirmStage: 'sms_confirmed',
        afterHours: curTh.channelCode === 'MC',
        silentCommit: true
      });
      if (res && res.booking) {
        bc.confirmedCode = res.booking.code;
        curTh.messages.push({
          id: makeId('m'),
          role: 'outbound-ai',
          time: nowShort(),
          meta: 'SMS · VERIFY · Confirmation & Prep Sent',
          text: 'Confirmed! Code ' + res.booking.code + ' — ' + bc.date + ' at ' + bc.timeSlot + ' (payable at clinic). We\'ll send a 2-way reminder 24h prior.'
        });
        curTh.updated = 'Just now';
        engine.commit('Locked ' + res.booking.code + ' from ' + curTh.channel);
      }
      return;
    }

    // Schedule actions
    if ((target = e.target.closest('[data-sched-date]'))) { ui.scheduleDate = target.getAttribute('data-sched-date'); renderApp(); return; }
    if ((target = e.target.closest('[data-sched-step]'))) {
      var delta = Number(target.getAttribute('data-sched-step'));
      var nextIdx = Math.max(0, Math.min(DATES.length - 1, dateOrder(ui.scheduleDate) + delta));
      ui.scheduleDate = DATES[nextIdx].id;
      renderApp();
      return;
    }
    if ((target = e.target.closest('[data-sched-view]'))) { ui.scheduleView = target.getAttribute('data-sched-view'); renderApp(); return; }
    if (e.target.closest('[data-toggle-atrisk]')) { ui.scheduleAtRiskOnly = !ui.scheduleAtRiskOnly; renderApp(); return; }
    if ((target = e.target.closest('[data-clear-delay]'))) { engine.clearDelay(target.getAttribute('data-clear-delay')); return; }
    if ((target = e.target.closest('[data-empty-slot]'))) {
      openDrawer({ type: 'quickbook', date: ui.scheduleDate, timeSlot: target.getAttribute('data-empty-slot'), providerId: target.getAttribute('data-empty-prov') });
      return;
    }
    if ((target = e.target.closest('[data-offer-wl]'))) { engine.sendWaitlistOffer(target.getAttribute('data-offer-wl')); return; }
    if ((target = e.target.closest('[data-backfill-wl]'))) { engine.backfillWaitlist(target.getAttribute('data-backfill-wl')); return; }

    // Portal actions
    if ((target = e.target.closest('[data-portal-device]'))) { ui.portalDevice = target.getAttribute('data-portal-device'); renderApp(); return; }
    if ((target = e.target.closest('[data-portal-svc]'))) { ui.portalServiceId = target.getAttribute('data-portal-svc'); ui.portalReadiness = {}; renderApp(); return; }
    if ((target = e.target.closest('[data-portal-date]'))) { ui.portalDate = target.getAttribute('data-portal-date'); renderApp(); return; }
    if ((target = e.target.closest('[data-portal-slot]'))) { ui.portalTime = target.getAttribute('data-portal-slot'); renderApp(); return; }
    if (e.target.closest('[data-portal-send-otp]')) {
      var ph = (ui.portalDraftPhone || '').trim();
      if (ph.replace(/\D/g, '').length < 7) {
        var pe = document.getElementById('portalErr');
        if (pe) { pe.textContent = 'Enter a valid US mobile phone number first to receive your 6-digit SMS code.'; pe.style.display = 'block'; }
        var pInp = document.getElementById('portalContact');
        if (pInp) pInp.focus();
        return;
      }
      ui.portalOtpCode = String(100000 + Math.floor(Math.random() * 900000));
      ui.portalOtpSent = true;
      ui.portalOtpInput = '';
      renderApp();
      return;
    }
    if (e.target.closest('[data-portal-autofill-otp]')) {
      ui.portalOtpInput = ui.portalOtpCode;
      ui.portalOtpVerified = true;
      renderApp();
      showToast('Mobile verified via 6-digit SMS code');
      return;
    }
    if (e.target.closest('[data-portal-verify-otp]')) {
      if (ui.portalOtpInput.trim() === ui.portalOtpCode) {
        ui.portalOtpVerified = true;
        renderApp();
        showToast('Mobile verified via SMS OTP');
      } else {
        showToast('Code did not match — use the 6-digit SMS preview code');
      }
      return;
    }
    if (e.target.closest('[data-portal-reset-otp]')) {
      ui.portalOtpVerified = false;
      ui.portalOtpSent = false;
      ui.portalOtpInput = '';
      renderApp();
      return;
    }
    if (e.target.closest('[data-portal-reset]')) {
      ui.portalReceipt = null;
      ui.portalRescheduling = false;
      ui.portalOtpSent = false;
      ui.portalOtpVerified = false;
      ui.portalOtpInput = '';
      ui.portalReadiness = {};
      ui.portalSafetyFlag = false;
      renderApp();
      return;
    }
    if (e.target.closest('[data-download-ics]')) {
      if (ui.portalReceipt) downloadBookingIcs(ui.portalReceipt, engine.state.config);
      return;
    }
    if (e.target.closest('[data-receipt-toggle-resched]')) {
      ui.portalRescheduling = !ui.portalRescheduling;
      if (ui.portalReceipt) ui.portalDate = ui.portalReceipt.date;
      renderApp();
      return;
    }
    if ((target = e.target.closest('[data-receipt-move-slot]'))) {
      var newS = target.getAttribute('data-receipt-move-slot');
      if (ui.portalReceipt) {
        var mv = engine.rescheduleBooking(ui.portalReceipt.bookingId, ui.portalDate, newS, ui.portalReceipt.providerId, { byPatient: true, silentCommit: true });
        if (mv && mv.booking) {
          ui.portalReceipt.date = ui.portalDate;
          ui.portalReceipt.timeSlot = newS;
          ui.portalRescheduling = false;
          engine.commit('Rescheduled to ' + ui.portalDate + ' · ' + newS);
        }
      }
      return;
    }
    if (e.target.closest('[data-receipt-release]')) {
      if (ui.portalReceipt) {
        engine.cancelAndOfferBackfill(ui.portalReceipt.bookingId, { byPatient: true, released: true, silentCommit: true });
        ui.portalReceipt.released = true;
        ui.portalRescheduling = false;
        engine.commit('Slot released to waitlist cleanly');
      }
      return;
    }
    if ((target = e.target.closest('[data-copy-url]'))) {
      copyText(target.getAttribute('data-copy-url'), 'Copied live booking URL');
      return;
    }
    if (e.target.closest('[data-download-qr]')) {
      var liveUrl = buildPortalQrUrl(engine.state.config);
      var svg = buildPrintableStandeeSvg(engine.state.config, liveUrl);
      triggerDownload(engine.state.config.clinicName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-qr-standee.svg', svg, 'image/svg+xml;charset=utf-8');
      showToast('Downloaded printable 4×6 Counter Standee SVG');
      return;
    }

    // Ops & Governance actions
    if ((target = e.target.closest('[data-ops-filter]'))) { ui.opsFilter = target.getAttribute('data-ops-filter'); renderApp(); return; }
    if ((target = e.target.closest('[data-ops-aptab]'))) { ui.opsApprovalTab = target.getAttribute('data-ops-aptab'); renderApp(); return; }
    if ((target = e.target.closest('[data-approve-hitl]'))) { engine.resolveApproval(target.getAttribute('data-approve-hitl'), true); return; }
    if ((target = e.target.closest('[data-reject-hitl]'))) { engine.resolveApproval(target.getAttribute('data-reject-hitl'), false); return; }
    if (e.target.closest('[data-toggle-killswitch]')) { engine.toggleKillSwitch(); return; }
    if (e.target.closest('[data-run-verify]')) { engine.runLiveVerificationCheck(); return; }
    if (e.target.closest('[data-sim-dup-webhook]')) { engine.simulateDuplicateWebhook(); return; }
    if (e.target.closest('[data-sim-retry]')) { engine.simulateApiRetry(); return; }
    if ((target = e.target.closest('[data-copy-json]'))) {
      var lg = engine.state.logs.find(function (x) { return x.id === target.getAttribute('data-copy-json'); });
      if (lg) copyText(JSON.stringify(lg, null, 2), 'Copied redacted JSON trace');
      return;
    }
    if (e.target.closest('[data-export-logs]')) {
      if (!engine.requireOwner('Export Audit JSON')) return;
      triggerDownload('clinic-audit-log-redacted.json', JSON.stringify(engine.state.logs, null, 2), 'application/json');
      showToast('Exported PII-redacted audit log JSON');
      return;
    }

    // Role switch & Settings catalog actions
    if ((target = e.target.closest('[data-set-role]'))) {
      var newRole = target.getAttribute('data-set-role');
      if (engine.state.config.role !== newRole) {
        engine.state.config.role = newRole;
        engine.pushLog({ tier: 'RBAC · POLICY', toolName: 'rbac.switch_operator_role', status: 'OK', action: 'Operator Role Switched → ' + newRole, target: 'Enforced across Ops, Settings, and Clinical Escalations', payload: { new_role: newRole }, latencyMs: 24 });
        engine.commit('Active operator role: ' + newRole);
      }
      return;
    }
    if ((target = e.target.closest('[data-edit-svc]'))) { ui.editingSvcId = target.getAttribute('data-edit-svc'); renderApp(); return; }
    if (e.target.closest('[data-cancel-svc]')) { ui.editingSvcId = null; renderApp(); return; }
    if ((target = e.target.closest('[data-save-svc]'))) {
      if (!engine.requireOwner('Edit Treatment Catalog')) return;
      var sv = engine.state.treatments.find(function (t) { return t.id === target.getAttribute('data-save-svc'); });
      if (sv) {
        sv.name = (document.getElementById('editSvcName').value || sv.name).trim();
        sv.durationMin = Math.max(15, Number(document.getElementById('editSvcDur').value) || sv.durationMin);
        sv.duration = sv.durationMin + 'm';
        sv.priceUsd = Math.max(0, Number(document.getElementById('editSvcPrice').value) || 0);
        ui.editingSvcId = null;
        engine.pushLog({ tier: 'POLICY · UPDATE', toolName: 'catalog.update_service', status: 'VERIFIED', action: 'Updated Service Catalog — ' + sv.name, target: sv.duration + ' · ' + fmtUsd(sv.priceUsd), payload: { service_id: sv.id, price_usd: sv.priceUsd, duration_min: sv.durationMin }, latencyMs: 62 });
        engine.commit('Saved treatment: ' + sv.name);
      }
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.matches('[data-auto-toggle]')) {
      if (!engine.requireOwner('Toggle Integration Automation')) { e.target.checked = !e.target.checked; return; }
      var key = e.target.getAttribute('data-auto-toggle');
      engine.state.automations[key] = e.target.checked;
      engine.pushLog({ tier: 'AUTOMATION', toolName: 'governance.toggle_' + key, status: 'OK', action: key + ' → ' + (e.target.checked ? 'ON' : 'OFF'), target: 'Updated workspace integration configuration', payload: { key: key, enabled: e.target.checked }, latencyMs: 44 });
      engine.commit('Integration setting saved');
      return;
    }
    if (e.target.matches('[data-pol-toggle]')) {
      if (!engine.requireOwner('Update Reservation Policy')) { e.target.checked = !e.target.checked; return; }
      var pk = e.target.getAttribute('data-pol-toggle');
      engine.state.reservationPolicy[pk] = e.target.checked;
      engine.pushLog({ tier: 'POLICY · UPDATE', toolName: 'policy.update_reservation', status: 'OK', action: pk + ' → ' + (e.target.checked ? 'ON' : 'OFF'), target: 'Reservation lock policy updated', payload: { key: pk, enabled: e.target.checked }, latencyMs: 48 });
      engine.commit('Reservation policy updated');
      return;
    }
    if (e.target.matches('[data-pol-cadence]')) {
      if (!engine.requireOwner('Update Reminder Cadence')) { e.target.checked = !e.target.checked; return; }
      var val = e.target.getAttribute('data-pol-cadence');
      var arr = engine.state.reservationPolicy.reminderCadence;
      if (e.target.checked && arr.indexOf(val) === -1) arr.push(val);
      if (!e.target.checked && arr.length > 1) engine.state.reservationPolicy.reminderCadence = arr.filter(function (x) { return x !== val; });
      engine.commit('SMS reminder cadence updated');
      return;
    }
    if (e.target.id === 'setAutoRelease') {
      if (!engine.requireOwner('Update Auto-Release Window')) return;
      engine.state.reservationPolicy.autoReleaseHours = Math.max(1, Math.min(24, Number(e.target.value) || 2));
      engine.commit('Auto-release cutoff saved');
      return;
    }
    if (e.target.id === 'setReschedWindow') {
      if (!engine.requireOwner('Update Reschedule Window')) return;
      engine.state.reservationPolicy.freeRescheduleHours = Math.max(4, Math.min(72, Number(e.target.value) || 12));
      engine.commit('Free reschedule window saved');
      return;
    }
    if (e.target.id === 'schedProvSelect') { ui.scheduleProviderFilter = e.target.value; renderApp(); return; }
    if (e.target.id === 'opsStatusSel') { ui.opsStatusFilter = e.target.value; renderApp(); return; }
    if (e.target.id === 'qbService') {
      var svc = engine.getService(e.target.value);
      var pEl = document.getElementById('qbProvider');
      if (pEl && svc) pEl.value = svc.providerId;
      refreshQuickBookSlots();
      return;
    }
    if (e.target.id === 'qbDate' || e.target.id === 'qbProvider') { refreshQuickBookSlots(); return; }
    if (e.target.id === 'dlMin') {
      var pv = document.getElementById('dlPreview');
      if (pv) pv.textContent = '"Hi there, our team is running ~' + e.target.value + 'm behind schedule. We\'ll text you the moment your suite is ready — thanks for your patience!"';
      return;
    }
    if (e.target.matches('[data-portal-readiness]')) {
      ui.portalReadiness[e.target.getAttribute('data-portal-readiness')] = e.target.checked;
      return;
    }
    if (e.target.id === 'portalSafetyFlag') { ui.portalSafetyFlag = e.target.checked; renderApp(); return; }
    if (e.target.id === 'portalConsent') { ui.portalPrivacyConsent = e.target.checked; return; }
    if (e.target.id === 'portalPolicyAck') { ui.portalPolicyConsent = e.target.checked; }
  });

  // Non-cursor-jumping input handlers
  document.addEventListener('input', function (e) {
    if (e.target.id === 'ovSearch') {
      ui.overviewSearch = e.target.value;
      var ovBody = document.getElementById('ovTableBody');
      if (ovBody) ovBody.innerHTML = buildOverviewRowsHtml(getOverviewFilteredRows());
      return;
    }
    if (e.target.id === 'ptSearch') {
      ui.patientsSearch = e.target.value;
      var ptBody = document.getElementById('ptTableBody');
      if (ptBody) ptBody.innerHTML = buildPatientsRowsHtml(getPatientsFilteredRows());
      return;
    }
    if (e.target.id === 'inboxSearch') {
      ui.inboxSearch = e.target.value;
      var tList = document.getElementById('inboxThreadList');
      if (tList) tList.innerHTML = buildThreadQueueHtml(getInboxFilteredThreads(), ui.activeThreadId);
      return;
    }
    if (e.target.id === 'opsSearch') {
      ui.opsSearch = e.target.value;
      // Full table refresh handled softly without dropping input focus:
      var st = engine.state;
      var matches = st.logs.filter(function (l) {
        if (ui.opsStatusFilter !== 'all' && l.status !== ui.opsStatusFilter) return false;
        var q = ui.opsSearch.toLowerCase();
        return !q || (l.action + ' ' + l.target + ' ' + l.traceId + ' ' + l.toolName + ' ' + l.actor + ' ' + l.idempotencyKey).toLowerCase().indexOf(q) !== -1;
      });
      var tbl = document.querySelector('#viewStage table.data-table:last-of-type tbody');
      if (tbl) {
        tbl.innerHTML = matches.length ? matches.map(function (log) {
          return '<tr class="clickable" tabindex="0" data-open-log="' + esc(log.id) + '">' +
            '<td><span class="mono-tag ' + logTagCls(log.status) + '">' + esc(log.status) + '</span></td>' +
            '<td class="mono" style="font-size:11.5px;color:var(--ink-secondary);white-space:nowrap;">' + esc(log.time) + '</td>' +
            '<td><div class="cell-stack"><span class="cell-primary">' + esc(log.action) + '</span><span class="cell-secondary">' + esc(log.target) + '</span></div></td>' +
            '<td><span class="mono-tag muted">' + esc(log.tier) + '</span></td>' +
            '<td class="mono" style="font-size:11.5px;color:var(--ink-tertiary);">' + esc(log.actor) + '</td>' +
            '<td class="mono" style="text-align:right;font-size:11.5px;color:var(--ink-tertiary);">' + log.latencyMs + 'ms</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="6"><div class="empty-calm">No matching audit entries.</div></td></tr>';
      }
      return;
    }
    if (e.target.id === 'portalName') { ui.portalDraftName = e.target.value; return; }
    if (e.target.id === 'portalContact') { ui.portalDraftPhone = e.target.value; return; }
    if (e.target.id === 'portalOtpInput') { ui.portalOtpInput = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = ui.portalOtpInput; return; }
    if (e.target.id === 'cmdInput') { ui.cmdQuery = e.target.value; ui.cmdSelectedIdx = 0; renderCmdPalette(); }
  });

  // IME-safe Enter-to-submit for chat composer textarea
  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'inboxComposerInput' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (e.isComposing || e.keyCode === 229) return;
      var form = document.getElementById('inboxComposerForm');
      if (form) form.requestSubmit();
      return;
    }

    // Keyboard activation for clickable table rows
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches('tr.clickable[tabindex="0"]')) {
      e.preventDefault();
      e.target.click();
      return;
    }

    // Command Palette keyboard navigation
    if (dom.cmdModal.open) {
      var list = dom.cmdResults._actions || [];
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        ui.cmdSelectedIdx = Math.min(list.length - 1, ui.cmdSelectedIdx + 1);
        renderCmdPalette();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        ui.cmdSelectedIdx = Math.max(0, ui.cmdSelectedIdx - 1);
        renderCmdPalette();
        return;
      }
      if (e.key === 'Enter' && list.length && e.target.id === 'cmdInput') {
        e.preventDefault();
        if (e.isComposing || e.keyCode === 229) return;
        var chosen = list[ui.cmdSelectedIdx] || list[0];
        dom.cmdModal.close();
        if (chosen) chosen.run();
        return;
      }
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dom.cmdModal.open) dom.cmdModal.close();
      else openCmdPalette();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      var col = document.body.classList.toggle('sidebar-collapsed');
      try { localStorage.setItem(SIDEBAR_KEY, col ? '1' : '0'); } catch (_e) {}
      dom.btnCollapseSidebar.setAttribute('aria-expanded', String(!col));
      return;
    }
    if (e.key === 'Escape') {
      closeDrawer();
      closeMobileNav();
    }
  });

  // Form submissions
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'inboxComposerForm') {
      e.preventDefault();
      var inp = document.getElementById('inboxComposerInput');
      var txt = inp ? inp.value.trim() : '';
      if (!txt) return;
      var curTh = engine.state.threads.find(function (t) { return t.id === ui.activeThreadId; });
      if (!curTh) return;
      var actor = engine.activeActor();
      if (ui.composerMode === 'note') {
        curTh.messages.push({ id: makeId('m'), role: 'internal-note', time: nowShort(), meta: actor.name + ' · Staff Only (Hidden from Patient)', text: txt });
        engine.pushLog({ tier: 'NOTES · INTERNAL', toolName: 'inbox.add_internal_note', status: 'OK', action: 'Added Staff Whisper Note — ' + curTh.id, target: 'Visible to staff only', payload: { thread_id: curTh.id, author: actor.name }, latencyMs: 38 });
        engine.commit('Internal staff note added');
      } else {
        // Sending a staff reply pauses AI, but NEVER silently clears clinical escalation!
        curTh.mode = 'human';
        curTh.messages.push({ id: makeId('m'), role: 'outbound-human', time: nowShort(), meta: actor.name + ' (' + actor.role + ')', text: txt });
        curTh.updated = 'Just now';
        engine.state.threads.splice(engine.state.threads.indexOf(curTh), 1);
        engine.state.threads.unshift(curTh);
        engine.pushLog({ tier: 'INBOX · REPLY', toolName: 'inbox.send_staff_reply', status: 'OK', action: 'Staff Reply Sent — ' + curTh.channel, target: 'AI auto-paused · ' + curTh.id, payload: { thread_id: curTh.id, actor: actor.name }, latencyMs: 74 });
        engine.commit('Reply sent — AI paused for this patient');
      }
      setTimeout(function () { var nf = document.getElementById('inboxComposerInput'); if (nf) nf.focus(); }, 0);
      return;
    }

    if (e.target.id === 'portalBookingForm') {
      e.preventDefault();
      var name = (ui.portalDraftName || '').trim();
      var phone = (ui.portalDraftPhone || '').trim();
      var errEl = document.getElementById('portalErr');
      var svc = engine.getService(ui.portalServiceId);
      var prov = engine.getProvider(svc.providerId);

      function showErr(msg, focusId) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
        var el = focusId && document.getElementById(focusId);
        if (el) el.focus();
      }

      if (name.length < 2) { showErr('Please enter your full name.', 'portalName'); return; }
      if (phone.replace(/\D/g, '').length < 7) { showErr('Please enter a valid US mobile phone number.', 'portalContact'); return; }
      if (!ui.portalPrivacyConsent || !ui.portalPolicyConsent) { showErr('Please check both consent and reschedule policy acknowledgments to continue.', 'portalConsent'); return; }
      errEl.style.display = 'none';

      // Clinical Pre-Screen Flag -> Route to RN instead of blindly booking laser room!
      if (ui.portalSafetyFlag) {
        var ptFlag = engine.ensurePatient({ name: name, phone: phone, consent: true, smsOptIn: true, consentSource: 'Booking Portal' });
        var thNew = {
          id: makeId('th'),
          patientId: ptFlag.id,
          channel: 'Web Portal',
          channelCode: 'SM',
          mode: 'human',
          escalated: true,
          escalationReasons: ['patient-requested RN pre-screen'],
          assignedClinician: 'Claire Dizon, RN',
          waitMinutes: 1,
          unread: 1,
          updated: 'Just now',
          messages: [
            { id: makeId('m'), role: 'inbound', time: nowShort(), text: 'Requested RN/MD clinical pre-screen prior to booking ' + svc.name + ' (' + ui.portalDate + ' ' + (ui.portalTime || '') + ').' },
            { id: makeId('m'), role: 'outbound-ai', time: nowShort(), meta: 'Clinical Safety Guardrail · Routed to RN', text: 'Received! Claire Dizon, RN will text you shortly to confirm eligibility before locking the treatment room. Zero charge today.' }
          ]
        };
        engine.state.threads.unshift(thNew);
        engine.state.approvals.unshift({
          id: makeId('ap'),
          title: 'Pre-Booking RN Screen — ' + ptFlag.name,
          detail: 'Patient flagged RN clearance request before locking ' + svc.name + '.',
          risk: 'Clinical Guardrail',
          toolName: 'clinical.escalate_rn_review',
          requester: 'Booking Portal',
          queuedAt: nowShort(),
          linkedThreadId: thNew.id,
          linkedBookingId: null,
          actionLabel: 'Approve RN Sign-Off',
          proposedPayload: { patient_masked: maskName(ptFlag.name), service: svc.name }
        });
        engine.pushLog({ tier: 'GUARDRAIL · RN', toolName: 'clinical.prescreen_request', status: 'PAUSED', action: 'Pre-Booking RN Screen Routed — ' + maskName(name), target: 'Held room lock until clinical review completes', payload: { service: svc.name }, latencyMs: 78 });
        ui.portalReceipt = {
          code: 'PRE-' + Math.floor(1000 + Math.random() * 9000),
          patientName: name,
          serviceName: svc.name + ' (RN Pre-Screen)',
          duration: svc.duration,
          priceUsd: svc.priceUsd,
          providerName: 'Claire Dizon, RN',
          resource: 'Clinical Review Queue',
          date: ui.portalDate,
          timeSlot: ui.portalTime || 'Pending Review',
          otpVerified: ui.portalOtpVerified,
          released: false
        };
        engine.commit('Routed RN pre-screen request to Inbox & Ops');
        return;
      }

      if (engine.state.reservationPolicy.requireSmsOtp && !ui.portalOtpVerified) {
        showErr('Please verify your mobile number via the 6-digit SMS code first.');
        return;
      }
      if (!ui.portalTime) { showErr('No open slots remain on this date — please select another day.'); return; }

      var res = engine.createBooking({
        patientName: name,
        phone: phone,
        serviceId: svc.id,
        providerId: prov.id,
        date: ui.portalDate,
        timeSlot: ui.portalTime,
        source: 'Portal',
        otpVerified: ui.portalOtpVerified,
        otpRef: ui.portalOtpCode ? 'OTP-' + ui.portalOtpCode.slice(-4) : '',
        confirmStage: 'sms_confirmed',
        intakeDone: Object.keys(ui.portalReadiness).length > 0,
        consentDone: true,
        policyAck: true,
        silentCommit: true
      });
      if (!res || !res.booking) {
        showErr('That slot was just claimed in another window — please pick another open time.');
        renderApp();
        return;
      }
      ui.portalReceipt = {
        bookingId: res.booking.id,
        code: res.booking.code,
        patientName: name,
        serviceName: svc.name,
        duration: svc.duration,
        durationMin: svc.durationMin,
        priceUsd: svc.priceUsd,
        providerId: prov.id,
        providerName: prov.name,
        resource: prov.resource,
        date: res.booking.date,
        timeSlot: res.booking.timeSlot,
        otpVerified: res.booking.otpVerified
      };
      engine.commit('Reservation confirmed: ' + res.booking.code);
      return;
    }

    if (e.target.id === 'quickBookForm') {
      e.preventDefault();
      var qPid = (document.getElementById('qbPatientId').value || '').trim();
      var qName = (document.getElementById('qbName').value || '').trim();
      var qContact = (document.getElementById('qbContact').value || '').trim();
      if (qName.length < 2) { showToast('Enter a valid patient name'); return; }
      var qOtp = document.getElementById('qbOtpVerified').checked;
      var qEnroll = document.getElementById('qbEnrollCadence').checked;
      var resQb = engine.createBooking({
        patientId: qPid || undefined,
        patientName: qName,
        phone: qContact || 'Direct Desk',
        serviceId: document.getElementById('qbService').value,
        providerId: document.getElementById('qbProvider').value,
        date: document.getElementById('qbDate').value,
        timeSlot: document.getElementById('qbTime').value,
        source: 'Front Desk',
        otpVerified: qOtp,
        confirmStage: qOtp ? 'sms_confirmed' : (qEnroll ? 'sms_sent' : 'soft_hold')
      });
      if (resQb && resQb.booking) closeDrawer();
      return;
    }

    if (e.target.id === 'drawerReschedForm' && ui.drawer && ui.drawer.type === 'booking') {
      e.preventDefault();
      var mv = engine.rescheduleBooking(
        ui.drawer.id,
        document.getElementById('rsDate').value,
        document.getElementById('rsTime').value,
        document.getElementById('rsProv').value
      );
      if (mv && mv.booking) ui.drawerRescheduleOpen = false;
      return;
    }

    if (e.target.id === 'addPatientForm') {
      e.preventDefault();
      var aName = (document.getElementById('apName').value || '').trim();
      var aPhone = (document.getElementById('apPhone').value || '').trim();
      var aErr = document.getElementById('apErr');
      if (aName.length < 2 || aPhone.replace(/\D/g, '').length < 7) {
        aErr.textContent = 'Enter a valid full name and US phone number.';
        aErr.style.display = 'block';
        return;
      }
      var dup = engine.state.patients.find(function (p) {
        return p.phone.replace(/\D/g, '') === aPhone.replace(/\D/g, '') && p.phone.replace(/\D/g, '').length >= 7;
      });
      if (dup) {
        aErr.textContent = 'A patient with this phone number already exists (' + dup.name + ').';
        aErr.style.display = 'block';
        return;
      }
      var pkgVal = document.getElementById('apPkg').value;
      var pkgObj = null;
      var tags = [document.getElementById('apTag').value];
      if (pkgVal) {
        var parts = pkgVal.split('|');
        pkgObj = { name: parts[0], total: Number(parts[1]) || 4, used: 0, expires: 'Jun 2027' };
        if (tags.indexOf('Package') === -1) tags.push('Package');
      }
      var newPt = {
        id: makeId('pt'),
        name: aName,
        phone: aPhone,
        email: (document.getElementById('apEmail').value || '').trim(),
        preferredChannel: 'SMS',
        avatarCls: ['av-sage', 'av-slate', 'av-stone', 'av-sand', 'av-moss'][engine.state.patients.length % 5],
        tags: tags,
        baseLtvUsd: 0,
        consent: document.getElementById('apConsent').checked,
        consentTimestamp: document.getElementById('apConsent').checked ? DATES[0].isoDate + ' ' + nowShort() + ' CST' : null,
        consentSource: 'Front Desk Form',
        smsOptIn: document.getElementById('apSmsOptIn').checked,
        recallDue: false,
        lastVisitDaysAgo: null,
        recallIntervalDays: 45,
        recommendedServiceId: engine.state.treatments[0].id,
        recallStatus: 'none',
        pkg: pkgObj,
        attendance: { completed: 0, lateCancels: 0, noShows: 0 }
      };
      engine.state.patients.unshift(newPt);
      engine.state.internalNotes[newPt.id] = {
        text: (document.getElementById('apNotes').value || '').trim() || 'Added at front desk.',
        updatedBy: engine.activeActor().name,
        updatedAt: DATES[0].monthDay
      };
      engine.pushLog({ tier: 'CRM · CREATE', toolName: 'patients.create_record', status: 'VERIFIED', action: 'Added Patient — ' + maskName(aName), target: 'Consent=' + newPt.consent + ' · SMS Opt-In=' + newPt.smsOptIn, payload: { patient_id: newPt.id, consent: newPt.consent, sms_opt_in: newPt.smsOptIn }, latencyMs: 66 });
      engine.commit('Added ' + aName + ' to Patient Directory');
      closeDrawer();
      return;
    }

    if (e.target.id === 'delayForm') {
      e.preventDefault();
      engine.broadcastDelay(document.getElementById('dlProv').value, Number(document.getElementById('dlMin').value) || 15);
      closeDrawer();
      return;
    }

    if (e.target.id === 'addWaitlistForm') {
      e.preventDefault();
      var wPt = engine.getPatient(document.getElementById('wlPatient').value);
      engine.state.waitlist.unshift({
        id: makeId('wl'),
        patientId: document.getElementById('wlPatient').value,
        serviceId: document.getElementById('wlService').value,
        preferredWindow: (document.getElementById('wlWindow').value || 'Any').trim(),
        channel: document.getElementById('wlChannel').value,
        waitingSince: 'Just now',
        priorityNote: wPt && wPt.tags.indexOf('VIP') !== -1 ? 'VIP' : 'Standard'
      });
      engine.commit('Added ' + (wPt ? wPt.name : 'patient') + ' to waitlist');
      closeDrawer();
      return;
    }

    if (e.target.id === 'addServiceForm') {
      e.preventDefault();
      if (!engine.requireOwner('Add Treatment')) return;
      var dur = Math.max(15, Number(document.getElementById('nsDur').value) || 45);
      var svcNew = {
        id: makeId('svc'),
        name: (document.getElementById('nsName').value || '').trim(),
        duration: dur + 'm',
        durationMin: dur,
        prepMin: 10,
        priceUsd: Math.max(0, Number(document.getElementById('nsPrice').value) || 0),
        providerId: document.getElementById('nsProv').value,
        blurb: (document.getElementById('nsBlurb').value || 'Provider-approved protocol.').trim(),
        readinessChecks: [
          { id: 'prep-ok', label: 'Ready to arrive 10 min early for consultation & check-in', safetyFlag: false }
        ]
      };
      if (!svcNew.name) return;
      engine.state.treatments.push(svcNew);
      engine.pushLog({ tier: 'POLICY · UPDATE', toolName: 'catalog.add_service', status: 'VERIFIED', action: 'Added Treatment — ' + svcNew.name, target: svcNew.duration + ' · ' + fmtUsd(svcNew.priceUsd), payload: { service_id: svcNew.id, price_usd: svcNew.priceUsd }, latencyMs: 58 });
      engine.commit('Added ' + svcNew.name + ' to catalog');
      closeDrawer();
      return;
    }

    if (e.target.id === 'settingsIdentityForm') {
      e.preventDefault();
      if (!engine.requireOwner('Save Clinic Identity')) return;
      var cfg = engine.state.config;
      cfg.clinicName = (document.getElementById('setClinicName').value || cfg.clinicName).trim();
      cfg.branch = (document.getElementById('setBranch').value || cfg.branch).trim();
      cfg.domain = (document.getElementById('setDomain').value || cfg.domain).trim().replace(/^https?:\/\//, '');
      cfg.staffName = (document.getElementById('setStaffName').value || cfg.staffName).trim();
      cfg.staffInitials = initials(cfg.staffName);
      cfg.hours = (document.getElementById('setHours').value || cfg.hours).trim();
      cfg.prepNote = (document.getElementById('setPrepNote').value || cfg.prepNote).trim();
      engine.pushLog({ tier: 'POLICY · UPDATE', toolName: 'settings.update_identity', status: 'VERIFIED', action: 'Saved Clinic Identity & Presence', target: cfg.clinicName + ' · ' + cfg.branch, payload: { clinic_name: cfg.clinicName, domain: cfg.domain }, latencyMs: 52 });
      engine.commit('Clinic identity saved & synced');
    }
  });

  // Boot
  renderApp();
})();
