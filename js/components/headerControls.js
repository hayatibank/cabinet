/* headerControls.js — cabinet.hayatibank.ru
 *
 * Presentation layer for the topbar (parity with invest / money):
 *
 * 1) The three preference controls (currency / metric / timezone) become hb3d
 *    dropdown triggers that sit over the EXISTING native <select>s. The select
 *    stays the single state holder (it is refilled from the preferences API
 *    and re-translated on a language switch), so investTopbarControls.js keeps
 *    working untouched. The panel is portalled to <body>: the right header rail
 *    is a horizontal scroll container and an in-flow panel would be clipped.
 *
 * 2) The auth button becomes an icon-only control (guest glyph <-> user glyph).
 *    The legacy controller writes button.textContent, which wipes the icon
 *    markup — a MutationObserver restores it and keeps the accessible label in
 *    sync. The auth FLOW (redirect / logout) stays in the legacy controller.
 *
 * Self-contained module: no imports, no changes to the app's import graph.
 */
(function () {
  'use strict';

  var PREFS_CHANGED_EVENT = 'hayatiPrefsChanged';

  /* ---------------------------------------------------------------------------
   * 1) Preference dropdowns
   * ------------------------------------------------------------------------- */

  var ddInstances = [];
  var ddDocBound = false;

  function ddOptions(inst) {
    return Array.from(inst.select.options).map(function (o) {
      return { value: o.value, label: (o.textContent || '').trim() };
    });
  }

  /* The select may briefly hold a value that is not (yet) in the option list
   * while the API refills it — fall back to the first option instead of
   * showing an empty trigger. */
  function ddCurrentValue(inst) {
    var opts = ddOptions(inst);
    var v = inst.select.value;
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].value === v) return v;
    }
    return opts.length ? opts[0].value : '';
  }

  function ddOptionLabel(inst, value) {
    var opts = ddOptions(inst);
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].value === value) return opts[i].label;
    }
    return value;
  }

  /* Rebuild the panel items from the select's own option nodes (single source
   * of truth): the option list is refilled from the preferences API and
   * re-translated on a language switch, so the items must follow it. */
  function ddRebuildItems(inst) {
    var wanted = ddOptions(inst);
    var values = wanted.map(function (w) { return w.value; });

    Array.from(inst.panel.querySelectorAll('.pref-dd__item')).forEach(function (btn) {
      if (values.indexOf(btn.dataset.value) === -1) btn.remove();
    });

    wanted.forEach(function (w) {
      var btn = null;
      var existing = inst.panel.querySelectorAll('.pref-dd__item');
      for (var i = 0; i < existing.length; i++) {
        if (existing[i].dataset.value === w.value) {
          btn = existing[i];
          break;
        }
      }
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pref-dd__item';
        btn.setAttribute('role', 'option');
        btn.dataset.value = w.value;
        btn.addEventListener('click', function () {
          if (inst.select.value !== w.value) {
            inst.select.value = w.value;
            inst.select.dispatchEvent(new Event('change', { bubbles: true }));
          }
          ddRebuildItems(inst);
          ddSync(inst);
          ddClose(inst);
          inst.trigger.focus();
        });
      }
      btn.textContent = w.label;
      inst.panel.appendChild(btn); // appendChild also restores the DOM order
    });
  }

  function ddSync(inst) {
    var value = ddCurrentValue(inst);
    inst.valueEl.textContent = ddOptionLabel(inst, value);
    Array.from(inst.panel.querySelectorAll('.pref-dd__item')).forEach(function (btn) {
      var on = btn.dataset.value === value;
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function ddPosition(inst) {
    var r = inst.trigger.getBoundingClientRect();
    var p = inst.panel;
    p.style.minInlineSize = Math.round(r.width) + 'px';
    var need = p.scrollHeight + 12;
    if (window.innerHeight - r.bottom < need && r.top > need) {
      p.style.top = '';
      p.style.bottom = Math.round(window.innerHeight - r.top + 6) + 'px';
      p.classList.add('is-up');
    } else {
      p.style.bottom = '';
      p.style.top = Math.round(r.bottom + 6) + 'px';
      p.classList.remove('is-up');
    }
    var left = Math.max(12, Math.min(r.left, window.innerWidth - p.offsetWidth - 12));
    p.style.left = Math.round(left) + 'px';
  }

  function ddOpen(inst) {
    ddInstances.forEach(function (i) {
      if (i !== inst) ddClose(i);
    });
    inst.panel.hidden = false;
    inst.panel.classList.add('is-open');
    inst.trigger.classList.add('is-open');
    inst.trigger.setAttribute('aria-expanded', 'true');
    ddPosition(inst);
  }

  function ddClose(inst) {
    inst.panel.classList.remove('is-open');
    inst.trigger.classList.remove('is-open');
    inst.trigger.setAttribute('aria-expanded', 'false');
    window.setTimeout(function () {
      if (!inst.panel.classList.contains('is-open')) inst.panel.hidden = true;
    }, 140);
  }

  function ddBindDoc() {
    if (ddDocBound) return;
    ddDocBound = true;
    document.addEventListener('click', function (e) {
      ddInstances.forEach(function (inst) {
        if (!inst.panel.classList.contains('is-open')) return;
        if (inst.trigger.contains(e.target) || inst.panel.contains(e.target)) return;
        ddClose(inst);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      ddInstances.forEach(function (inst) {
        if (!inst.panel.classList.contains('is-open')) return;
        ddClose(inst);
        inst.trigger.focus();
      });
    });
    window.addEventListener('scroll', function () {
      ddInstances.forEach(function (inst) {
        if (inst.panel.classList.contains('is-open')) ddPosition(inst);
      });
    }, { passive: true, capture: true });
    window.addEventListener('resize', function () {
      ddInstances.forEach(function (inst) {
        if (inst.panel.classList.contains('is-open')) ddPosition(inst);
      });
    });
  }

  function initPrefDropdowns() {
    document.querySelectorAll('[data-pref-dd]').forEach(function (wrap) {
      var trigger = wrap.querySelector('.pref-dd__trigger');
      var select = wrap.querySelector('select');
      var valueEl = wrap.querySelector('[data-pref-dd-value]');
      if (!trigger || !select || !valueEl) return;
      if (trigger.dataset.prefDdReady === '1') return;
      trigger.dataset.prefDdReady = '1';

      var panel = document.createElement('div');
      panel.className = 'pref-dd__panel';
      panel.setAttribute('role', 'listbox');
      panel.hidden = true;
      document.body.appendChild(panel);

      var inst = { trigger: trigger, select: select, valueEl: valueEl, panel: panel };

      trigger.addEventListener('click', function (e) {
        e.stopPropagation();
        if (panel.classList.contains('is-open')) ddClose(inst);
        else ddOpen(inst);
      });

      select.addEventListener('change', function () {
        ddRebuildItems(inst);
        ddSync(inst);
      });

      /* The option list is refilled from the preferences API and re-translated
       * on a language switch — mirror both. */
      if (typeof MutationObserver === 'function') {
        var mo = new MutationObserver(function () {
          ddRebuildItems(inst);
          ddSync(inst);
        });
        mo.observe(select, { childList: true, subtree: true, characterData: true });
      }

      ddInstances.push(inst);
      ddRebuildItems(inst);
      ddSync(inst);
    });
    ddBindDoc();
  }

  function syncPrefDropdowns() {
    ddInstances.forEach(function (inst) {
      ddRebuildItems(inst);
      ddSync(inst);
    });
  }

  window.addEventListener(PREFS_CHANGED_EVENT, syncPrefDropdowns);

  /* ---------------------------------------------------------------------------
   * 2) Auth button — icon only (guest <-> user)
   * ------------------------------------------------------------------------- */

  var AUTH_SVG =
    '<svg class="rail-icon rail-icon--guest" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"></path>' +
    '<path d="M9.5 8.5 12.5 12l-3 3.5M12.5 12H3"></path>' +
    '</svg>' +
    '<svg class="rail-icon rail-icon--user" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13a1.5 1.5 0 0 0 1.5 1.5H10"></path>' +
    '<path d="M14.5 8.5 17.5 12l-3 3.5M17.5 12H8"></path>' +
    '</svg>';

  var cabinetReadySeen = false;

  /* Same source of truth as the legacy controller: the cabinet screen being
   * visible means the visitor is signed in. */
  function isSignedIn() {
    var screen = document.getElementById('cabinetScreen');
    if (screen) return !screen.classList.contains('hidden');
    return cabinetReadySeen;
  }

  function authLabel(signedIn) {
    var key = signedIn ? 'auth.logout.button' : 'auth.login.submit';
    var fallback = signedIn ? 'Logout' : 'Sign In';
    var value = window.i18n && typeof window.i18n.t === 'function' ? window.i18n.t(key) : '';
    /* i18n.t() returns the key itself while the dictionary is not loaded */
    if (!value || value === key) return fallback;
    return value;
  }

  function renderAuthButton() {
    var btn = document.getElementById('topbarAuthButton');
    if (!btn) return;
    var signedIn = isSignedIn();
    var label = authLabel(signedIn);
    var state = signedIn ? 'user' : 'guest';
    var hasIcon = !!btn.querySelector('.rail-icon');

    if (!hasIcon || btn.dataset.cabinetAuthState !== state || btn.dataset.cabinetAuthLabel !== label) {
      btn.dataset.cabinetAuthState = state;
      btn.dataset.cabinetAuthLabel = label;
      btn.innerHTML = AUTH_SVG + '<span class="auth-btn__label"></span>';
      var span = btn.querySelector('.auth-btn__label');
      if (span) span.textContent = label;
    }

    btn.classList.toggle('is-user', signedIn);
    btn.setAttribute('title', label);
    btn.setAttribute('aria-label', label);
  }

  function initAuthIcon() {
    var btn = document.getElementById('topbarAuthButton');
    if (!btn) return;

    renderAuthButton();

    /* The legacy controller writes button.textContent (Sign In / Logout) —
     * that wipes the icon markup, so restore it whenever the content changes. */
    if (typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        renderAuthButton();
      }).observe(btn, { childList: true, characterData: true, subtree: true });
    }

    /* Signed-in state: the cabinet screen visibility flips on login / logout. */
    var screen = document.getElementById('cabinetScreen');
    if (screen && typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        renderAuthButton();
      }).observe(screen, { attributes: true, attributeFilter: ['class'] });
    }

    window.addEventListener('cabinetReady', function () {
      cabinetReadySeen = true;
      renderAuthButton();
    });

    window.addEventListener('i18nReady', renderAuthButton);
    window.addEventListener('languageChanged', renderAuthButton);

    if (typeof MutationObserver === 'function') {
      new MutationObserver(renderAuthButton).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang']
      });
    }
  }

  function init() {
    if (document.body.dataset.cabinetHeaderControlsReady === '1') return;
    document.body.dataset.cabinetHeaderControlsReady = '1';
    initPrefDropdowns();
    initAuthIcon();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
