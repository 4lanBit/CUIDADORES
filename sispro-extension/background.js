/**
 * Service Worker (MV3) - Asistente SISPRO - Registro de Cuidadores
 * Centraliza las solicitudes al Web App de Google Apps Script y abre el panel lateral.
 */
'use strict';

if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(function () {});
}

chrome.runtime.onInstalled.addListener(function () {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(function () {});
  }
});

function buildUrl(baseUrl, params) {
  var u = new URL(String(baseUrl || '').trim());
  Object.keys(params || {}).forEach(function (k) {
    var v = params[k];
    if (v !== undefined && v !== null && String(v) !== '') {
      u.searchParams.set(k, String(v));
    }
  });
  return u.toString();
}

async function fetchGasJson(url, options, timeoutMs) {
  var ac = new AbortController();
  var timer = setTimeout(function () { ac.abort(); }, timeoutMs || 25000);
  try {
    var opts = Object.assign({ redirect: 'follow', credentials: 'omit', signal: ac.signal }, options || {});
    var res = await fetch(url, opts);
    var text = await res.text();
    if (!res.ok) {
      var snippet = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
      return {
        ok: false,
        error: 'HTTP ' + res.status + (snippet ? ': ' + snippet : ' ' + res.statusText)
      };
    }
    var data;
    try {
      data = JSON.parse(text);
    } catch (_) {
      var htmlHint = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
      return {
        ok: false,
        error: 'Respuesta no JSON del Apps Script (¿revisaste que "Quién tiene acceso" sea "Cualquier persona"?). Detalle: ' + htmlHint
      };
    }
    if (!data || !data.ok) {
      return {
        ok: false,
        error: (data && data.error) || 'El Apps Script devolvió ok:false',
        data: data
      };
    }
    return { ok: true, data: data };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { ok: false, error: 'La consulta a Google Sheets tardó demasiado (timeout).' };
    }
    return { ok: false, error: 'Error de red: ' + String(err && err.message ? err.message : err) };
  } finally {
    clearTimeout(timer);
  }
}

chrome.runtime.onMessage.addListener(function (msg, _sender, sendResponse) {
  if (!msg || !msg.type) return false;

  (async function () {
    if (msg.type === 'GAS_PING') {
      if (!msg.url) return { ok: false, error: 'Falta la URL de Google Apps Script.' };
      var pingUrl = buildUrl(msg.url, { action: 'ping' });
      return await fetchGasJson(pingUrl, { method: 'GET' }, 15000);
    }

    if (msg.type === 'GAS_LIST') {
      if (!msg.url) return { ok: false, error: 'Falta la URL de Google Apps Script.' };
      if (!msg.token) return { ok: false, error: 'Falta el API_TOKEN en Configuración.' };
      var listUrl = buildUrl(msg.url, {
        action: 'list',
        token: msg.token,
        estado: msg.estado || 'todos',
        q: msg.q || ''
      });
      return await fetchGasJson(listUrl, { method: 'GET' }, 25000);
    }

    if (msg.type === 'GAS_MARK_SISPRO') {
      if (!msg.url) return { ok: false, error: 'Falta la URL de Google Apps Script.' };
      if (!msg.token) return { ok: false, error: 'Falta el API_TOKEN en Configuración.' };
      return await fetchGasJson(msg.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'mark_sispro',
          token: msg.token,
          id: msg.id || '',
          rowIndex: msg.rowIndex,
          estado: msg.estado || 'Registrado en SISPRO',
          nota: msg.nota || '',
          clearNota: !!msg.clearNota
        })
      }, 25000);
    }

    return { ok: false, error: 'Mensaje desconocido: ' + msg.type };
  })()
    .then(sendResponse)
    .catch(function (err) {
      sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
    });

  return true;
});
