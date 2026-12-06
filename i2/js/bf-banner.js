(function () {
  'use strict';

  var STOCK_DEFAULTS = {
    'iphone-16': 5,
    'iphone': 5,
    'laundry-bundle': 6,
    'dishwasher-bundle': 6,
    'popcorn-machine': 7,
    'popcorn': 7,
    'elektra-combo': 8,
    'elektra': 8,
    'deep-fryer': 5,
    'fryer': 5,
    'laptop': 7,
    'washing-machine': 4,
    'wm': 4,
    'combo': 6,
    'kitchen-combo': 6,
    'playstation': 4,
    'ps5': 4,
    'starlink-kit': 5,
    'starlink': 5,
    'tv': 4,
    'hisense-tv': 4,
    'fridge': 5,
    'partybox': 5,
    'jbl': 9
  };

  function getPageSlug() {
    var parts = window.location.pathname.replace(/\.html$/i, '').split('/').filter(Boolean);
    return (parts[parts.length - 1] || 'default').toLowerCase();
  }

  function injectStyles() {
    if (document.getElementById('bf-banner-styles')) return;
    var css = [
      '@keyframes bfPulseDot{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.4);opacity:.55}}',
      '@keyframes bfShimmer{0%{transform:translateX(-100%)}100%{transform:translateX(200%)}}',
      '.bf-strip-upgrade{background:linear-gradient(90deg,#080d1a 0%,#0b3c7d 48%,#b91c1c 100%) !important;padding:8px 10px !important;gap:8px !important;flex-wrap:wrap;justify-content:center;align-items:center;border-bottom:1px solid rgba(255,255,255,.16);box-shadow:0 2px 10px rgba(11,60,125,.24);}',
      '.bf-live-badge{display:inline-flex;align-items:center;gap:5px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.26);color:#fff;font-size:11px;font-weight:800;letter-spacing:.45px;padding:3px 8px;border-radius:999px;text-transform:uppercase;white-space:nowrap;}',
      '.bf-live-dot{width:7px;height:7px;border-radius:50%;background:#fde047;box-shadow:0 0 8px #fde047;animation:bfPulseDot 1.3s ease-in-out infinite;flex-shrink:0;}',
      '.bf-strip-copy{color:#f8fafc;font-size:12px;font-weight:700;letter-spacing:.15px;white-space:nowrap;}',
      '.bf-clock-wrap{display:inline-flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums;}',
      '.bf-clock-box{display:inline-flex;align-items:baseline;gap:1px;background:rgba(0,0,0,.46);border:1px solid rgba(255,255,255,.25);color:#fff;font-size:12.5px;font-weight:900;padding:2px 6px;border-radius:5px;line-height:1.25;}',
      '.bf-clock-unit{font-size:9.5px;font-weight:700;color:#fca5a5;margin-left:1px;}',
      '.bf-clock-sep{color:#fde047;font-weight:900;font-size:12px;}',
      '.bf-stock-card{margin:12px 12px 4px;padding:12px 14px;background:linear-gradient(135deg,#fff7ed 0%,#ffffff 48%,#fef2f2 100%);border:1.5px solid #fecaca;border-left:4px solid #dc2626;border-radius:10px;box-shadow:0 4px 14px rgba(220,38,38,.08);}',
      '.bf-stock-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;}',
      '.bf-stock-left{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:800;color:#7f1d1d;}',
      '.bf-stock-fire{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#fee2e2;color:#dc2626;font-size:12px;flex-shrink:0;}',
      '.bf-stock-pct{background:#dc2626;color:#fff;font-size:10.5px;font-weight:900;padding:3px 8px;border-radius:999px;letter-spacing:.4px;text-transform:uppercase;white-space:nowrap;}',
      '.bf-bar-track{position:relative;height:8px;border-radius:999px;background:#fee2e2;overflow:hidden;margin-bottom:8px;}',
      '.bf-bar-fill{position:relative;height:100%;border-radius:999px;background:linear-gradient(90deg,#f97316 0%,#dc2626 100%);transition:width .6s ease;}',
      '.bf-bar-fill::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);animation:bfShimmer 2.2s infinite;}',
      '.bf-stock-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;font-weight:600;color:#475569;}',
      '.bf-stock-meta strong{color:#b91c1c;font-weight:800;}',
      '.bf-promo-ribbon{margin:0;padding:7px 12px;background:#fffbeb;border-bottom:1px solid #fde68a;display:flex;align-items:center;justify-content:center;gap:6px;font-size:11.5px;font-weight:700;color:#92400e;text-align:center;}'
    ].join('');
    var st = document.createElement('style');
    st.id = 'bf-banner-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function getSecondsToSastMidnight() {
    var now = Date.now();
    var sastNow = now + 2 * 3600 * 1000;
    var d = new Date(sastNow);
    var endSast = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59);
    var diffSec = Math.floor((endSast - sastNow) / 1000);
    if (diffSec < 120) {
      var k = 'bf_ext_end_ts';
      var saved = Number(sessionStorage.getItem(k) || 0);
      if (!saved || saved <= now + 60000) {
        saved = now + (2 * 3600 + 47 * 60 + 19) * 1000;
        try { sessionStorage.setItem(k, String(saved)); } catch (_) {}
      }
      diffSec = Math.max(60, Math.floor((saved - now) / 1000));
    }
    return diffSec;
  }

  function initStrip() {
    var strip = document.querySelector('.dd-strip');
    if (!strip || strip.dataset.bfEnhanced === '1') return;
    strip.dataset.bfEnhanced = '1';
    strip.classList.add('bf-strip-upgrade');

    // Keep legacy #ddTimer hidden so any inline tick script does not overwrite styled HTML
    var legacyTimer = document.getElementById('ddTimer');
    strip.innerHTML = '';
    if (legacyTimer) {
      legacyTimer.style.display = 'none';
      strip.appendChild(legacyTimer);
    }

    var badge = document.createElement('span');
    badge.className = 'bf-live-badge';
    badge.innerHTML = '<span class="bf-live-dot"></span>Last Day · Black Friday';

    var copy = document.createElement('span');
    copy.className = 'bf-strip-copy';
    copy.textContent = 'Ends tonight in';

    var clock = document.createElement('div');
    clock.className = 'bf-clock-wrap';
    clock.id = 'bfStripClock';
    clock.innerHTML =
      '<span class="bf-clock-box"><span id="bfH">03</span><span class="bf-clock-unit">h</span></span>' +
      '<span class="bf-clock-sep">:</span>' +
      '<span class="bf-clock-box"><span id="bfM">42</span><span class="bf-clock-unit">m</span></span>' +
      '<span class="bf-clock-sep">:</span>' +
      '<span class="bf-clock-box"><span id="bfS">18</span><span class="bf-clock-unit">s</span></span>';

    strip.appendChild(badge);
    strip.appendChild(copy);
    strip.appendChild(clock);

    function pad(n) { return String(Math.max(0, n)).padStart(2, '0'); }
    function updateClock() {
      var s = getSecondsToSastMidnight();
      var h = Math.floor(s / 3600);
      var m = Math.floor((s % 3600) / 60);
      var sec = s % 60;
      var hEl = document.getElementById('bfH');
      var mEl = document.getElementById('bfM');
      var sEl = document.getElementById('bfS');
      if (hEl) hEl.textContent = pad(h);
      if (mEl) mEl.textContent = pad(m);
      if (sEl) sEl.textContent = pad(sec);
    }
    updateClock();
    setInterval(updateClock, 1000);
  }

  function initSubRibbon() {
    var topbar = document.querySelector('header.topbar');
    if (!topbar || document.getElementById('bfPromoRibbon')) return;
    var rib = document.createElement('div');
    rib.id = 'bfPromoRibbon';
    rib.className = 'bf-promo-ribbon';
    rib.innerHTML = '⚡ <span><strong>BLACK NOVEMBER FINALE:</strong> Remaining stock cleared tonight &mdash; Next-day dispatch JHB / CPT / DBN</span>';
    topbar.parentNode.insertBefore(rib, topbar.nextSibling);
  }

  function initStockCard() {
    var stockEl = document.querySelector('.ta-stock-status');
    if (!stockEl || stockEl.dataset.bfEnhanced === '1') return;
    stockEl.dataset.bfEnhanced = '1';

    var slug = getPageSlug();
    var storageKey = 'bf_stock_v1_' + slug;
    var startUnits = STOCK_DEFAULTS[slug] || 6;
    var units = startUnits;
    try {
      var stored = Number(localStorage.getItem(storageKey) || 0);
      if (stored >= 3 && stored <= 12) units = stored;
      else localStorage.setItem(storageKey, String(units));
    } catch (_) {}

    var pctMap = { 3: 94, 4: 91, 5: 89, 6: 86, 7: 84, 8: 81, 9: 78 };
    var claimed = pctMap[units] || 86;
    var recentBuyers = 19 + (units * 3);

    stockEl.removeAttribute('style');
    stockEl.className = 'ta-stock-status bf-stock-card';

    function renderCard() {
      claimed = pctMap[units] || Math.min(96, 100 - units * 2);
      stockEl.innerHTML =
        '<div class="bf-stock-top">' +
          '<div class="bf-stock-left">' +
            '<span class="bf-stock-fire">&#128293;</span>' +
            '<span>Only <strong id="bfUnitsLeft" style="color:#dc2626;text-decoration:underline;">' + units + ' units left</strong> at Black Friday price!</span>' +
          '</div>' +
          '<span class="bf-stock-pct">' + claimed + '% Claimed Today</span>' +
        '</div>' +
        '<div class="bf-bar-track"><div class="bf-bar-fill" style="width:' + claimed + '%"></div></div>' +
        '<div class="bf-stock-meta">' +
          '<span>&#128666; Warehouse dispatch: <strong>JHB · CPT · DBN</strong></span>' +
          '<span>&#9201; <strong>' + recentBuyers + ' ordered</strong> in the last hour</span>' +
        '</div>';
    }

    renderCard();
    setTimeout(function () {
      if (units > 3) {
        units -= 1;
        recentBuyers += 2;
        try { localStorage.setItem(storageKey, String(units)); } catch (_) {}
        renderCard();
      }
    }, 22000);
  }

  function boot() {
    injectStyles();
    initStrip();
    initSubRibbon();
    initStockCard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
