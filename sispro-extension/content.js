/**
 * Content Script - Asistente SISPRO - Registro de Cuidadores
 * Se ejecuta en https://web.sispro.gov.co/RLCPD/* (all_frames: true).
 *
 * Optimizado para Vue 3 + Element Plus (modales .el-overlay/.el-dialog,
 * acordeones perezosos .el-collapse-item, desplegables .el-select con popper
 * en #el-popper-container-*, radios/checkboxes .el-radio/.el-checkbox, .el-input).
 *
 * IMPORTANTE:
 *   - NUNCA hace clic en botones Guardar / Enviar / Finalizar / Radicar / Siguiente / Cerrar.
 *   - En el modo Diagnostico, NUNCA exporta valores escritos por el usuario ("[OMITIDO]").
 */
(function (global) {
  'use strict';

  var CONTENT_VERSION = '1.3.0';
  if (global.__SISPRO_CONTENT_VERSION === CONTENT_VERSION) return;
  global.__SISPRO_CONTENT_VERSION = CONTENT_VERSION;
  global.__SISPRO_CONTENT_LOADED = true;

  var showOkHighlights = false;
  var SCHEMA = global.SISPRO_SCHEMA;
  var EXACT = global.SISPRO_EXACT_MAPPINGS || {};

  var STOPWORDS = {
    de: 1, del: 1, la: 1, las: 1, el: 1, los: 1, en: 1, con: 1, por: 1, para: 1,
    que: 1, cual: 1, cuales: 1, como: 1, usted: 1, su: 1, sus: 1, se: 1, es: 1,
    ha: 1, al: 1, un: 1, una: 1, o: 1, y: 1, a: 1
  };

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function norm(s) {
    return SCHEMA ? SCHEMA.normText(s) : String(s || '').toLowerCase().trim();
  }

  function tokenize(s) {
    return norm(s).split(/\s+/).filter(function (w) {
      return w.length >= 2 && !STOPWORDS[w];
    });
  }

  function tokensSimilar(a, b) {
    if (a === b) return true;
    if (a.length >= 5 && b.length >= 5) {
      // Tolerancia a pequeños errores de digitacion (ej. asisitido vs asistido)
      if (a.slice(0, 4) === b.slice(0, 4) && Math.abs(a.length - b.length) <= 2) {
        var diffs = 0;
        var minLen = Math.min(a.length, b.length);
        for (var i = 0; i < minLen; i++) {
          if (a[i] !== b[i]) diffs++;
        }
        if (diffs + Math.abs(a.length - b.length) <= 2) return true;
      }
    }
    return false;
  }

  function textSimilarity(query, target) {
    var qa = tokenize(query);
    var ta = tokenize(target);
    if (!qa.length || !ta.length) return 0;
    var matches = 0;
    var used = {};
    qa.forEach(function (qw) {
      for (var i = 0; i < ta.length; i++) {
        if (used[i]) continue;
        if (tokensSimilar(qw, ta[i])) {
          used[i] = true;
          matches++;
          break;
        }
      }
    });
    // Combinacion de Dice y cobertura del texto mas corto
    var dice = (2 * matches) / (qa.length + ta.length);
    var recall = matches / Math.min(qa.length, ta.length);
    return dice * 0.65 + recall * 0.35;
  }

  function isExplicitlyHidden(el) {
    var cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.style && (cur.style.display === 'none' || cur.style.visibility === 'hidden')) {
        return true;
      }
      try {
        var cs = global.getComputedStyle(cur);
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return true;
      } catch (_) {}
      if (cur === document.body || cur === document.documentElement) break;
      cur = cur.parentElement;
    }
    return false;
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    // Para inputs nativos ocultos de Element Plus, evaluar el wrapper visible (.el-radio / .el-checkbox)
    if (el.classList && (el.classList.contains('el-radio__original') || el.classList.contains('el-checkbox__original'))) {
      var epWrap = el.closest && el.closest('.el-radio, .el-checkbox');
      if (epWrap) return isVisible(epWrap);
    }
    if (el.disabled || el.type === 'hidden') return false;
    if (el.classList && el.classList.contains('is-disabled')) return false;
    if (isExplicitlyHidden(el)) return false;

    if (el.offsetParent === null && (!el.getBoundingClientRect || (el.getBoundingClientRect().width === 0 && el.getBoundingClientRect().height === 0))) {
      // En entornos de prueba (jsdom) todos los nodos tienen bbox 0: si no hay display:none explicito, permitir
      if (typeof global.navigator !== 'undefined' && /jsdom/i.test(global.navigator.userAgent || '')) {
        return true;
      }
      if (el.tagName === 'SELECT' && el.classList && el.classList.contains('select2-hidden-accessible')) {
        return true;
      }
      return false;
    }
    return true;
  }

  function getZIndex(el) {
    if (!el) return 0;
    var z = '';
    if (el.style && el.style.zIndex) z = el.style.zIndex;
    if (!z) {
      try { z = global.getComputedStyle(el).zIndex; } catch (_) {}
    }
    var n = parseInt(z, 10);
    return isNaN(n) ? 0 : n;
  }

  /**
   * Si hay un modal abierto de Element Plus (.el-overlay / [role="dialog"][aria-modal="true"]),
   * limita el escaneo al dialogo con mayor z-index para NO tocar el buscador de fondo.
   */
  function getActiveScope() {
    var overlays = Array.prototype.slice.call(document.querySelectorAll('.el-overlay'));
    var bestDialog = null;
    var bestZ = -1;

    overlays.forEach(function (ov) {
      if (isExplicitlyHidden(ov)) return;
      var dlg = ov.querySelector('[role="dialog"][aria-modal="true"], .el-dialog');
      if (!dlg || isExplicitlyHidden(dlg)) return;
      // Ignorar overlays vacios (dialogos no montados aun por Vue)
      if (!dlg.children || dlg.children.length === 0) return;
      var innerDlg = ov.querySelector('.el-dialog') || dlg;
      if (!innerDlg.children || innerDlg.children.length === 0) return;
      var z = getZIndex(ov);
      if (z >= bestZ) {
        bestZ = z;
        bestDialog = innerDlg;
      }
    });

    if (bestDialog) return bestDialog;

    var dialogs = Array.prototype.slice.call(document.querySelectorAll('[role="dialog"][aria-modal="true"]'));
    dialogs.forEach(function (d) {
      if (isExplicitlyHidden(d)) return;
      if (!d.children || d.children.length === 0) return;
      var z = getZIndex(d);
      if (z >= bestZ) {
        bestZ = z;
        bestDialog = d;
      }
    });

    return bestDialog || document;
  }

  function getScopeLabel(scope) {
    if (!scope || scope === document) return 'Página principal';
    var titleEl = scope.querySelector && scope.querySelector('.el-dialog__title');
    if (titleEl && cleanPrompt(titleEl.textContent)) return 'Modal: ' + cleanPrompt(titleEl.textContent);
    var aria = scope.getAttribute && scope.getAttribute('aria-label');
    if (aria) return 'Modal: ' + cleanPrompt(aria);
    return 'Modal activo';
  }

  function clearHighlights() {
    document.querySelectorAll('[data-sispro-hl]').forEach(function (el) {
      el.style.outline = el.getAttribute('data-sispro-prev-outline') || '';
      el.style.outlineOffset = el.getAttribute('data-sispro-prev-offset') || '';
      el.removeAttribute('data-sispro-hl');
      el.removeAttribute('data-sispro-prev-outline');
      el.removeAttribute('data-sispro-prev-offset');
    });
    document.querySelectorAll('[data-sispro-badge]').forEach(function (b) { b.remove(); });
  }

  function getVisualTarget(el) {
    if (!el) return null;
    if (el.classList && el.classList.contains('el-select')) {
      return el.querySelector('.el-select__wrapper') || el;
    }
    var epSel = el.closest && el.closest('.el-select');
    if (epSel) return epSel.querySelector('.el-select__wrapper') || epSel;
    var epInp = el.closest && el.closest('.el-input');
    if (epInp) return epInp.querySelector('.el-input__wrapper') || epInp;
    return el;
  }

  function highlightElement(el, kind, message) {
    if (kind !== 'warn' && !showOkHighlights) return;
    var target = getVisualTarget(el);
    if (!target || !target.style) return;
    if (!target.hasAttribute('data-sispro-hl')) {
      target.setAttribute('data-sispro-prev-outline', target.style.outline || '');
      target.setAttribute('data-sispro-prev-offset', target.style.outlineOffset || '');
      target.setAttribute('data-sispro-hl', kind);
    }
    var color = kind === 'warn' ? '#f59e0b' : '#1fa044';
    target.style.outline = '2px solid ' + color;
    target.style.outlineOffset = '1px';

    // Ubicar el badge ✓ / ⚠ en el label de .el-form-item para no tapar el texto del campo
    var formItem = el.closest && el.closest('.el-form-item');
    var labelHost = formItem ? formItem.querySelector('.el-form-item__label') : null;
    if (labelHost) {
      if (!labelHost.querySelector('[data-sispro-badge="1"]')) {
        var bLabel = document.createElement('span');
        bLabel.setAttribute('data-sispro-badge', '1');
        bLabel.textContent = kind === 'warn' ? ('⚠ ' + (message || 'Revisar')) : '✓';
        bLabel.style.cssText = 'display:inline-block;margin-left:8px;padding:1px 6px;border-radius:10px;font-size:11px;font-weight:700;color:#fff;background:' + color + ';vertical-align:middle;line-height:1.4;z-index:2;';
        labelHost.appendChild(bLabel);
      }
      return;
    }

    var parent = target.parentElement;
    if (parent && !parent.querySelector('[data-sispro-badge="1"]')) {
      var badge = document.createElement('span');
      badge.setAttribute('data-sispro-badge', '1');
      badge.textContent = kind === 'warn' ? ('⚠ ' + (message || 'Revisar')) : '✓';
      badge.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:10px;font-size:11px;font-weight:700;color:#fff;background:' + color + ';vertical-align:middle;z-index:9999;';
      if (target.nextSibling) parent.insertBefore(badge, target.nextSibling);
      else parent.appendChild(badge);
    }
  }

  function textWithoutBadges(node) {
    if (!node) return '';
    if (!node.children || !node.children.length) return node.textContent || '';
    var out = '';
    var kids = node.childNodes || node.children;
    for (var i = 0; i < kids.length; i++) {
      var ch = kids[i];
      if (ch.nodeType === 1 && ch.hasAttribute && ch.hasAttribute('data-sispro-badge')) continue;
      out += ch.nodeType === 3 ? (ch.textContent || '') : textWithoutBadges(ch);
    }
    return out;
  }

  function findOptionLabelText(input) {
    if (!input) return '';
    // Element Plus radio / checkbox wrappers
    var epRadio = input.closest && input.closest('.el-radio');
    if (epRadio) {
      var rLbl = epRadio.querySelector('.el-radio__label');
      if (rLbl && cleanPrompt(rLbl.textContent)) return cleanPrompt(rLbl.textContent);
    }
    var epChk = input.closest && input.closest('.el-checkbox');
    if (epChk) {
      var cLbl = epChk.querySelector('.el-checkbox__label');
      if (cLbl && cleanPrompt(cLbl.textContent)) return cleanPrompt(cLbl.textContent);
    }
    if (input.id) {
      var forLbl = document.querySelector('label[for="' + cssEscape(input.id) + '"]');
      if (forLbl) return cleanPrompt(textWithoutBadges(forLbl));
    }
    var wrapLbl = input.closest && input.closest('label');
    if (wrapLbl) {
      return cleanPrompt(textWithoutBadges(wrapLbl));
    }
    if (input.getAttribute && input.getAttribute('aria-label')) {
      return cleanPrompt(input.getAttribute('aria-label'));
    }
    var next = input.nextSibling;
    while (next) {
      if (next.nodeType === 3 && next.textContent.trim()) return cleanPrompt(next.textContent);
      if (next.nodeType === 1 && /label|span|div|strong|b/i.test(next.tagName)) {
        var t = cleanPrompt(next.textContent);
        if (t) return t;
      }
      next = next.nextSibling;
    }
    return cleanPrompt(input.value || '');
  }

  function cssEscape(val) {
    if (global.CSS && typeof global.CSS.escape === 'function') return global.CSS.escape(val);
    return String(val).replace(/([ #;?%&,.+*~\':"!^$[\]()=>|\/@])/g, '\\$1');
  }

  function cleanPrompt(s) {
    return String(s || '')
      .replace(/\s+/g, ' ')
      .replace(/\s*\*\s*$/, '')
      .replace(/\s*:\s*$/, '')
      .trim();
  }

  function extractElFormItemLabel(labelEl) {
    if (!labelEl) return '';
    // En SISPRO, .el-form-item__label suele tener <span>6. ¿Cuál es su sexo?</span> y un <div> gris de ayuda
    var kids = labelEl.children || [];
    for (var i = 0; i < kids.length; i++) {
      var ch = kids[i];
      if (ch.hasAttribute && ch.hasAttribute('data-sispro-badge')) continue;
      if (ch.tagName === 'SPAN') {
        var st = cleanPrompt(textWithoutBadges(ch));
        if (st) return st;
      }
    }
    return cleanPrompt(textWithoutBadges(labelEl));
  }

  function getContainerPrompt(container, controlEl) {
    if (!container) return '';

    // 1. Priorizar label oficial de Element Plus (.el-form-item__label)
    var epLbl = container.querySelector('.el-form-item__label');
    if (epLbl) {
      var epTxt = extractElFormItemLabel(epLbl);
      if (epTxt.length >= 4 && epTxt.length <= 360) return epTxt;
    }

    var legend = container.querySelector('legend');
    if (legend && cleanPrompt(legend.textContent)) return cleanPrompt(textWithoutBadges(legend));

    var promptSelectors = [
      '.question-text', '.pregunta', '.control-label', '.form-label',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'th', 'p'
    ];
    for (var s = 0; s < promptSelectors.length; s++) {
      var nodes = container.querySelectorAll(promptSelectors[s]);
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        // No tomar el label de una opcion individual (radio/checkbox/Element Plus) como pregunta
        if (n.classList && (n.classList.contains('el-radio') || n.classList.contains('el-checkbox'))) continue;
        if (n.tagName === 'LABEL' && n.querySelector && n.querySelector('input[type="radio"],input[type="checkbox"]')) continue;
        if (controlEl && n.contains && n.contains(controlEl) && n.tagName === 'LABEL') continue;
        if (n.tagName === 'LABEL' && n.getAttribute('for')) {
          var target = document.getElementById(n.getAttribute('for'));
          if (target && (target.type === 'radio' || target.type === 'checkbox')) continue;
        }
        var txt = cleanPrompt(textWithoutBadges(n));
        if (txt.length >= 4 && txt.length <= 360) return txt;
      }
    }
    return '';
  }

  function findOwningContainer(el) {
    var selectors = [
      '.el-form-item',
      'fieldset',
      '[role="radiogroup"]',
      '.el-radio-group',
      '.el-checkbox-group',
      '.form-group',
      '.form-field',
      '.question',
      '.pregunta',
      '.field',
      '.mb-3',
      '.mb-2',
      '.col-12',
      'tr'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var c = el.closest && el.closest(selectors[i]);
      if (c && c !== document.body && c !== document.documentElement) return c;
    }
    return el.parentElement || document.body;
  }

  function getControlPrompt(el) {
    if (!el) return '';
    // 1. label[for]
    if (el.id) {
      var lbl = document.querySelector('label[for="' + cssEscape(el.id) + '"]');
      if (lbl) {
        var lt = lbl.classList && lbl.classList.contains('el-form-item__label')
          ? extractElFormItemLabel(lbl)
          : cleanPrompt(textWithoutBadges(lbl));
        if (lt) return lt;
      }
    }
    // 2. aria-labelledby
    var labelledBy = el.getAttribute && el.getAttribute('aria-labelledby');
    if (labelledBy) {
      var parts = labelledBy.split(/\s+/).map(function (id) {
        var node = document.getElementById(id);
        return node ? cleanPrompt(textWithoutBadges(node)) : '';
      }).filter(Boolean);
      if (parts.length) return parts.join(' ');
    }
    // 3. aria-label
    var ariaLabel = el.getAttribute && el.getAttribute('aria-label');
    if (ariaLabel && cleanPrompt(ariaLabel)) return cleanPrompt(ariaLabel);
    // 4. label envolvente
    var wrap = el.closest && el.closest('label');
    if (wrap && !(wrap.classList && (wrap.classList.contains('el-radio') || wrap.classList.contains('el-checkbox')))) {
      var wt = cleanPrompt(textWithoutBadges(wrap));
      if (wt) return wt;
    }
    // 5. Encabezado/label dentro del contenedor
    var container = findOwningContainer(el);
    var cPrompt = getContainerPrompt(container, el);
    if (cPrompt) return cPrompt;
    // 6. Placeholder / name / id como ultimo recurso
    return cleanPrompt((el.getAttribute && el.getAttribute('placeholder')) || el.name || el.id || '');
  }

  function matchIdentityField(promptText, el) {
    var hay = norm([
      promptText,
      el && el.id ? el.id : '',
      el && el.name ? el.name : ''
    ].join(' '));
    if (!hay) return null;

    var isPcd = /discapacidad|recibe el cuidado|persona que cuida|persona sujeta|persona a quien/.test(hay);
    var isCuid = /cuidador|asistente personal|solicitante|su tipo de documento|numero de su documento/.test(hay);
    var isDocType = /tipo.*documento|tipo.*identificacion|tipodoc|tipoid/.test(hay);
    var isDocNum = /numero.*documento|numero.*identificacion|numdoc|numerodoc|cedula/.test(hay) && !isDocType;
    var isName = /nombre completo|nombres y apellidos|nombre.*persona|primer nombre/.test(hay);
    var isCareStartDate = /fecha/.test(hay) && /cuidado|asistencia|desde que|inicio/.test(hay);

    if (isCareStartDate) return { key: 'c6', confidence: 0.9, reason: 'keyword:fecha_inicio_cuidado' };
    if (isPcd && !isCuid) {
      if (isDocType) return { key: 'c1', confidence: 0.92, reason: 'keyword:pcd_tipo_doc' };
      if (isDocNum) return { key: 'c2', confidence: 0.92, reason: 'keyword:pcd_num_doc' };
      if (isName) return { key: 'c0', confidence: 0.85, reason: 'keyword:pcd_nombre' };
    }
    if (isCuid && !isPcd) {
      if (isDocType) return { key: 'c4', confidence: 0.92, reason: 'keyword:cuid_tipo_doc' };
      if (isDocNum) return { key: 'c5', confidence: 0.92, reason: 'keyword:cuid_num_doc' };
      if (isName) return { key: 'c3', confidence: 0.85, reason: 'keyword:cuid_nombre' };
    }
    return null;
  }

  function matchSchemaItem(promptText, el, controlKind) {
    if (!SCHEMA) return null;
    var pClean = cleanPrompt(promptText);
    var pNorm = norm(pClean);

    // 1. Coincidencia por numero inicial de pregunta + validacion de texto
    var numMatch = pClean.match(/^\s*(\d{1,2})\s*[.\-)\]]\s*(.+)/);
    if (numMatch) {
      var qNum = Number(numMatch[1]);
      var qItem = SCHEMA.byNum[qNum];
      if (qItem) {
        var sim = textSimilarity(numMatch[2], qItem.t);
        if (sim >= 0.25 || pNorm.length < 18) {
          return { key: qItem.k, confidence: Math.max(0.82, sim), reason: 'numero_pregunta:' + qNum };
        }
      }
    }

    // 2. Reglas fuertes para campos de identificacion inicial (c0..c6)
    var idHit = matchIdentityField(pClean, el);
    if (idHit) return idHit;

    // 3. Similitud por tokens contra las 67 preguntas (y c0..c6)
    var best = null;
    var bestScore = 0;
    SCHEMA.all.forEach(function (item) {
      var score = textSimilarity(pClean, item.t);
      if (controlKind === 'checkbox' && item.tipo === 'checkbox') score += 0.05;
      if (controlKind === 'radio' && item.tipo === 'radio') score += 0.05;
      if ((controlKind === 'select' || controlKind === 'el-select') && item.tipo === 'select_unico') score += 0.04;
      if (controlKind === 'date' && item.tipo === 'fecha') score += 0.06;
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    });

    if (best && bestScore >= 0.45) {
      return { key: best.k, confidence: Math.min(0.98, Number(bestScore.toFixed(2))), reason: 'similitud_texto' };
    }
    return null;
  }

  function isForbiddenButton(el) {
    if (!el) return false;
    var txt = norm((el.textContent || el.value || (el.getAttribute && el.getAttribute('aria-label')) || ''));
    return /\b(guardar|enviar|finalizar|radicar|confirmar envio|submit|grabar|siguiente|anterior|cerrar)\b/.test(txt);
  }

  function discoverGroups(scanRoot) {
    var root = scanRoot || getActiveScope();
    var groups = [];
    var claimedEls = new Set();

    // 0. Mapeos exactos opcionales (mappings.js)
    Object.keys(EXACT).forEach(function (key) {
      var cfg = EXACT[key];
      if (!cfg) return;
      if (cfg.container) {
        var cont = root.querySelector(cfg.container);
        if (cont) {
          var inputs = Array.prototype.slice.call(cont.querySelectorAll('input[type="' + (cfg.type || 'radio') + '"]'));
          if (inputs.length) {
            groups.push({ key: key, kind: cfg.type || 'radio', elements: inputs, container: cont, prompt: getContainerPrompt(cont), confidence: 1, reason: 'exact_mapping' });
            inputs.forEach(function (x) { claimedEls.add(x); });
          }
        }
      } else if (cfg.selector) {
        var el = root.querySelector(cfg.selector);
        if (el) {
          var kind = cfg.type || (el.classList && el.classList.contains('el-select') ? 'el-select' : el.tagName === 'SELECT' ? 'select' : el.type === 'date' ? 'date' : el.type === 'number' ? 'number' : 'text');
          groups.push({ key: key, kind: kind, elements: [el], container: findOwningContainer(el), prompt: getControlPrompt(el), confidence: 1, reason: 'exact_mapping' });
          claimedEls.add(el);
        }
      }
    });

    // 1. Radios agrupados por name o contenedor
    var radioBuckets = {};
    root.querySelectorAll('input[type="radio"]').forEach(function (r) {
      if (claimedEls.has(r) || !isVisible(r)) return;
      var cont = findOwningContainer(r);
      var bucketKey = r.name ? ('name:' + r.name) : ('cont:' + (cont.id || groups.length));
      if (!radioBuckets[bucketKey]) {
        radioBuckets[bucketKey] = { elements: [], container: cont };
      }
      radioBuckets[bucketKey].elements.push(r);
      claimedEls.add(r);
    });
    Object.keys(radioBuckets).forEach(function (bk) {
      var b = radioBuckets[bk];
      var prompt = getContainerPrompt(b.container, b.elements[0]);
      var match = matchSchemaItem(prompt, b.elements[0], 'radio');
      groups.push({
        key: match ? match.key : null,
        kind: 'radio',
        elements: b.elements,
        container: b.container,
        prompt: prompt,
        confidence: match ? match.confidence : 0,
        reason: match ? match.reason : 'sin_coincidencia'
      });
    });

    // 2. Checkboxes agrupados por contenedor
    var chkBuckets = [];
    root.querySelectorAll('input[type="checkbox"]').forEach(function (c) {
      if (claimedEls.has(c) || !isVisible(c)) return;
      var cont = findOwningContainer(c);
      var bucket = chkBuckets.find(function (b) { return b.container === cont; });
      if (!bucket) {
        bucket = { elements: [], container: cont };
        chkBuckets.push(bucket);
      }
      bucket.elements.push(c);
      claimedEls.add(c);
    });
    chkBuckets.forEach(function (b) {
      var prompt = getContainerPrompt(b.container, b.elements[0]);
      var match = matchSchemaItem(prompt, b.elements[0], 'checkbox');
      groups.push({
        key: match ? match.key : null,
        kind: 'checkbox',
        elements: b.elements,
        container: b.container,
        prompt: prompt,
        confidence: match ? match.confidence : 0,
        reason: match ? match.reason : 'sin_coincidencia'
      });
    });

    // 3. Desplegables Element Plus (.el-select) — antes de combobox/input genericos
    root.querySelectorAll('.el-select').forEach(function (elSelect) {
      if (claimedEls.has(elSelect) || !isVisible(elSelect)) return;
      var wrapper = elSelect.querySelector('.el-select__wrapper') || elSelect;
      var input = elSelect.querySelector('input[role="combobox"], input.el-select__input');
      if (wrapper.classList && wrapper.classList.contains('is-disabled')) return;
      if (input && input.disabled) return;
      claimedEls.add(elSelect);
      claimedEls.add(wrapper);
      if (input) claimedEls.add(input);
      var cont = findOwningContainer(elSelect);
      var prompt = getContainerPrompt(cont, elSelect) || (input ? getControlPrompt(input) : '');
      var match = matchSchemaItem(prompt, input || elSelect, 'el-select');
      groups.push({
        key: match ? match.key : null,
        kind: 'el-select',
        elements: [elSelect],
        wrapper: wrapper,
        input: input,
        container: cont,
        prompt: prompt,
        confidence: match ? match.confidence : 0,
        reason: match ? match.reason : 'sin_coincidencia'
      });
    });

    // 4. Selects nativos
    root.querySelectorAll('select').forEach(function (sel) {
      if (claimedEls.has(sel) || !isVisible(sel)) return;
      claimedEls.add(sel);
      var prompt = getControlPrompt(sel);
      var match = matchSchemaItem(prompt, sel, 'select');
      groups.push({
        key: match ? match.key : null,
        kind: 'select',
        elements: [sel],
        container: findOwningContainer(sel),
        prompt: prompt,
        confidence: match ? match.confidence : 0,
        reason: match ? match.reason : 'sin_coincidencia'
      });
    });

    // 5. Comboboxes personalizados (Angular/PrimeNG/ARIA) si no son Element Plus .el-select
    root.querySelectorAll('[role="combobox"], mat-select, p-dropdown, ng-select').forEach(function (cb) {
      if (claimedEls.has(cb) || !isVisible(cb)) return;
      if (cb.querySelector && cb.querySelector('select')) return;
      if (cb.classList && (cb.classList.contains('select2-selection') || cb.classList.contains('el-select__input'))) return;
      if (cb.closest && cb.closest('.el-select')) return;
      claimedEls.add(cb);
      var prompt = getControlPrompt(cb);
      var match = matchSchemaItem(prompt, cb, 'select');
      groups.push({
        key: match ? match.key : null,
        kind: 'combobox',
        elements: [cb],
        container: findOwningContainer(cb),
        prompt: prompt,
        confidence: match ? match.confidence : 0,
        reason: match ? match.reason : 'sin_coincidencia'
      });
    });

    // 6. Inputs de texto/numero/email/tel/date y textareas
    root.querySelectorAll('input, textarea').forEach(function (inp) {
      if (claimedEls.has(inp) || !isVisible(inp)) return;
      if (inp.classList && inp.classList.contains('el-select__input')) return;
      if (inp.closest && inp.closest('.el-select')) return;
      var t = String(inp.type || 'text').toLowerCase();
      if (/^(hidden|radio|checkbox|button|submit|reset|file|image|password)$/.test(t)) return;
      claimedEls.add(inp);
      var kind = t === 'date' ? 'date' : t === 'number' ? 'number' : t === 'email' ? 'email' : t === 'tel' ? 'tel' : 'text';
      var prompt = getControlPrompt(inp);
      var match = matchSchemaItem(prompt, inp, kind);
      groups.push({
        key: match ? match.key : null,
        kind: kind,
        elements: [inp],
        container: findOwningContainer(inp),
        prompt: prompt,
        confidence: match ? match.confidence : 0,
        reason: match ? match.reason : 'sin_coincidencia'
      });
    });

    return groups;
  }

  function isPlaceholderOptionText(t) {
    var on = norm(t);
    if (!on) return true;
    return /^(seleccione|seleccionar|select|elegir|elija|elige|escoger|sin seleccionar|todos|ninguna opcion)/.test(on);
  }

  function findBestOption(options, targetValue) {
    var targetNorm = norm(targetValue);
    if (!targetNorm) return null;

    var cleaned = options.filter(function (o) {
      var on = norm(o.text);
      if (!on) return false;
      if ((o.value === '' || o.value === undefined) && isPlaceholderOptionText(o.text)) return false;
      return true;
    });

    // 1. Exacto normalizado
    for (var i = 0; i < cleaned.length; i++) {
      if (norm(cleaned[i].text) === targetNorm || norm(cleaned[i].value) === targetNorm) {
        return cleaned[i];
      }
    }
    // 2. Alias semantico
    for (var j = 0; j < cleaned.length; j++) {
      if (SCHEMA.valuesMatchAlias(cleaned[j].text, targetValue) || SCHEMA.valuesMatchAlias(cleaned[j].value, targetValue)) {
        return cleaned[j];
      }
    }

    var targetNeg = /^no\b/.test(targetNorm);
    var isShortBool = targetNorm === 'si' || targetNorm === 'no';

    // 3. Prefijo exacto (sin permitir que "si"/"no" haga match parcial ni mezclar polaridad "no ...")
    if (!isShortBool) {
      for (var k = 0; k < cleaned.length; k++) {
        var on = norm(cleaned[k].text);
        if (on === 'si' || on === 'no') continue;
        if (/^no\b/.test(on) !== targetNeg) continue;
        if (on.indexOf(targetNorm) === 0 || (on.length >= 4 && targetNorm.indexOf(on) === 0)) {
          return cleaned[k];
        }
      }
    }

    // 4. Similitud por tokens >= 0.75 (respetando polaridad "no ..." vs afirmativo)
    var best = null;
    var bestScore = 0;
    for (var m = 0; m < cleaned.length; m++) {
      var candNorm = norm(cleaned[m].text);
      if (/^no\b/.test(candNorm) !== targetNeg) continue;
      if (isShortBool && candNorm !== targetNorm) continue;
      var sc = textSimilarity(targetValue, cleaned[m].text);
      if (sc > bestScore) {
        bestScore = sc;
        best = cleaned[m];
      }
    }
    return bestScore >= 0.75 ? best : null;
  }

  function setNativeValue(el, value) {
    var proto = el.tagName === 'TEXTAREA'
      ? global.HTMLTextAreaElement && global.HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? global.HTMLSelectElement && global.HTMLSelectElement.prototype
        : global.HTMLInputElement && global.HTMLInputElement.prototype;
    var desc = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
    if (desc && typeof desc.set === 'function') {
      desc.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  function formatDateForInput(rawVal, el) {
    var s = String(rawVal || '').trim();
    var d, m, y;
    var matchEs = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    var matchIso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (matchEs) {
      d = matchEs[1].padStart(2, '0');
      m = matchEs[2].padStart(2, '0');
      y = matchEs[3];
    } else if (matchIso) {
      y = matchIso[1];
      m = matchIso[2].padStart(2, '0');
      d = matchIso[3].padStart(2, '0');
    } else {
      return s;
    }
    if (el.type === 'date') return y + '-' + m + '-' + d;
    var ph = norm((el.getAttribute && el.getAttribute('placeholder')) || '');
    if (/yyyy.*mm.*dd|aaaa.*mm.*dd/.test(ph)) return y + '-' + m + '-' + d;
    return d + '/' + m + '/' + y;
  }

  function getElSelectCurrentText(elSelect, input) {
    var ph = elSelect.querySelector('.el-select__selected-item.el-select__placeholder');
    if (ph && !(ph.classList && ph.classList.contains('is-transparent'))) {
      var txt = cleanPrompt(ph.textContent || '');
      if (txt && !isPlaceholderOptionText(txt)) return txt;
    }
    var lid = input && input.getAttribute && input.getAttribute('aria-controls');
    if (lid) {
      var lb = document.getElementById(lid);
      if (lb) {
        var selLi = lb.querySelector('li[aria-selected="true"], li.is-selected');
        if (selLi) {
          var st = cleanPrompt(selLi.textContent || '');
          if (st && !isPlaceholderOptionText(st)) return st;
        }
      }
    }
    return '';
  }

  function findElSelectListbox(input) {
    var lid = input && input.getAttribute && input.getAttribute('aria-controls');
    if (lid) {
      var lb = document.getElementById(lid);
      if (lb) return lb;
    }
    // Respaldo: popper abierto con mayor z-index que no pertenezca a un control fuera del ambito activo
    var scope = getActiveScope();
    var poppers = Array.prototype.slice.call(document.querySelectorAll('.el-select__popper')).filter(function (p) {
      if (p.getAttribute('aria-hidden') === 'true' || isExplicitlyHidden(p)) return false;
      var ul = p.querySelector('.el-select-dropdown__list, [role="listbox"]');
      if (ul && ul.id && scope !== document) {
        var owner = document.querySelector('[aria-controls="' + cssEscape(ul.id) + '"]');
        if (owner && !scope.contains(owner)) return false;
      }
      return true;
    });
    if (!poppers.length) return null;
    poppers.sort(function (a, b) { return getZIndex(b) - getZIndex(a); });
    return poppers[0].querySelector('.el-select-dropdown__list, [role="listbox"]');
  }

  function isPopperOpen(listbox) {
    if (!listbox) return false;
    var popper = listbox.closest && listbox.closest('.el-popper');
    if (!popper) return !isExplicitlyHidden(listbox);
    if (popper.style && popper.style.display === 'none') return false;
    if (popper.getAttribute && popper.getAttribute('aria-hidden') === 'true') return false;
    return true;
  }

  function collectElSelectOptions(listbox) {
    if (!listbox) return [];
    return Array.prototype.slice.call(
      listbox.querySelectorAll('li.el-select-dropdown__item, [role="option"]')
    ).filter(function (li) {
      if (li.classList && li.classList.contains('is-disabled')) return false;
      if (li.getAttribute && li.getAttribute('aria-disabled') === 'true') return false;
      var txt = cleanPrompt(li.textContent || '');
      return txt.length > 0;
    }).map(function (li) {
      return {
        el: li,
        value: li.getAttribute('data-value') || '',
        text: cleanPrompt(li.textContent || '')
      };
    });
  }

  async function applyElSelect(group, targetVal, log) {
    var elSelect = group.elements[0];
    var wrapper = group.wrapper || elSelect.querySelector('.el-select__wrapper') || elSelect;
    var input = group.input || elSelect.querySelector('input[role="combobox"], input.el-select__input');

    var curText = getElSelectCurrentText(elSelect, input);
    if (curText && (norm(curText) === norm(targetVal) || SCHEMA.valuesMatchAlias(curText, targetVal))) {
      highlightElement(elSelect, 'ok');
      return { status: 'alreadySet' };
    }

    // Abrir el desplegable de Element Plus
    if (wrapper.scrollIntoView) {
      try { wrapper.scrollIntoView({ block: 'nearest' }); } catch (_) {}
    }
    if (typeof wrapper.click === 'function') wrapper.click();

    var listbox = null;
    var opts = [];
    var waited = 0;
    var clickedFallback = false;

    while (waited < 900) {
      listbox = findElSelectListbox(input);
      if (isPopperOpen(listbox)) {
        opts = collectElSelectOptions(listbox);
        if (opts.length > 0) break;
      }
      if (!clickedFallback && waited >= 180 && (!input || !input.getAttribute || input.getAttribute('aria-expanded') !== 'true')) {
        clickedFallback = true;
        if (input && typeof input.click === 'function') input.click();
        var caret = elSelect.querySelector('.el-select__caret, .el-select__suffix');
        if (caret && typeof caret.click === 'function') caret.click();
      }
      await sleep(50);
      waited += 50;
    }

    if (!listbox || !opts.length) {
      if (log) log.push('  ! el-select ' + (group.key || '?') + ': no abrio lista (waited=' + waited + 'ms)');
      highlightElement(elSelect, 'warn', 'No abrió lista');
      return { status: 'ambiguous', reason: 'No se pudo abrir la lista de opciones para "' + (group.key || 'campo') + '"' };
    }

    var match = findBestOption(opts, targetVal);
    if (!match) {
      // Cerrar popper limpiamente sin seleccionar nada
      try {
        (input || document).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } catch (_) {}
      if (isPopperOpen(listbox) && typeof wrapper.click === 'function') wrapper.click();
      if (log) log.push('  ! el-select ' + (group.key || '?') + ': sin coincidencia entre ' + opts.length + ' opciones');
      highlightElement(elSelect, 'warn', 'Opción no hallada');
      return { status: 'ambiguous', reason: 'No se encontró coincidencia en el desplegable (' + opts.length + ' opciones)' };
    }

    if (match.el.scrollIntoView) {
      try { match.el.scrollIntoView({ block: 'nearest' }); } catch (_) {}
    }
    match.el.click();

    // Esperar hasta 350ms a que el popper termine de cerrarse antes del siguiente control
    var closeWaited = 0;
    while (closeWaited < 350) {
      await sleep(50);
      closeWaited += 50;
      if (!isPopperOpen(listbox)) break;
    }

    if (isPopperOpen(listbox)) {
      try {
        (input || document).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } catch (_) {}
    }

    highlightElement(elSelect, 'ok');
    return { status: 'filled', applied: match.text };
  }

  async function applyGroupValue(group, item, targetVal, log) {
    var els = group.elements;
    if (!els.length) return { status: 'notFound' };

    if (group.kind === 'el-select') {
      return await applyElSelect(group, targetVal, log);
    }

    if (group.kind === 'select') {
      var sel = els[0];
      var opts = Array.prototype.slice.call(sel.options || []).map(function (o) {
        return { el: o, value: o.value, text: o.textContent || o.label || '' };
      });
      var match = findBestOption(opts, targetVal);
      if (!match) {
        highlightElement(sel, 'warn', 'Opción no hallada');
        return { status: 'ambiguous', reason: 'No se encontró opción para "' + targetVal + '"' };
      }
      if (sel.value === match.value && sel.selectedIndex >= 0) {
        highlightElement(sel, 'ok');
        return { status: 'alreadySet' };
      }
      setNativeValue(sel, match.value);
      highlightElement(sel, 'ok');
      return { status: 'filled', applied: match.text.trim() };
    }

    if (group.kind === 'combobox') {
      var cb = els[0];
      if (isForbiddenButton(cb)) return { status: 'skipped' };
      var curText = norm(cb.textContent || '');
      if (curText && (curText === norm(targetVal) || SCHEMA.valuesMatchAlias(curText, targetVal))) {
        highlightElement(cb, 'ok');
        return { status: 'alreadySet' };
      }
      cb.click();
      await sleep(220);
      var popupOpts = Array.prototype.slice.call(
        document.querySelectorAll('[role="option"], .select2-results__option, .mat-option, .p-dropdown-item, .ng-option')
      ).filter(isVisible).map(function (o) {
        return { el: o, value: o.getAttribute('data-value') || '', text: o.textContent || '' };
      });
      var cMatch = findBestOption(popupOpts, targetVal);
      if (!cMatch) {
        try { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); } catch (_) {}
        highlightElement(cb, 'warn', 'Elegir manual');
        return { status: 'ambiguous', reason: 'No se encontró "' + targetVal + '" en el desplegable' };
      }
      cMatch.el.click();
      await sleep(120);
      highlightElement(cb, 'ok');
      return { status: 'filled', applied: cMatch.text.trim() };
    }

    if (group.kind === 'radio') {
      var radioOpts = els.map(function (r) {
        return { el: r, value: r.value || '', text: findOptionLabelText(r) };
      });
      var rMatch = findBestOption(radioOpts, targetVal);
      if (!rMatch) {
        highlightElement(group.container, 'warn', 'Elegir manual');
        return { status: 'ambiguous', reason: 'No se encontró radio para "' + targetVal + '"' };
      }
      var rEl = rMatch.el;
      var epRadio = rEl.closest && rEl.closest('.el-radio');
      var isAlreadyChecked = !!(rEl.checked || (epRadio && epRadio.classList && epRadio.classList.contains('is-checked')));
      if (isAlreadyChecked) {
        highlightElement(group.container, 'ok');
        return { status: 'alreadySet' };
      }
      var changeFired = false;
      var onChangeProbe = function () { changeFired = true; };
      if (typeof rEl.addEventListener === 'function') rEl.addEventListener('change', onChangeProbe);
      if (typeof rEl.click === 'function') rEl.click();
      var nowChecked = !!(rEl.checked || (epRadio && epRadio.classList && epRadio.classList.contains('is-checked')));
      if (!nowChecked && epRadio && typeof epRadio.click === 'function') {
        epRadio.click();
        nowChecked = !!(rEl.checked || (epRadio.classList && epRadio.classList.contains('is-checked')));
      }
      if (typeof rEl.removeEventListener === 'function') rEl.removeEventListener('change', onChangeProbe);
      if (!nowChecked) {
        rEl.checked = true;
      }
      if (!changeFired && !epRadio) {
        rEl.dispatchEvent(new Event('input', { bubbles: true }));
        rEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      highlightElement(group.container, 'ok');
      return { status: 'filled', applied: rMatch.text };
    }

    if (group.kind === 'checkbox') {
      var targetList = SCHEMA.parseMultiAnswer(targetVal, item ? item.op : []);
      var chkOpts = els.map(function (c) {
        return { el: c, value: c.value || '', text: findOptionLabelText(c) };
      });
      var targetSet = new Set();
      var unmatched = [];
      targetList.forEach(function (tv) {
        var found = findBestOption(chkOpts, tv);
        if (found) targetSet.add(found.el);
        else unmatched.push(tv);
      });

      var changed = false;
      chkOpts.forEach(function (opt) {
        var cEl = opt.el;
        var epChk = cEl.closest && cEl.closest('.el-checkbox');
        var isChecked = !!(cEl.checked || (epChk && epChk.classList && epChk.classList.contains('is-checked')));
        var shouldCheck = targetSet.has(cEl);
        if (isChecked !== shouldCheck) {
          var chkChangeFired = false;
          var onChkChange = function () { chkChangeFired = true; };
          if (typeof cEl.addEventListener === 'function') cEl.addEventListener('change', onChkChange);
          if (typeof cEl.click === 'function') cEl.click();
          var afterClick = !!(cEl.checked || (epChk && epChk.classList && epChk.classList.contains('is-checked')));
          if (afterClick !== shouldCheck && epChk && typeof epChk.click === 'function') {
            epChk.click();
            afterClick = !!(cEl.checked || (epChk.classList && epChk.classList.contains('is-checked')));
          }
          if (typeof cEl.removeEventListener === 'function') cEl.removeEventListener('change', onChkChange);
          if (afterClick !== shouldCheck) {
            cEl.checked = shouldCheck;
          }
          if (!chkChangeFired && !epChk) {
            cEl.dispatchEvent(new Event('input', { bubbles: true }));
            cEl.dispatchEvent(new Event('change', { bubbles: true }));
          }
          changed = true;
        }
      });

      if (unmatched.length) {
        highlightElement(group.container, 'warn', 'Faltan opciones');
        return {
          status: 'ambiguous',
          reason: 'Marcadas ' + targetSet.size + ', no encontradas: ' + unmatched.join(' | ')
        };
      }
      highlightElement(group.container, 'ok');
      return { status: changed ? 'filled' : 'alreadySet', applied: targetList.length + ' opción(es)' };
    }

    // Texto / número / email / tel / fecha
    var inp = els[0];
    var finalVal = (item && item.tipo === 'fecha') || group.kind === 'date'
      ? formatDateForInput(targetVal, inp)
      : String(targetVal);

    if (String(inp.value || '').trim() === finalVal.trim()) {
      highlightElement(inp, 'ok');
      return { status: 'alreadySet' };
    }
    setNativeValue(inp, finalVal);
    highlightElement(inp, 'ok');
    return { status: 'filled', applied: finalVal };
  }

  async function waitForLoadingDone(maxMs) {
    var limit = maxMs || 3000;
    var waited = 0;
    while (waited < limit) {
      var loader = document.getElementById('divLoadingMessage');
      if (!loader || isExplicitlyHidden(loader)) return;
      await sleep(80);
      waited += 80;
    }
  }

  function hasFormControls(root) {
    if (!root || !root.querySelector) return false;
    return !!root.querySelector('input, select, textarea, .el-select, .el-radio, .el-checkbox');
  }

  function getCollapseItemTitle(cItem) {
    if (!cItem) return 'Sección';
    var tSpan = cItem.querySelector('.el-collapse-item__title > span');
    if (tSpan && cleanPrompt(tSpan.textContent)) return cleanPrompt(tSpan.textContent);
    var tEl = cItem.querySelector('.el-collapse-item__title');
    if (tEl && cleanPrompt(tEl.textContent)) return cleanPrompt(tEl.textContent);
    return 'Sección';
  }

  async function fillContainerMultiPass(scanRoot, byKey, statusByKey, detailByKey, skipInsideCollapse, log) {
    var maxPasses = 3;
    var filledKeys = {};
    var alreadyKeys = {};
    var ambKeys = {};
    var matchedKeys = {};

    for (var pass = 1; pass <= maxPasses; pass++) {
      var groups = discoverGroups(scanRoot);
      if (skipInsideCollapse) {
        groups = groups.filter(function (g) {
          var first = g.elements[0];
          return !(first && first.closest && first.closest('.el-collapse'));
        });
      }
      var changedThisPass = false;

      for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        if (!g.key) continue;
        matchedKeys[g.key] = true;
        var item = SCHEMA.byKey[g.key];
        if (!item) continue;
        if (!SCHEMA.isConditionalVisible(item, byKey)) {
          statusByKey[g.key] = 'skippedConditional';
          continue;
        }
        var targetVal = byKey[g.key];
        if (targetVal === undefined || targetVal === null || String(targetVal).trim() === '') continue;

        var res = await applyGroupValue(g, item, targetVal, log);
        if (res.status === 'filled') {
          changedThisPass = true;
          filledKeys[g.key] = true;
          statusByKey[g.key] = 'filled';
          detailByKey[g.key] = { key: g.key, label: item.t, status: 'filled', applied: res.applied };
        } else if (res.status === 'alreadySet') {
          alreadyKeys[g.key] = true;
          if (statusByKey[g.key] !== 'filled') {
            statusByKey[g.key] = 'alreadySet';
            detailByKey[g.key] = { key: g.key, label: item.t, status: 'alreadySet' };
          }
        } else if (res.status === 'ambiguous') {
          ambKeys[g.key] = true;
          statusByKey[g.key] = 'ambiguous';
          detailByKey[g.key] = { key: g.key, label: item.t, status: 'ambiguous', reason: res.reason };
        }
      }

      if (!changedThisPass || pass === maxPasses) break;
      await waitForLoadingDone(2500);
      await sleep(500);
    }

    return {
      matchedCount: Object.keys(matchedKeys).length,
      filledCount: Object.keys(filledKeys).length,
      alreadyCount: Object.keys(alreadyKeys).length,
      ambCount: Object.keys(ambKeys).length
    };
  }

  async function expandCollapseItem(cItem, log, idx, total) {
    var chTitle = getCollapseItemTitle(cItem);
    var header = cItem.querySelector('.el-collapse-item__header');
    var wrap = cItem.querySelector('.el-collapse-item__wrap');
    var content = cItem.querySelector('.el-collapse-item__content') || cItem;
    if (!header) {
      if (log) log.push('[Cap ' + idx + '/' + total + '] ' + chTitle + ' | sin header');
      return { content: content, wasOpen: false, expandedNow: false, expandMs: 0, controlsFound: hasFormControls(content) };
    }

    var wasOpen = header.getAttribute('aria-expanded') === 'true' &&
      cItem.classList.contains('is-active') &&
      wrap && !(wrap.style && wrap.style.display === 'none');

    if (wasOpen && hasFormControls(content)) {
      return { content: content, wasOpen: true, expandedNow: true, expandMs: 0, controlsFound: true };
    }

    if (header.scrollIntoView) {
      try { header.scrollIntoView({ block: 'nearest' }); } catch (_) {}
    }
    if (!wasOpen && typeof header.click === 'function') {
      header.click();
    }

    var waited = 0;
    var fallbackTried = false;
    var expandedNow = false;

    while (waited < 3000) {
      expandedNow = header.getAttribute('aria-expanded') === 'true' &&
        (!wrap || !(wrap.style && wrap.style.display === 'none'));
      if (!fallbackTried && !expandedNow && waited >= 250) {
        fallbackTried = true;
        var titleEl = cItem.querySelector('.el-collapse-item__title');
        var arrowEl = cItem.querySelector('.el-collapse-item__arrow');
        if (titleEl && typeof titleEl.click === 'function') titleEl.click();
        else if (arrowEl && typeof arrowEl.click === 'function') arrowEl.click();
        try {
          header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
        } catch (_) {}
      }
      var loader = document.getElementById('divLoadingMessage');
      var loadingHidden = !loader || isExplicitlyHidden(loader);
      if (expandedNow && loadingHidden) {
        if (hasFormControls(content)) break;
        if (waited >= 600 && content.children && content.children.length > 0) break;
      }
      await sleep(80);
      waited += 80;
    }

    // Esperar a que termine la transicion de colapso de Element Plus (~300ms)
    await sleep(350);
    expandedNow = header.getAttribute('aria-expanded') === 'true' &&
      (!wrap || !(wrap.style && wrap.style.display === 'none'));
    return {
      content: content,
      wasOpen: wasOpen,
      expandedNow: expandedNow,
      expandMs: waited,
      controlsFound: hasFormControls(content)
    };
  }

  async function fillSispro(record, options) {
    var opts = options || {};
    var expandAll = opts.expandAllSections !== false;
    showOkHighlights = !!opts.showOkHighlights;
    var debugLog = [];
    var t0 = Date.now();
    var ts = function () { return '+' + (Date.now() - t0) + 'ms'; };

    clearHighlights();

    var parsed = SCHEMA.extractRecordAnswers(record);
    var byKey = parsed.byKey;
    var statusByKey = {};
    var detailByKey = {};
    var chaptersReport = [];

    SCHEMA.all.forEach(function (item) {
      if (!SCHEMA.isConditionalVisible(item, byKey)) {
        statusByKey[item.k] = 'skippedConditional';
      }
    });

    var allOverlays = Array.prototype.slice.call(document.querySelectorAll('.el-overlay'));
    var visOverlayZs = allOverlays.filter(function (ov) { return !isExplicitlyHidden(ov); }).map(getZIndex);
    var scope = getActiveScope();
    var scopeLabel = getScopeLabel(scope);
    var totalMatched = 0;

    debugLog.push(ts() + ' Motor content.js v' + CONTENT_VERSION + ' | path=' + location.pathname + ' | expandAll=' + expandAll + ' | highlightOk=' + showOkHighlights);
    debugLog.push(ts() + ' Overlays: total=' + allOverlays.length + ', visibles(z)=' + JSON.stringify(visOverlayZs) + ' | Ambito=' + scopeLabel);

    var collapseItems = Array.prototype.slice.call(
      scope.querySelectorAll('.el-collapse .el-collapse-item')
    ).filter(function (ci) { return !isExplicitlyHidden(ci); });
    debugLog.push(ts() + ' Capitulos .el-collapse-item visibles: ' + collapseItems.length);

    if (expandAll && collapseItems.length > 0) {
      // Si hubiera campos fuera del acordeon dentro del mismo modal, llenarlos primero
      var outsideRes = await fillContainerMultiPass(scope, byKey, statusByKey, detailByKey, true, debugLog);
      totalMatched += outsideRes.matchedCount;
      if (outsideRes.matchedCount > 0) {
        debugLog.push(ts() + ' Fuera de acordeon: matched=' + outsideRes.matchedCount + ', filled=' + outsideRes.filledCount);
      }

      for (var idx = 0; idx < collapseItems.length; idx++) {
        var cItem = collapseItems[idx];
        var chTitle = getCollapseItemTitle(cItem);
        var exp = await expandCollapseItem(cItem, debugLog, idx + 1, collapseItems.length);
        var chRes = await fillContainerMultiPass(exp.content, byKey, statusByKey, detailByKey, false, debugLog);
        totalMatched += chRes.matchedCount;
        await sleep(180);
        var sisproOk = !!cItem.querySelector('.status-badge .el-tag--success');
        chaptersReport.push({
          title: chTitle,
          matched: chRes.matchedCount,
          filled: chRes.filledCount,
          sisproOk: sisproOk
        });
        debugLog.push(
          ts() + ' [Cap ' + (idx + 1) + '/' + collapseItems.length + '] ' + chTitle +
          ' | abierto=' + exp.expandedNow + (exp.wasOpen ? '(prev)' : '(' + exp.expandMs + 'ms)') +
          ' | controles=' + chRes.matchedCount +
          ' | llenados=' + chRes.filledCount +
          ' | yaEstaban=' + chRes.alreadyCount +
          ' | ambiguos=' + chRes.ambCount +
          ' | sisproOk=' + sisproOk
        );
      }
    } else {
      var singleRes = await fillContainerMultiPass(scope, byKey, statusByKey, detailByKey, false, debugLog);
      totalMatched = singleRes.matchedCount;
      debugLog.push(
        ts() + ' Modo seccion unica: matched=' + singleRes.matchedCount +
        ', filled=' + singleRes.filledCount +
        ', already=' + singleRes.alreadyCount +
        ', amb=' + singleRes.ambCount
      );
      if (collapseItems.length > 0) {
        collapseItems.forEach(function (cItem) {
          var header = cItem.querySelector('.el-collapse-item__header');
          var expanded = !!(header && header.getAttribute('aria-expanded') === 'true');
          chaptersReport.push({
            title: getCollapseItemTitle(cItem),
            expanded: expanded,
            sisproOk: !!cItem.querySelector('.status-badge .el-tag--success')
          });
        });
      }
    }

    var filled = [];
    var alreadySet = [];
    var ambiguous = [];
    var notFoundOnPage = [];
    var skippedConditional = [];

    SCHEMA.all.forEach(function (item) {
      var val = byKey[item.k];
      var st = statusByKey[item.k];
      if (st === 'skippedConditional') {
        skippedConditional.push({ key: item.k, label: item.t });
      } else if (st === 'filled') {
        filled.push(detailByKey[item.k]);
      } else if (st === 'alreadySet') {
        alreadySet.push(detailByKey[item.k]);
      } else if (st === 'ambiguous') {
        ambiguous.push(detailByKey[item.k]);
      } else if (val !== undefined && String(val).trim() !== '') {
        notFoundOnPage.push({ key: item.k, label: item.t, value: val });
      }
    });

    debugLog.push(
      ts() + ' Resumen: llenados=' + filled.length +
      ', yaEstaban=' + alreadySet.length +
      ', ambiguos=' + ambiguous.length +
      ', noEnPantalla=' + notFoundOnPage.length +
      ', omitidosCond=' + skippedConditional.length
    );

    var frameUrl = (location.origin && location.origin !== 'null')
      ? (location.origin + location.pathname)
      : (location.href || 'about:blank');

    return {
      ok: true,
      version: CONTENT_VERSION,
      frameUrl: frameUrl,
      scopeLabel: scopeLabel,
      chapters: chaptersReport,
      totalMatched: totalMatched,
      filled: filled,
      alreadySet: alreadySet,
      ambiguous: ambiguous,
      notFoundOnPage: notFoundOnPage,
      skippedConditional: skippedConditional,
      debugLog: debugLog
    };
  }

  function detectFrameworks() {
    var found = [];
    if (document.querySelector('.el-form, .el-select, .el-collapse, .el-dialog')) found.push('Element Plus');
    if (document.querySelector('.select2-container, .select2-hidden-accessible')) found.push('Select2');
    if (document.querySelector('[ng-version], app-root, mat-select, mat-form-field')) found.push('Angular');
    if (document.querySelector('[data-reactroot], #__next')) found.push('React');
    if (document.querySelector('[data-v-app], [v-cloak]')) found.push('Vue');
    if (document.querySelector('.p-dropdown, .p-component, p-dropdown')) found.push('PrimeNG');
    if (document.querySelector('.k-widget, .k-dropdown')) found.push('Kendo UI');
    if (document.querySelector('script[src*="blazor"], #blazor-error-ui')) found.push('Blazor');
    if (document.querySelector('#__VIEWSTATE, #__EVENTVALIDATION')) found.push('ASP.NET WebForms');
    if (document.querySelector('.form-control, .form-select, .form-group')) found.push('Bootstrap');
    if (document.querySelector('script[src*="jquery"]')) found.push('jQuery');
    return found;
  }

  function diagnoseSispro() {
    var scope = getActiveScope();
    var groups = discoverGroups(scope);
    var controls = groups.map(function (g) {
      var first = g.elements[0];
      var opts = [];
      if (g.kind === 'el-select') {
        var lb = findElSelectListbox(g.input);
        if (lb) {
          opts = collectElSelectOptions(lb).slice(0, 40).map(function (o) { return o.text; });
          var allCnt = lb.querySelectorAll('li.el-select-dropdown__item, [role="option"]').length;
          if (allCnt > 40) opts.push('... (+' + (allCnt - 40) + ' más)');
        }
      } else if (g.kind === 'select' && first && first.options) {
        opts = Array.prototype.slice.call(first.options).slice(0, 40).map(function (o) {
          return cleanPrompt(o.textContent || o.label || '');
        }).filter(Boolean);
        if (first.options.length > 40) opts.push('... (+' + (first.options.length - 40) + ' más)');
      } else if (g.kind === 'radio' || g.kind === 'checkbox') {
        opts = g.elements.slice(0, 30).map(function (el) {
          return findOptionLabelText(el);
        }).filter(Boolean);
      }

      return {
        tag: first ? first.tagName.toLowerCase() : '',
        type: g.kind,
        count: g.elements.length,
        id: first ? (first.id || '') : '',
        name: first ? (first.name || '') : '',
        className: first ? String(first.className || '').slice(0, 120) : '',
        role: first ? ((first.getAttribute && first.getAttribute('role')) || '') : '',
        visible: first ? isVisible(first) : false,
        disabled: first ? !!first.disabled : false,
        label: g.prompt.slice(0, 220),
        options: opts,
        matchedKey: g.key || null,
        confidence: g.confidence,
        matchReason: g.reason,
        // PROTECCION DE PRIVACIDAD: nunca enviar lo que esta escrito en la pantalla
        currentValue: '[OMITIDO]'
      };
    });

    var chapters = Array.prototype.slice.call(
      scope.querySelectorAll('.el-collapse .el-collapse-item')
    ).filter(function (ci) { return !isExplicitlyHidden(ci); }).map(function (ci) {
      var header = ci.querySelector('.el-collapse-item__header');
      return {
        title: getCollapseItemTitle(ci),
        expanded: !!(header && header.getAttribute('aria-expanded') === 'true'),
        sisproOk: !!ci.querySelector('.status-badge .el-tag--success')
      };
    });

    return {
      ok: true,
      version: CONTENT_VERSION,
      url: location.origin + location.pathname,
      title: document.title || '',
      scopeLabel: getScopeLabel(scope),
      timestamp: new Date().toISOString(),
      frameworks: detectFrameworks(),
      chapters: chapters,
      totalControls: controls.length,
      matchedCount: controls.filter(function (c) { return !!c.matchedKey; }).length,
      unmatchedCount: controls.filter(function (c) { return !c.matchedKey; }).length,
      controls: controls
    };
  }

  // Exponer utilidades para ejecucion desde sidepanel y pruebas automatizadas
  global.__SISPRO_ASSISTANT_API = {
    version: CONTENT_VERSION,
    getActiveScope: getActiveScope,
    discoverGroups: discoverGroups,
    fillSispro: fillSispro,
    diagnoseSispro: diagnoseSispro,
    clearHighlights: clearHighlights,
    textSimilarity: textSimilarity,
    findBestOption: findBestOption
  };

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage && !global.__SISPRO_MSG_BOUND) {
    global.__SISPRO_MSG_BOUND = true;
    chrome.runtime.onMessage.addListener(function (msg, _sender, sendResponse) {
      var api = global.__SISPRO_ASSISTANT_API;
      if (!msg || !msg.type || !api) return false;
      if (msg.type === 'CLEAR_HIGHLIGHTS') {
        api.clearHighlights();
        sendResponse({ ok: true });
        return false;
      }
      if (msg.type === 'DIAGNOSE_SISPRO') {
        try {
          sendResponse(api.diagnoseSispro());
        } catch (err) {
          sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
        }
        return false;
      }
      if (msg.type === 'FILL_SISPRO') {
        api.fillSispro(msg.record || {}, msg.options || {})
          .then(sendResponse)
          .catch(function (err) {
            sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
          });
        return true;
      }
      return false;
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
