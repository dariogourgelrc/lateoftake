// tracking.js - Multi-tenant Dynamic Tracking, Pixel & UTM Preservation Engine for Takealot
(function() {
  'use strict';

  // 1. CAPTURE, MERGE & PRESERVE ALL UTM PARAMETERS + UTMIFY LEAD ID IMMEDIATELY
  var utmKeys = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 
    'utm_id', 'src', 'sck', 'xcod', 'fbclid', 'gclid', 'ttclid'
  ];
  var currentUrlParams = new URLSearchParams(window.location.search);
  var storedUtms = {};

  try {
    var rawStored = localStorage.getItem('takealot_tracking_params') || sessionStorage.getItem('takealot_tracking_params');
    if (rawStored) {
      storedUtms = JSON.parse(rawStored) || {};
    } else {
      var cookieMatch = document.cookie.match(/(?:^|; )takealot_utms=([^;]*)/);
      if (cookieMatch) {
        storedUtms = JSON.parse(decodeURIComponent(cookieMatch[1])) || {};
      }
    }
  } catch (_) {}

  var capturedUtms = Object.assign({}, storedUtms);
  var foundInUrl = false;

  utmKeys.forEach(function(k) {
    var val = currentUrlParams.get(k);
    if (val && val.trim()) {
      val = val.trim();
      foundInUrl = true;
      var prev = capturedUtms[k];
      if ((k === 'utm_source' || k === 'src' || k === 'sck' || k === 'xcod') && typeof prev === 'string' && prev.indexOf('jLj') !== -1 && val.indexOf('jLj') === -1) {
        var prevLeadMatch = prev.match(/jLj([0-9a-f]{24})/i);
        if (prevLeadMatch && k === 'utm_source') {
          capturedUtms[k] = val + 'jLj' + prevLeadMatch[1];
        }
        return;
      }
      if (k === 'utm_content' && typeof prev === 'string' && prev.indexOf('::') !== -1 && val.indexOf('::') === -1) {
        var prevParts = prev.split('::').filter(Boolean);
        var prevClid = prevParts.length >= 2 ? prevParts[prevParts.length - 1] : (capturedUtms.fbclid || '');
        if (prevClid) {
          capturedUtms[k] = val + '::' + prevClid + '::';
          return;
        }
      }
      capturedUtms[k] = val;
    }
  });

  function enrichAndSaveUtms() {
    try {
      // Extract fbclid from utm_content::fbclid:: or _fbc cookie if missing
      if (!capturedUtms.fbclid && typeof capturedUtms.utm_content === 'string' && capturedUtms.utm_content.indexOf('::') !== -1) {
        var cParts = capturedUtms.utm_content.split('::').filter(Boolean);
        if (cParts.length >= 2) capturedUtms.fbclid = cParts[cParts.length - 1];
      }
      if (!capturedUtms.fbclid) {
        var fbcCookie = document.cookie.match(/(?:^|; )_fbc=([^;]*)/);
        var fbcVal = (fbcCookie ? decodeURIComponent(fbcCookie[1]) : '') || localStorage.getItem('takealot_fbc') || '';
        if (fbcVal && fbcVal.indexOf('fb.') === 0) {
          var fParts = fbcVal.split('.');
          if (fParts.length >= 4) capturedUtms.fbclid = fParts.slice(3).join('.');
        }
      }

      // Immediately synthesize & persist _fbc and _fbp cookies + localStorage
      if (capturedUtms.fbclid) {
        var existingFbc = document.cookie.match(/(?:^|; )_fbc=([^;]*)/);
        var finalFbc = existingFbc ? decodeURIComponent(existingFbc[1]) : (localStorage.getItem('takealot_fbc') || ('fb.1.' + Date.now() + '.' + capturedUtms.fbclid));
        document.cookie = '_fbc=' + finalFbc + '; path=/; max-age=7776000; SameSite=Lax';
        localStorage.setItem('takealot_fbc', finalFbc);
      }
      var existingFbp = document.cookie.match(/(?:^|; )_fbp=([^;]*)/);
      var finalFbp = existingFbp ? decodeURIComponent(existingFbp[1]) : (localStorage.getItem('takealot_fbp') || ('fb.1.' + Date.now() + '.' + Math.floor(1000000000 + Math.random() * 9000000000)));
      if (!existingFbp) {
        document.cookie = '_fbp=' + finalFbp + '; path=/; max-age=7776000; SameSite=Lax';
      }
      localStorage.setItem('takealot_fbp', finalFbp);

      // Attach UTMify Lead ID (jLj<24-hex>) from localStorage.getItem('lead') if available
      var leadRaw = localStorage.getItem('lead');
      var leadId = null;
      if (leadRaw) {
        try {
          var leadObj = JSON.parse(leadRaw);
          if (leadObj && leadObj._id && /^[0-9a-f]{24}$/i.test(leadObj._id)) {
            leadId = leadObj._id;
          }
        } catch (_) {}
      }
      if (!leadId) {
        ['utm_source', 'src', 'sck', 'xcod'].forEach(function(k) {
          if (!leadId && capturedUtms[k]) {
            var m = String(capturedUtms[k]).match(/jLj([0-9a-f]{24})/i);
            if (m && m[1]) leadId = m[1];
          }
        });
      }

      if (leadId) {
        var baseSource = ((capturedUtms.utm_source || (capturedUtms.utm_campaign || capturedUtms.fbclid ? 'FB' : 'organic')).split(/jLj/i)[0] || 'FB').trim();
        capturedUtms.utm_source = baseSource + 'jLj' + leadId;
        var baseContent = capturedUtms.utm_content ? String(capturedUtms.utm_content).split('::')[0] : '';
        var subId = capturedUtms.utm_source + 'hQwK21wXxR' + (capturedUtms.utm_campaign || '') + 'hQwK21wXxR' + (capturedUtms.utm_medium || '') + 'hQwK21wXxR' + baseContent + 'hQwK21wXxR' + (capturedUtms.utm_term || '');
        if (!capturedUtms.sck || String(capturedUtms.sck).indexOf('jLj') === -1) capturedUtms.sck = subId;
        if (!capturedUtms.src || String(capturedUtms.src).indexOf('jLj') === -1) capturedUtms.src = subId;
        if (!capturedUtms.xcod || String(capturedUtms.xcod).indexOf('jLj') === -1) capturedUtms.xcod = subId;
      }

      if (capturedUtms.fbclid && capturedUtms.utm_content && String(capturedUtms.utm_content).indexOf('::') === -1) {
        capturedUtms.utm_content = capturedUtms.utm_content + '::' + capturedUtms.fbclid + '::';
      }

      if (Object.keys(capturedUtms).length > 0) {
        localStorage.setItem('takealot_tracking_params', JSON.stringify(capturedUtms));
        sessionStorage.setItem('takealot_tracking_params', JSON.stringify(capturedUtms));
        document.cookie = 'takealot_utms=' + encodeURIComponent(JSON.stringify(capturedUtms)) + '; path=/; max-age=2592000; SameSite=Lax';
      }
    } catch (_) {}

    // Silently reflect restored/enriched UTMs into the URL query string so UTMify scripts read them directly
    try {
      if (capturedUtms && Object.keys(capturedUtms).length > 0 && window.history && window.history.replaceState) {
        var restoreParams = new URLSearchParams(window.location.search);
        var changed = false;
        Object.keys(capturedUtms).forEach(function(k) {
          if (!capturedUtms[k]) return;
          var cur = restoreParams.get(k);
          if (!cur ||
              ((k === 'utm_source' || k === 'src' || k === 'sck' || k === 'xcod') && cur.indexOf('jLj') === -1 && String(capturedUtms[k]).indexOf('jLj') !== -1) ||
              (k === 'utm_content' && cur.indexOf('::') === -1 && String(capturedUtms[k]).indexOf('::') !== -1)) {
            restoreParams.set(k, capturedUtms[k]);
            changed = true;
          }
        });
        if (changed) {
          var newUrl = window.location.pathname + '?' + restoreParams.toString() + window.location.hash;
          window.history.replaceState(null, '', newUrl);
        }
      }
    } catch (_) {}
  }

  enrichAndSaveUtms();
  // Re-run enrichment when UTMify pixel.js finishes creating localStorage.getItem('lead')
  [1000, 2500, 5200, 7500].forEach(function(ms) {
    setTimeout(function() {
      enrichAndSaveUtms();
      appendUtmsToLinks();
    }, ms);
  });

  window.takealotTrackingParams = capturedUtms;
  window.getTakealotUtms = function() {
    enrichAndSaveUtms();
    return window.takealotTrackingParams || {};
  };

  function mergeParamIntoSearchParams(searchParams, k, val) {
    if (!val) return;
    var cur = searchParams.get(k);
    if (!cur) {
      searchParams.set(k, val);
      return;
    }
    if ((k === 'utm_source' || k === 'src' || k === 'sck' || k === 'xcod') && cur.indexOf('jLj') === -1 && String(val).indexOf('jLj') !== -1) {
      searchParams.set(k, val);
      return;
    }
    if (k === 'utm_content' && cur.indexOf('::') === -1 && String(val).indexOf('::') !== -1) {
      searchParams.set(k, val);
      return;
    }
  }

  // Helper to build a URL with preserved UTMs for programmatic navigation
  window.buildTrackedUrl = function(targetUrl) {
    if (!targetUrl) return targetUrl;
    try {
      enrichAndSaveUtms();
      var u = new URL(targetUrl, window.location.href);
      var params = window.takealotTrackingParams || {};
      Object.keys(params).forEach(function(k) {
        mergeParamIntoSearchParams(u.searchParams, k, params[k]);
      });
      return u.pathname + u.search + u.hash;
    } catch (_) {
      return targetUrl;
    }
  };

  // 2. PRESERVE UTMS ON ALL INTERNAL LINKS SO UTMIFY & CHECKOUT RECEIVE THEM
  function appendUtmsToLinks() {
    var keys = Object.keys(capturedUtms);
    if (keys.length === 0) return;

    var links = document.querySelectorAll('a[href]');
    links.forEach(function(a) {
      var href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('tel:') || href.startsWith('mailto:')) return;
      try {
        var u = new URL(href, window.location.href);
        if (u.origin === window.location.origin) {
          keys.forEach(function(k) {
            mergeParamIntoSearchParams(u.searchParams, k, capturedUtms[k]);
          });
          a.setAttribute('href', u.pathname + u.search + u.hash);
        }
      } catch (_) {}
    });
  }

  // Intercept click on any link to guarantee latest UTMs are attached
  document.addEventListener('click', function(e) {
    var a = e.target.closest('a');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('tel:') || href.startsWith('mailto:')) return;
    try {
      enrichAndSaveUtms();
      var u = new URL(href, window.location.href);
      if (u.origin === window.location.origin) {
        var params = window.takealotTrackingParams || {};
        Object.keys(params).forEach(function(k) {
          mergeParamIntoSearchParams(u.searchParams, k, params[k]);
        });
        a.setAttribute('href', u.pathname + u.search + u.hash);
      }
    } catch (_) {}
  }, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', appendUtmsToLinks);
  } else {
    appendUtmsToLinks();
  }

  // 3. BASE META / FACEBOOK PIXEL (1244405789971679)
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');

  var DEFAULT_FB_PIXEL = '1244405789971679';
  var DEFAULT_UTMIFY_PIXEL = '6b14e0ac21a05c7c9366db43';

  try {
    fbq('init', DEFAULT_FB_PIXEL);
    fbq('track', 'PageView');
    window._activeFacebookPixelIds = [DEFAULT_FB_PIXEL];
  } catch (e) {}

  // 4. UTMIFY PIXEL (6b14e0ac21a05c7c9366db43) & UTM REPASSADOR
  window.pixelId = DEFAULT_UTMIFY_PIXEL;
  if (!document.getElementById('utmify-pixel-tag')) {
    var px = document.createElement('script');
    px.id = 'utmify-pixel-tag';
    px.src = 'https://cdn.utmify.com.br/scripts/pixel/pixel.js';
    px.async = true;
    px.defer = true;
    document.head.appendChild(px);
  }

  if (!document.getElementById('utmify-utms-tag')) {
    var utmScript = document.createElement('script');
    utmScript.id = 'utmify-utms-tag';
    utmScript.src = 'https://cdn.utmify.com.br/scripts/utms/latest.js';
    utmScript.async = true;
    utmScript.defer = true;
    utmScript.setAttribute('data-utmify-prevent-xcod', '');
    utmScript.setAttribute('data-utmify-prevent-subids', '');
    utmScript.setAttribute('data-utmify-ignore-iframe', '');
    document.head.appendChild(utmScript);
  }

  // 5. METRITO TRACKING CODE (MTC-3XB5PVD3)
  try {
    !(function(t,r,a,c,k,i,n,g){
    a="mtrt";c="script";k=window;i=document;n=new URL(location);g=n.searchParams;
    if(k[a])return;t="/"+a+"tag.js?id="+(g.get(a+"id")||t);n.host="sst."+n.host.replace(/^w{3}./i,"");
    [g.get(a+"url")||n.origin].concat(r).reduce(function(w,x){return w.catch(x?new Promise(function(y,z){
    n=i.createElement(c);n.src=x+t;n.async=!0;n.onload=y;n.onerror=z;
    g=i.getElementsByTagName(c)[0];g.parentNode.insertBefore(n,g)}):
    Promise.reject())},Promise.reject());a=k[a]=function(){a.track?
    a.track.apply(a,arguments):a.queue.push(arguments)};a.ver=1;a.queue=[];
    k.metrito||(k.metrito=a)})(
    "MTC-3XB5PVD3",["https://api.metrito.com/v2"]);
  } catch (_) {}

  // 6. OPTIONAL EXTRA PIXELS FROM /api/settings
  var parts = window.location.pathname.split('/').filter(Boolean);
  var prefix = (parts.length > 0 && !parts[0].endsWith('.html')) ? '/' + parts[0] + '/' : '/';
  var settingsUrl = prefix + 'api/settings';

  fetch(settingsUrl)
    .then(function(res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function(data) {
      if (!data) return;
      var tracking = data.tracking || (data.settings && data.settings.tracking) || {};

      var pixelIdsStr = tracking.facebookPixelIds || '';
      if (pixelIdsStr) {
        var pixelIds = pixelIdsStr.split(',').map(function(p) { return p.trim(); }).filter(Boolean);
        pixelIds.forEach(function(pid) {
          if (pid !== DEFAULT_FB_PIXEL) {
            try {
              fbq('init', pid);
              window._activeFacebookPixelIds.push(pid);
            } catch (e) {}
          }
        });
      }
    })
    .catch(function(err) {
      console.warn('[tracking] Store tracking notice:', err.message);
    });
})();
