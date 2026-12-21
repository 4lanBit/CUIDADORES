/**
 * Content Script - Asistente SISPRO - Registro de Cuidadores
 * Se ejecuta en https://web.sispro.gov.co/RLCPD/* (all_frames: true).
 *
 * IMPORTANTE:
 *   - NUNCA hace clic en botones Guardar / Enviar / Finalizar / Radicar.
 *   - En el modo Diagnostico, NUNCA exporta valores escritos por el usuario ("[OMITIDO]").
 */
(function (global) {
  'use strict';

  if (global.__SISPRO_CONTENT_LOADED) return;
  global.__SISPRO_CONTENT_LOADED = true;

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

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.disabled || el.type === 'hidden') return false;
    if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return false;
    try {
      var cs = global.getComputedStyle(el);
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
    } catch (_) {}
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

  function highlightElement(el, kind, message) {
    if (!el || !el.style) return;
    if (!el.hasAttribute('data-sispro-hl')) {
      el.setAttribute('data-sispro-prev-outline', el.style.outline || '');
      el.setAttribute('data-sispro-prev-offset', el.style.outlineOffset || '');
      el.setAttribute('data-sispro-hl', kind);
    }
    var color = kind === 'warn' ? '#f59e0b' : '#1fa044';
    el.style.outline = '3px solid ' + color;
    el.style.outlineOffset = '2px';

    // Evitar duplicar badge dentro del mismo contenedor
    var parent = el.parentElement;
    if (parent && !parent.querySelector('[data-sispro-badge="1"]')) {
      var badge = document.createElement('span');
      badge.setAttribute('data-sispro-badge', '1');
      badge.textContent = kind === 'warn' ? ('⚠ ' + (message || 'Revisar')) : '✓';
      badge.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:10px;font-size:11px;font-weight:700;color:#fff;background:' + color + ';vertical-align:middle;z-index:9999;';
      if (el.nextSibling) parent.insertBefore(badge, el.nextSibling);
      else parent.appendChild(badge);
    }
  }

  function findOptionLabelText(input) {
    if (!input) return '';
    if (input.id) {
      var forLbl = document.querySelector('label[for="' + cssEscape(input.id) + '"]');
      if (forLbl) return cleanPrompt(forLbl.textContent);
    }
    var wrapLbl = input.closest && input.closest('label');
    if (wrapLbl) {
      return cleanPrompt(wrapLbl.textContent);
    }
    if (input.getAttribute && input.getAttribute('aria-label')) {
      return cleanPrompt(input.getAttribute('aria-label'));
    }
    // Texto hermano inmediato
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

  function getContainerPrompt(container, controlEl) {
    if (!container) return '';
    var legend = container.querySelector('legend');
    if (legend && cleanPrompt(legend.textContent)) return cleanPrompt(legend.textContent);

    var promptSelectors = [
      '.question-text', '.pregunta', '.control-label', '.form-label',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'th', 'p'
    ];
    for (var s = 0; s < promptSelectors.length; s++) {
      var nodes = container.querySelectorAll(promptSelectors[s]);
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        // No tomar el label de una opcion individual (radio/checkbox) como pregunta
        if (n.tagName === 'LABEL' && n.querySelector && n.querySelector('input[type="radio"],input[type="checkbox"]')) continue;
        if (controlEl && n.contains && n.contains(controlEl) && n.tagName === 'LABEL') continue;
        if (n.tagName === 'LABEL' && n.getAttribute('for')) {
          var target = document.getElementById(n.getAttribute('for'));
          if (target && (target.type === 'radio' || target.type === 'checkbox')) continue;
        }
        var txt = cleanPrompt(n.textContent);
        if (txt.length >= 4 && txt.length <= 360) return txt;
      }
    }
    return '';
  }

  function findOwningContainer(el) {
    var selectors = [
      'fieldset',
      '[role="radiogroup"]',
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
      if (lbl && cleanPrompt(lbl.textContent)) return cleanPrompt(lbl.textContent);
    }
    // 2. aria-labelledby
    var labelledBy = el.getAttribute && el.getAttribute('aria-labelledby');
    if (labelledBy) {
      var parts = labelledBy.split(/\s+/).map(function (id) {
        var node = document.getElementById(id);
        return node ? cleanPrompt(node.textContent) : '';
      }).filter(Boolean);
      if (parts.length) return parts.join(' ');
    }
    // 3. aria-label
    var ariaLabel = el.getAttribute && el.getAttribute('aria-label');
    if (ariaLabel && cleanPrompt(ariaLabel)) return cleanPrompt(ariaLabel);
    // 4. label envolvente
    var wrap = el.closest && el.closest('label');
    if (wrap && cleanPrompt(wrap.textContent)) return cleanPrompt(wrap.textContent);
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
      // Pequeño bono si el tipo de control es compatible
      if (controlKind === 'checkbox' && item.tipo === 'checkbox') score += 0.05;
      if (controlKind === 'radio' && item.tipo === 'radio') score += 0.05;
      if (controlKind === 'select' && item.tipo === 'select_unico') score += 0.04;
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
    var txt = norm((el.textContent || el.value || el.getAttribute && el.getAttribute('aria-label') || ''));
    return /\b(guardar|enviar|finalizar|radicar|confirmar envio|submit|grabar)\b/.test(txt);
  }

  function discoverGroups() {
    var groups = [];
    var usedKeys = {};

    // 0. Mapeos exactos opcionales (mappings.js)
    Object.keys(EXACT).forEach(function (key) {
      var cfg = EXACT[key];
      if (!cfg) return;
      if (cfg.container) {
        var cont = document.querySelector(cfg.container);
        if (cont) {
          var inputs = Array.prototype.slice.call(cont.querySelectorAll('input[type="' + (cfg.type || 'radio') + '"]'));
          if (inputs.length) {
            groups.push({ key: key, kind: cfg.type || 'radio', elements: inputs, container: cont, prompt: getContainerPrompt(cont), confidence: 1, reason: 'exact_mapping' });
            usedKeys[key] = true;
          }
        }
      } else if (cfg.selector) {
        var el = document.querySelector(cfg.selector);
        if (el) {
          var kind = cfg.type || (el.tagName === 'SELECT' ? 'select' : el.type === 'date' ? 'date' : el.type === 'number' ? 'number' : 'text');
          groups.push({ key: key, kind: kind, elements: [el], container: findOwningContainer(el), prompt: getControlPrompt(el), confidence: 1, reason: 'exact_mapping' });
          usedKeys[key] = true;
        }
      }
    });

    var claimedEls = new Set();
    groups.forEach(function (g) { g.elements.forEach(function (el) { claimedEls.add(el); }); });

    // 1. Radios agrupados por name o contenedor
    var radioBuckets = {};
    document.querySelectorAll('input[type="radio"]').forEach(function (r) {
      if (claimedEls.has(r) || !isVisible(r)) return;
      var bucketKey = r.name ? ('name:' + r.name) : ('cont:' + (findOwningContainer(r).id || groups.length));
      if (!radioBuckets[bucketKey]) {
        radioBuckets[bucketKey] = { elements: [], container: findOwningContainer(r) };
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
    document.querySelectorAll('input[type="checkbox"]').forEach(function (c) {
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

    // 3. Selects nativos
    document.querySelectorAll('select').forEach(function (sel) {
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

    // 4. Comboboxes personalizados (Angular/PrimeNG/ARIA) si no envuelven un select nativo ya registrado
    document.querySelectorAll('[role="combobox"], mat-select, p-dropdown, ng-select').forEach(function (cb) {
      if (claimedEls.has(cb) || !isVisible(cb)) return;
      if (cb.querySelector && cb.querySelector('select')) return;
      // Si es el span interno de Select2, ya se maneja via el <select> hermano
      if (cb.classList && cb.classList.contains('select2-selection')) return;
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

    // 5. Inputs de texto/numero/email/tel/date y textareas
    document.querySelectorAll('input, textarea').forEach(function (inp) {
      if (claimedEls.has(inp) || !isVisible(inp)) return;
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

  function findBestOption(options, targetValue) {
    var targetNorm = norm(targetValue);
    if (!targetNorm) return null;

    var cleaned = options.filter(function (o) {
      var on = norm(o.text);
      if (!on) return false;
      if (o.value === '' && /^(seleccione|elegir|elija|escoger|sin seleccionar|todos|ninguna opcion)/.test(on)) return false;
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
    // 3. Prefijo exacto
    for (var k = 0; k < cleaned.length; k++) {
      var on = norm(cleaned[k].text);
      if (on.indexOf(targetNorm) === 0 || (on.length >= 4 && targetNorm.indexOf(on) === 0)) {
        return cleaned[k];
      }
    }
    // 4. Similitud por tokens >= 0.75
    var best = null;
    var bestScore = 0;
    for (var m = 0; m < cleaned.length; m++) {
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

  async function applyGroupValue(group, item, targetVal) {
    var els = group.elements;
    if (!els.length) return { status: 'notFound' };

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
      if (rMatch.el.checked) {
        highlightElement(group.container, 'ok');
        return { status: 'alreadySet' };
      }
      if (typeof rMatch.el.click === 'function') rMatch.el.click();
      rMatch.el.checked = true;
      rMatch.el.dispatchEvent(new Event('input', { bubbles: true }));
      rMatch.el.dispatchEvent(new Event('change', { bubbles: true }));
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
        var shouldCheck = targetSet.has(opt.el);
        if (opt.el.checked !== shouldCheck) {
          if (typeof opt.el.click === 'function') opt.el.click();
          opt.el.checked = shouldCheck;
          opt.el.dispatchEvent(new Event('input', { bubbles: true }));
          opt.el.dispatchEvent(new Event('change', { bubbles: true }));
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

  async function fillSispro(record) {
    clearHighlights();
    var parsed = SCHEMA.extractRecordAnswers(record);
    var byKey = parsed.byKey;
    var statusByKey = {};
    var detailByKey = {};

    // Marcar preguntas condicionales ocultas segun las respuestas
    SCHEMA.all.forEach(function (item) {
      if (!SCHEMA.isConditionalVisible(item, byKey)) {
        statusByKey[item.k] = 'skippedConditional';
      }
    });

    // Hasta 3 pasadas para desplegables en cascada (ej. Q13 -> Q14) y condicionales (ej. Q25 -> Q26)
    var maxPasses = 3;
    var totalMatched = 0;

    for (var pass = 1; pass <= maxPasses; pass++) {
      var groups = discoverGroups();
      totalMatched = groups.filter(function (g) { return !!g.key; }).length;
      var changedThisPass = false;

      for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        if (!g.key) continue;
        var item = SCHEMA.byKey[g.key];
        if (!item) continue;
        if (!SCHEMA.isConditionalVisible(item, byKey)) {
          statusByKey[g.key] = 'skippedConditional';
          continue;
        }
        var targetVal = byKey[g.key];
        if (targetVal === undefined || targetVal === null || String(targetVal).trim() === '') continue;

        var res = await applyGroupValue(g, item, targetVal);
        if (res.status === 'filled') {
          changedThisPass = true;
          statusByKey[g.key] = 'filled';
          detailByKey[g.key] = { key: g.key, label: item.t, status: 'filled', applied: res.applied };
        } else if (res.status === 'alreadySet') {
          if (statusByKey[g.key] !== 'filled') {
            statusByKey[g.key] = 'alreadySet';
            detailByKey[g.key] = { key: g.key, label: item.t, status: 'alreadySet' };
          }
        } else if (res.status === 'ambiguous') {
          statusByKey[g.key] = 'ambiguous';
          detailByKey[g.key] = { key: g.key, label: item.t, status: 'ambiguous', reason: res.reason };
        }
      }

      if (!changedThisPass || pass === maxPasses) break;
      await sleep(650);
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

    return {
      ok: true,
      frameUrl: location.origin + location.pathname,
      totalMatched: totalMatched,
      filled: filled,
      alreadySet: alreadySet,
      ambiguous: ambiguous,
      notFoundOnPage: notFoundOnPage,
      skippedConditional: skippedConditional
    };
  }

  function detectFrameworks() {
    var found = [];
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
    var groups = discoverGroups();
    var controls = groups.map(function (g) {
      var first = g.elements[0];
      var opts = [];
      if (g.kind === 'select' && first && first.options) {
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
        role: first ? (first.getAttribute && first.getAttribute('role') || '') : '',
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

    return {
      ok: true,
      url: location.origin + location.pathname,
      title: document.title || '',
      timestamp: new Date().toISOString(),
      frameworks: detectFrameworks(),
      totalControls: controls.length,
      matchedCount: controls.filter(function (c) { return !!c.matchedKey; }).length,
      unmatchedCount: controls.filter(function (c) { return !c.matchedKey; }).length,
      controls: controls
    };
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(function (msg, _sender, sendResponse) {
      if (!msg || !msg.type) return false;
      if (msg.type === 'CLEAR_HIGHLIGHTS') {
        clearHighlights();
        sendResponse({ ok: true });
        return false;
      }
      if (msg.type === 'DIAGNOSE_SISPRO') {
        try {
          sendResponse(diagnoseSispro());
        } catch (err) {
          sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
        }
        return false;
      }
      if (msg.type === 'FILL_SISPRO') {
        fillSispro(msg.record || {})
          .then(sendResponse)
          .catch(function (err) {
            sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
          });
        return true;
      }
      return false;
    });
  }

  // Exponer utilidades para pruebas automatizadas
  global.__SISPRO_ASSISTANT_API = {
    discoverGroups: discoverGroups,
    fillSispro: fillSispro,
    diagnoseSispro: diagnoseSispro,
    clearHighlights: clearHighlights,
    textSimilarity: textSimilarity,
    findBestOption: findBestOption
  };
})(typeof window !== 'undefined' ? window : globalThis);
