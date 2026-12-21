/**
 * Side Panel Controller (MV3 CSP-compliant, sin scripts ni handlers inline).
 */
(function () {
  'use strict';

  var PANEL_VERSION = '1.3.0';
  var SCHEMA = window.SISPRO_SCHEMA;
  var state = {
    cfg: {
      url: (SCHEMA && SCHEMA.defaultUrl) || '',
      token: '',
      showOkHighlights: false
    },
    records: [],
    selected: null,
    lastDiag: null,
    lastFillDebug: ''
  };

  function $(sel) { return document.querySelector(sel); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
  }

  var toastTimer = null;
  function showToast(msg, kind) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast' + (kind ? ' ' + kind : '');
    t.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  function setConnBadge(kind, text) {
    var b = $('#connBadge');
    b.className = 'badge ' + kind;
    b.textContent = text;
  }

  function switchTab(name) {
    document.querySelectorAll('.tab').forEach(function (btn) {
      var active = btn.dataset.tab === name;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.panel').forEach(function (p) {
      var match = p.id === 'tab-' + name;
      p.hidden = !match;
      p.classList.toggle('active', match);
    });
  }

  function copyText(text, label) {
    if (!text) return;
    navigator.clipboard.writeText(String(text)).then(function () {
      showToast('Copiado: ' + (label || 'texto'), 'ok');
    }).catch(function () {
      var ta = document.createElement('textarea');
      ta.value = String(text);
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Copiado: ' + (label || 'texto'), 'ok');
      } catch (_) {
        showToast('No se pudo copiar', 'err');
      }
      ta.remove();
    });
  }

  function loadConfig() {
    return new Promise(function (resolve) {
      if (!chrome.storage || !chrome.storage.local) return resolve(state.cfg);
      chrome.storage.local.get(['gasUrl', 'gasToken', 'showOkHighlights'], function (res) {
        if (res && res.gasUrl) state.cfg.url = res.gasUrl;
        if (res && res.gasToken) state.cfg.token = res.gasToken;
        state.cfg.showOkHighlights = !!(res && res.showOkHighlights);
        $('#cfgUrl').value = state.cfg.url;
        $('#cfgToken').value = state.cfg.token;
        var hl = $('#cfgHighlightOk');
        if (hl) hl.checked = state.cfg.showOkHighlights;
        resolve(state.cfg);
      });
    });
  }

  function saveConfig() {
    state.cfg.url = $('#cfgUrl').value.trim();
    state.cfg.token = $('#cfgToken').value.trim();
    var hl = $('#cfgHighlightOk');
    state.cfg.showOkHighlights = !!(hl && hl.checked);
    return new Promise(function (resolve) {
      chrome.storage.local.set({
        gasUrl: state.cfg.url,
        gasToken: state.cfg.token,
        showOkHighlights: state.cfg.showOkHighlights
      }, function () {
        showToast('Configuración guardada', 'ok');
        resolve();
      });
    });
  }

  function sendBg(msg) {
    return new Promise(function (resolve) {
      chrome.runtime.sendMessage(msg, function (res) {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          resolve(res || { ok: false, error: 'Sin respuesta del service worker' });
        }
      });
    });
  }

  async function testConnection() {
    var box = $('#cfgStatus');
    box.hidden = false;
    box.className = 'info-box';
    box.textContent = 'Probando conexión…';

    var url = $('#cfgUrl').value.trim();
    var token = $('#cfgToken').value.trim();
    var ping = await sendBg({ type: 'GAS_PING', url: url });
    if (!ping.ok) {
      setConnBadge('off', 'Sin conexión');
      box.className = 'info-box err';
      box.textContent = 'Error en ping: ' + ping.error;
      return;
    }

    if (!token) {
      setConnBadge('warn', 'Falta token');
      box.className = 'info-box';
      box.textContent = 'Ping OK (protocolo ' + (ping.data.protocol || 'v1') + '). Ahora ingresa el API_TOKEN y guarda.';
      return;
    }

    var list = await sendBg({ type: 'GAS_LIST', url: url, token: token, estado: 'todos' });
    if (!list.ok) {
      setConnBadge('warn', 'Token/Auth');
      box.className = 'info-box err';
      box.textContent = 'Ping OK, pero falló la lectura: ' + list.error;
      return;
    }

    setConnBadge('ok', 'Conectado');
    box.className = 'info-box ok';
    box.textContent = 'Conexión correcta (v' + (ping.data.version || '2.1') + '). Registros encontrados: ' + (list.data.total || 0) + '.';
  }

  async function fetchRecords() {
    var stBox = $('#recordsStatus');
    var listEl = $('#recordsList');
    if (!state.cfg.url || !state.cfg.token) {
      stBox.hidden = false;
      stBox.className = 'info-box';
      stBox.textContent = 'Configura tu URL y API_TOKEN en la pestaña "Config / Diag", o usa "Importar respaldo (.json)".';
      return;
    }

    stBox.hidden = false;
    stBox.className = 'info-box';
    stBox.textContent = 'Cargando registros desde Google Sheets…';
    $('#btnRefresh').disabled = true;

    var res = await sendBg({
      type: 'GAS_LIST',
      url: state.cfg.url,
      token: state.cfg.token,
      estado: $('#estadoFilter').value,
      q: $('#searchInput').value.trim()
    });
    $('#btnRefresh').disabled = false;

    if (!res.ok) {
      setConnBadge('warn', 'Error');
      stBox.className = 'info-box err';
      stBox.textContent = 'No se pudieron cargar registros: ' + res.error;
      return;
    }

    setConnBadge('ok', 'Conectado');
    state.records = (res.data && Array.isArray(res.data.records)) ? res.data.records : [];
    stBox.hidden = state.records.length > 0;
    if (!state.records.length) {
      stBox.className = 'info-box';
      stBox.textContent = 'No hay registros que coincidan con el filtro.';
    }
    renderRecords();
  }

  function isDoneRecord(rec) {
    return SCHEMA.normText(rec.estadoSispro || '').indexOf('registrado') !== -1;
  }

  function renderRecords() {
    var listEl = $('#recordsList');
    if (!state.records.length) {
      listEl.innerHTML = '';
      return;
    }
    listEl.innerHTML = state.records.map(function (rec, idx) {
      var r = rec.resumen || {};
      var done = isDoneRecord(rec);
      var pillClass = rec._local ? 'local' : (done ? 'done' : 'pending');
      var pillText = rec._local ? 'Archivo local' : (rec.estadoSispro || 'Pendiente');
      var sel = state.selected && state.selected === rec;
      return '<div class="rec-card' + (sel ? ' selected' : '') + '" data-rec-idx="' + idx + '">' +
        '<div class="rec-head">' +
          '<span class="rec-name">' + esc(r.cuidNombre || 'Sin nombre de cuidador') + '</span>' +
          '<span class="pill ' + pillClass + '">' + esc(pillText) + '</span>' +
        '</div>' +
        '<div class="rec-sub">Cuidador: ' + esc(r.cuidTipoDoc || '') + ' ' + esc(r.cuidNumDoc || '—') + '</div>' +
        '<div class="rec-sub">PcD: ' + esc(r.pcdNombre || '—') + ' (' + esc(r.pcdNumDoc || '—') + ')</div>' +
        '<div class="rec-meta">' +
          (rec.fecha ? '<span>📅 ' + esc(rec.fecha) + '</span>' : '') +
          (rec.estadoDocs ? '<span>📎 ' + esc(rec.estadoDocs) + '</span>' : '') +
          (rec.ruta ? '<span>Ruta: ' + esc(rec.ruta) + '</span>' : '') +
        '</div>' +
        ((done && !rec._local)
          ? '<div class="rec-actions"><button type="button" class="mini-action" data-set-pending="' + idx + '">↩️ Volver a pendiente</button></div>'
          : '') +
      '</div>';
    }).join('');
  }

  function selectRecord(rec) {
    state.selected = rec;
    $('#fillReport').hidden = true;
    $('#notaSispro').value = rec.notaSispro || '';
    renderRecords();
    renderSelected();
    switchTab('fill');
  }

  function renderSelected() {
    var rec = state.selected;
    if (!rec) {
      $('#fillEmpty').hidden = false;
      $('#fillContent').hidden = true;
      return;
    }
    $('#fillEmpty').hidden = true;
    $('#fillContent').hidden = false;

    var parsed = SCHEMA.extractRecordAnswers(rec);
    var r = parsed.resumen;
    var done = isDoneRecord(rec);
    var pill = $('#activeStatusPill');
    pill.className = 'pill ' + (rec._local ? 'local' : (done ? 'done' : 'pending'));
    pill.textContent = rec._local ? 'Respaldo local (.json)' : (rec.estadoSispro || 'Pendiente');

    var quickItems = [
      { lbl: 'Nombre persona con discapacidad', val: r.pcdNombre },
      { lbl: 'Documento persona con discapacidad', val: r.pcdNumDoc, extra: r.pcdTipoDoc },
      { lbl: 'Nombre persona cuidadora', val: r.cuidNombre },
      { lbl: 'Documento persona cuidadora', val: r.cuidNumDoc, extra: r.cuidTipoDoc },
      { lbl: 'Fecha inicio de cuidado', val: r.fechaInicioCuidado }
    ];
    $('#activeQuickCopy').innerHTML = quickItems.map(function (qi) {
      var display = (qi.extra ? qi.extra + ': ' : '') + (qi.val || '—');
      return '<div class="qc-item">' +
        '<div><span class="qc-lbl">' + esc(qi.lbl) + '</span><span class="qc-val">' + esc(display) + '</span></div>' +
        (qi.val ? '<button type="button" class="copy-mini" data-copy="' + esc(qi.val) + '" data-copy-lbl="' + esc(qi.lbl) + '">Copiar</button>' : '') +
      '</div>';
    }).join('');

    // Documentos y carpeta de Drive
    var docsBox = $('#activeDocs');
    var linksHtml = [];
    if (rec.carpetaUrl && /^https:\/\//.test(rec.carpetaUrl)) {
      linksHtml.push('<a class="doc-link" href="' + esc(rec.carpetaUrl) + '" target="_blank" rel="noopener">📂 Abrir carpeta completa en Google Drive</a>');
    }
    (parsed.docs || []).forEach(function (d) {
      if (Array.isArray(d.urls) && d.urls.length) {
        d.urls.forEach(function (u, i) {
          if (/^https:\/\//.test(u)) {
            linksHtml.push('<a class="doc-link" href="' + esc(u) + '" target="_blank" rel="noopener">📎 ' + esc(d.col) + (d.urls.length > 1 ? ' (' + (i + 1) + ')' : '') + '</a>');
          }
        });
      } else if (d.fileUrl && /^https:\/\//.test(d.fileUrl)) {
        linksHtml.push('<a class="doc-link" href="' + esc(d.fileUrl) + '" target="_blank" rel="noopener">📎 ' + esc(d.nombreArchivo || d.col) + '</a>');
      }
    });
    if (linksHtml.length) {
      docsBox.hidden = false;
      docsBox.innerHTML = '<h4>Documentos adjuntos</h4>' + linksHtml.join('');
    } else {
      docsBox.hidden = true;
      docsBox.innerHTML = '';
    }

    // Configurar botones de estado SISPRO (permitir volver a Pendiente si ya esta registrado)
    var markBtn = $('#btnMarkSispro');
    if (done) {
      markBtn.textContent = '💾 Actualizar nota de radicado';
      markBtn.className = 'btn secondary sm full';
    } else {
      markBtn.textContent = '✅ Marcar como registrado en SISPRO';
      markBtn.className = 'btn success full';
    }
    markBtn.disabled = !!rec._local && !state.cfg.token;

    var pendBtn = $('#btnMarkPending');
    if (pendBtn) {
      pendBtn.hidden = !done || !!rec._local;
      pendBtn.disabled = !state.cfg.token;
    }
    renderAnswersList('');
  }

  function renderAnswersList(filter) {
    if (!state.selected) return;
    var parsed = SCHEMA.extractRecordAnswers(state.selected);
    var fn = SCHEMA.normText(filter || '');
    var rows = SCHEMA.all.filter(function (item) {
      var val = parsed.byKey[item.k];
      if (val === undefined || String(val).trim() === '') return false;
      if (!fn) return true;
      return SCHEMA.normText(item.t + ' ' + val).indexOf(fn) !== -1;
    }).map(function (item) {
      var val = parsed.byKey[item.k];
      return '<div class="ans-row">' +
        '<div><span class="ans-q">' + esc(item.t) + '</span><span class="ans-v">' + esc(val) + '</span></div>' +
        '<button type="button" class="copy-mini" data-copy="' + esc(val) + '" data-copy-lbl="respuesta">Copiar</button>' +
      '</div>';
    }).join('');
    $('#answersList').innerHTML = rows || '<p class="hint">Sin respuestas para mostrar con este filtro.</p>';
  }

  async function getActiveTab() {
    var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || !tabs.length) throw new Error('No se encontró la pestaña activa.');
    return tabs[0];
  }

  function isSisproUrl(url) {
    return /^https:\/\/web\.sispro\.gov\.co\//i.test(String(url || ''));
  }

  async function runOnAllFrames(tabId, action, payload) {
    // Asegurar que schema.js, mappings.js y content.js esten cargados (idempotente)
    await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      files: ['schema.js', 'mappings.js', 'content.js']
    });

    var results = await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      func: function (act, data) {
        var api = window.__SISPRO_ASSISTANT_API;
        if (!api) return { ok: false, error: 'API no disponible en este frame' };
        if (act === 'clear') {
          api.clearHighlights();
          return { ok: true };
        }
        if (act === 'diagnose') {
          return api.diagnoseSispro();
        }
        if (act === 'fill') {
          return api.fillSispro(data && data.record ? data.record : data, (data && data.options) || {});
        }
        return { ok: false, error: 'Acción desconocida' };
      },
      args: [action, payload || null]
    });

    return (results || []).map(function (entry) { return entry.result; }).filter(Boolean);
  }

  function aggregateFillReports(reports) {
    var filledMap = {};
    var alreadyMap = {};
    var ambMap = {};
    var skippedMap = {};
    var chapters = [];
    var scopeLabel = '';
    var contentVersion = '';
    var debugLines = [];
    var totalMatched = 0;

    reports.forEach(function (r) {
      if (!r || !r.ok) return;
      if (!scopeLabel && r.scopeLabel) scopeLabel = r.scopeLabel;
      if (!contentVersion && r.version) contentVersion = r.version;
      var hasChapters = Array.isArray(r.chapters) && r.chapters.length > 0;
      var isBlankFrame = /^(about:blank|nullblank|blank)$/i.test(String(r.frameUrl || '').trim()) || /^null/i.test(String(r.frameUrl || '').trim());
      if (Array.isArray(r.debugLog) && r.debugLog.length && !(isBlankFrame && !(r.totalMatched > 0) && !hasChapters)) {
        debugLines.push('--- Frame: ' + (r.frameUrl || 'desconocido') + ' (motor v' + (r.version || 'antiguo') + ') ---');
        debugLines = debugLines.concat(r.debugLog);
      }
      totalMatched += r.totalMatched || 0;
      if (hasChapters) {
        chapters = chapters.concat(r.chapters);
      }
      (r.filled || []).forEach(function (x) { filledMap[x.key] = x; });
      (r.alreadySet || []).forEach(function (x) { if (!filledMap[x.key]) alreadyMap[x.key] = x; });
      (r.ambiguous || []).forEach(function (x) { ambMap[x.key] = x; });
      (r.skippedConditional || []).forEach(function (x) { skippedMap[x.key] = x; });
    });

    return {
      scopeLabel: scopeLabel,
      contentVersion: contentVersion || 'antiguo',
      debugLog: debugLines,
      chapters: chapters,
      totalMatched: totalMatched,
      filled: Object.values(filledMap),
      alreadySet: Object.values(alreadyMap),
      ambiguous: Object.values(ambMap),
      skippedConditional: Object.values(skippedMap)
    };
  }

  async function onAutofill(expandAllSections) {
    if (!state.selected) return;
    var expandAll = expandAllSections !== false;
    var repBox = $('#fillReport');
    repBox.hidden = false;
    repBox.className = 'report-box';
    repBox.textContent = expandAll
      ? 'Recorriendo y llenando todas las secciones en SISPRO… (puede tardar unos segundos)'
      : 'Autollenando la sección abierta en SISPRO…';
    $('#btnAutofill').disabled = true;
    var btnCur = $('#btnAutofillCurrent');
    if (btnCur) btnCur.disabled = true;

    try {
      var tab = await getActiveTab();
      if (!isSisproUrl(tab.url)) {
        throw new Error('Abre primero la página de SISPRO (https://web.sispro.gov.co/RLCPD/FrontEnd/Cuidador/Solicitante) en la pestaña activa.');
      }
      var frameResults = await runOnAllFrames(tab.id, 'fill', {
        record: state.selected,
        options: {
          expandAllSections: expandAll,
          showOkHighlights: !!state.cfg.showOkHighlights
        }
      });
      var agg = aggregateFillReports(frameResults);
      state.lastFillDebug = agg.debugLog.join('\n') || 'Sin líneas de depuración';

      var pendingChapters = agg.chapters.filter(function (c) { return !c.sisproOk; });
      var verMismatch = agg.contentVersion !== PANEL_VERSION;
      var cls = (verMismatch || agg.ambiguous.length || pendingChapters.length) ? 'warn' : (agg.filled.length || agg.alreadySet.length ? 'ok' : 'warn');
      repBox.className = 'report-box ' + cls;

      var html = '';
      if (verMismatch) {
        html += '<div class="info-box err" style="margin-bottom:6px"><strong>⚠️ Versión desfasada:</strong> Panel v' + esc(PANEL_VERSION) + ' vs Motor v' + esc(agg.contentVersion) + '. Recarga la extensión en <code>chrome://extensions</code> y presiona <strong>F5</strong> en SISPRO.</div>';
      }
      html += '<div style="font-size:11px;color:#5a5d7a;margin-bottom:4px"><strong>Motor:</strong> v' + esc(agg.contentVersion) + (agg.scopeLabel ? ' · <strong>Ámbito:</strong> ' + esc(agg.scopeLabel) : '') + '</div>';
      html += '<div class="stat-row">' +
        '<span class="stat-chip">✓ Llenados: ' + agg.filled.length + '</span>' +
        '<span class="stat-chip">= Ya estaban: ' + agg.alreadySet.length + '</span>' +
        '<span class="stat-chip">⚠ Revisar: ' + agg.ambiguous.length + '</span>';
      if (agg.chapters.length) {
        var okCount = agg.chapters.length - pendingChapters.length;
        html += '<span class="stat-chip">📂 Secciones: ' + agg.chapters.length + '</span>';
        html += '<span class="stat-chip">OK en SISPRO: ' + okCount + '/' + agg.chapters.length + '</span>';
      }
      html += '</div>';

      if (agg.totalMatched === 0) {
        html += '<p>No se reconocieron campos en esta pantalla. Ve a <strong>Config / Diag → Diagnosticar</strong> y comparte el JSON para ajustar selectores exactos.</p>';
      }
      if (agg.ambiguous.length) {
        html += '<strong>Revisa manualmente:</strong><ul>' +
          agg.ambiguous.map(function (a) {
            return '<li>' + esc(a.label) + (a.reason ? ' — ' + esc(a.reason) : '') + '</li>';
          }).join('') + '</ul>';
      }
      if (expandAll && pendingChapters.length) {
        html += '<strong>Secciones pendientes en SISPRO:</strong><ul>' +
          pendingChapters.map(function (c) {
            return '<li>' + esc(c.title) + '</li>';
          }).join('') + '</ul>';
      }
      html += '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700;font-size:11px">🐞 Ver log de depuración</summary>' +
        '<div style="margin-top:6px"><button type="button" class="copy-mini" data-copy-debug="1">📋 Copiar log</button></div>' +
        '<pre class="code-box">' + esc(state.lastFillDebug) + '</pre></details>';

      repBox.innerHTML = html;
      showToast('Autollenado listo (' + agg.filled.length + ' campos)', 'ok');
    } catch (err) {
      repBox.className = 'report-box err';
      repBox.textContent = String(err && err.message ? err.message : err);
      showToast('Error al autollenar', 'err');
    } finally {
      $('#btnAutofill').disabled = false;
      if (btnCur) btnCur.disabled = false;
    }
  }

  async function onClearMarks() {
    try {
      var tab = await getActiveTab();
      if (!isSisproUrl(tab.url)) return showToast('La pestaña activa no es SISPRO', 'err');
      await runOnAllFrames(tab.id, 'clear', null);
      showToast('Marcas limpiadas', 'ok');
    } catch (err) {
      showToast('No se pudieron limpiar marcas: ' + err.message, 'err');
    }
  }

  async function updateRecordSisproState(rec, targetEstado, nota, clearNota, triggerBtn) {
    if (!rec) return;
    if (!state.cfg.url || !state.cfg.token) {
      showToast('Configura URL y API_TOKEN primero', 'err');
      switchTab('config');
      return;
    }
    if (triggerBtn) triggerBtn.disabled = true;
    var res = await sendBg({
      type: 'GAS_MARK_SISPRO',
      url: state.cfg.url,
      token: state.cfg.token,
      id: rec.id || '',
      rowIndex: rec.rowIndex,
      estado: targetEstado,
      nota: clearNota ? '' : nota,
      clearNota: !!clearNota
    });
    if (triggerBtn) triggerBtn.disabled = false;
    if (!res.ok) {
      showToast('Error: ' + res.error, 'err');
      return;
    }
    rec.estadoSispro = targetEstado;
    rec.notaSispro = clearNota ? '' : nota;
    if (targetEstado === 'Pendiente') {
      rec.fechaSispro = '';
    }
    if (state.selected === rec) {
      $('#notaSispro').value = rec.notaSispro || '';
      renderSelected();
    }
    renderRecords();
    showToast(
      targetEstado === 'Pendiente'
        ? 'Registro devuelto a Pendiente'
        : 'Marcado como registrado en Google Sheets',
      'ok'
    );
  }

  function onMarkSispro() {
    if (!state.selected) return;
    updateRecordSisproState(
      state.selected,
      'Registrado en SISPRO',
      $('#notaSispro').value.trim(),
      false,
      $('#btnMarkSispro')
    );
  }

  function onMarkPending() {
    if (!state.selected) return;
    updateRecordSisproState(
      state.selected,
      'Pendiente',
      '',
      true,
      $('#btnMarkPending')
    );
  }

  async function onDiagnose() {
    var sum = $('#diagSummary');
    var acts = $('#diagActions');
    var pre = $('#diagPreview');
    sum.hidden = false;
    sum.className = 'report-box';
    sum.textContent = 'Analizando controles en SISPRO…';
    acts.hidden = true;
    pre.hidden = true;

    try {
      var tab = await getActiveTab();
      if (!isSisproUrl(tab.url)) {
        throw new Error('Abre primero la página de SISPRO en la pestaña activa para diagnosticarla.');
      }
      var frameResults = await runOnAllFrames(tab.id, 'diagnose', null);
      var combined = {
        generatedAt: new Date().toISOString(),
        frames: frameResults.filter(function (f) { return f && f.ok; })
      };
      var totalControls = combined.frames.reduce(function (s, f) { return s + (f.totalControls || 0); }, 0);
      var totalMatched = combined.frames.reduce(function (s, f) { return s + (f.matchedCount || 0); }, 0);
      var libs = Array.from(new Set(combined.frames.reduce(function (arr, f) { return arr.concat(f.frameworks || []); }, [])));

      state.lastDiag = combined;
      sum.className = 'report-box ok';
      sum.innerHTML = '<div class="stat-row">' +
        '<span class="stat-chip">Frames: ' + combined.frames.length + '</span>' +
        '<span class="stat-chip">Controles: ' + totalControls + '</span>' +
        '<span class="stat-chip">Detectados: ' + totalMatched + '</span>' +
        '<span class="stat-chip">Sin mapear: ' + (totalControls - totalMatched) + '</span>' +
      '</div>' +
      '<p><strong>Librerías detectadas:</strong> ' + esc(libs.length ? libs.join(', ') : 'HTML estándar') + '</p>' +
      '<p>Valores sensibles protegidos: <code>[OMITIDO]</code></p>';

      pre.textContent = JSON.stringify(combined, null, 2);
      acts.hidden = false;
      pre.hidden = false;
      showToast('Diagnóstico completado', 'ok');
    } catch (err) {
      sum.className = 'report-box err';
      sum.textContent = String(err && err.message ? err.message : err);
      showToast('Error en diagnóstico', 'err');
    }
  }

  function onDownloadDiag() {
    if (!state.lastDiag) return;
    var blob = new Blob([JSON.stringify(state.lastDiag, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'diagnostico_sispro_' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, 1500);
  }

  function onImportJsonFile(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var obj = JSON.parse(r.result);
        var normalized = Object.assign({}, obj, {
          _local: true,
          estadoSispro: obj.estadoSispro || 'Archivo local',
          resumen: obj.resumen || SCHEMA.extractRecordAnswers(obj).resumen
        });
        state.records.unshift(normalized);
        renderRecords();
        selectRecord(normalized);
        showToast('Respaldo importado correctamente', 'ok');
      } catch (err) {
        showToast('JSON inválido: ' + err.message, 'err');
      }
      e.target.value = '';
    };
    r.readAsText(f);
  }

  function bindEvents() {
    document.querySelectorAll('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });

    $('#btnRefresh').addEventListener('click', fetchRecords);
    $('#estadoFilter').addEventListener('change', fetchRecords);
    $('#searchInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') fetchRecords();
    });
    $('#btnImportJson').addEventListener('click', function () { $('#importJsonInput').click(); });
    $('#importJsonInput').addEventListener('change', onImportJsonFile);

    $('#recordsList').addEventListener('click', function (e) {
      var pendingBtn = e.target.closest('[data-set-pending]');
      if (pendingBtn) {
        e.stopPropagation();
        var pendingRec = state.records[Number(pendingBtn.dataset.setPending)];
        if (pendingRec) {
          updateRecordSisproState(pendingRec, 'Pendiente', '', true, pendingBtn);
        }
        return;
      }
      var card = e.target.closest('[data-rec-idx]');
      if (!card) return;
      var rec = state.records[Number(card.dataset.recIdx)];
      if (rec) selectRecord(rec);
    });

    $('#btnGoRecords').addEventListener('click', function () { switchTab('records'); });
    $('#btnBackToList').addEventListener('click', function () { switchTab('records'); });
    $('#btnAutofill').addEventListener('click', function () { onAutofill(true); });
    $('#btnAutofillCurrent').addEventListener('click', function () { onAutofill(false); });
    $('#btnClearMarks').addEventListener('click', onClearMarks);
    $('#btnMarkSispro').addEventListener('click', onMarkSispro);
    var pendBtn = $('#btnMarkPending');
    if (pendBtn) pendBtn.addEventListener('click', onMarkPending);

    $('#answerSearch').addEventListener('input', function (e) {
      renderAnswersList(e.target.value);
    });

    document.addEventListener('click', function (e) {
      var dbgBtn = e.target.closest('[data-copy-debug]');
      if (dbgBtn) {
        if (state.lastFillDebug) copyText(state.lastFillDebug, 'log de depuración');
        return;
      }
      var btn = e.target.closest('[data-copy]');
      if (!btn) return;
      copyText(btn.dataset.copy, btn.dataset.copyLbl);
    });

    $('#cfgShowToken').addEventListener('change', function (e) {
      $('#cfgToken').type = e.target.checked ? 'text' : 'password';
    });
    var hlChk = $('#cfgHighlightOk');
    if (hlChk) {
      hlChk.addEventListener('change', function (e) {
        state.cfg.showOkHighlights = !!e.target.checked;
        if (chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ showOkHighlights: state.cfg.showOkHighlights });
        }
        showToast(
          state.cfg.showOkHighlights
            ? 'Marcos verdes activados'
            : 'Modo limpio activado (sin marcos verdes)',
          'ok'
        );
      });
    }
    $('#btnSaveCfg').addEventListener('click', saveConfig);
    $('#btnTestConn').addEventListener('click', testConnection);
    $('#btnDiagnose').addEventListener('click', onDiagnose);
    $('#btnCopyDiag').addEventListener('click', function () {
      if (state.lastDiag) copyText(JSON.stringify(state.lastDiag, null, 2), 'diagnóstico JSON');
    });
    $('#btnDownloadDiag').addEventListener('click', onDownloadDiag);
  }

  document.addEventListener('DOMContentLoaded', async function () {
    bindEvents();
    await loadConfig();
    if (state.cfg.url && state.cfg.token) {
      fetchRecords();
    } else {
      var stBox = $('#recordsStatus');
      stBox.hidden = false;
      stBox.textContent = 'Configura URL y API_TOKEN en "Config / Diag" para leer Google Sheets, o importa un respaldo .json.';
    }
  });
})();
