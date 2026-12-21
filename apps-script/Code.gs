/**
 * Google Apps Script Backend v2.2 - Registro de Cuidadores (SISPRO RLCPD)
 *
 * Compatible 100% con el esquema existente de index.html y con envios v1 (antiguos).
 * Soporta:
 *   - GET  ?action=ping                                     -> Verifica version/protocolo v2 (sin datos personales)
 *   - GET  ?action=list&token=...&estado=...&q=...          -> Lista registros para la extension Chrome/Edge
 *   - POST { action: 'init', id, hoja, fila, ruta, totalDocs }
 *                                                           -> Paso 1: guarda respuestas livianas y crea carpeta en Drive
 *   - POST { action: 'upload_doc', id, hoja, folderId, col, nombreArchivo, mimeType, base64, docIndex, totalDocs }
 *                                                           -> Paso 2: sube 1 documento individual a la carpeta del registro
 *   - POST { action: 'mark_sispro', token, id, rowIndex, estado, nota }
 *                                                           -> Marca un registro como diligenciado en SISPRO
 *   - POST { id, hoja, fila, docs } (sin action)            -> Compatibilidad con index.html antiguo (v1)
 */

var CONFIG = {
  // Opcional: nombre de la pestaña por defecto. Si se deja vacio, usa la primera pestaña.
  HOJA_POR_DEFECTO: '',
  // Opcional: ID de la carpeta raiz en Google Drive donde se crearan las subcarpetas.
  // Si se deja vacio, se busca o crea automaticamente "Cuidadores_Documentos".
  CARPETA_DRIVE_ID: '',
  // OBLIGATORIO para usar la extension de Chrome/Edge (leer registros y marcar SISPRO).
  // Cambia este valor por una clave larga y secreta, o configuralo en
  // Configuracion del proyecto -> Propiedades del script (clave: API_TOKEN).
  API_TOKEN: 'CAMBIA_ESTE_TOKEN'
};

var SYSTEM_COLS = [
  'Fecha Registro',
  'ID Registro',
  'Ruta Documentos',
  'Carpeta Documentos',
  'Estado Documentos',
  'Estado SISPRO',
  'Fecha SISPRO',
  'Nota SISPRO'
];

var RESUMEN_COLS = {
  pcdNombre: 'Nombre completo de la persona con discapacidad',
  pcdTipoDoc: 'Tipo de documento de identidad de la persona con discapacidad',
  pcdNumDoc: 'Numero de identificación de la persona con discapacidad',
  cuidNombre: 'Nombre completo de la persona cuidadora',
  cuidTipoDoc: 'Tipo de documento de identidad de la persona cuidadora',
  cuidNumDoc: 'Numero de Identificación de la persona cuidadora',
  fechaInicioCuidado: 'Desde que fecha realizas las actividades de cuidado?'
};

var DRIVE_URL_RX = /https:\/\/drive\.google\.com\/[^\s,;)]+/g;
var ROOT_FOLDER_NAME = 'Cuidadores_Documentos';

function getConfig_(key) {
  try {
    var prop = PropertiesService.getScriptProperties().getProperty(key);
    if (prop !== null && prop !== undefined && String(prop).trim() !== '') {
      return String(prop).trim();
    }
  } catch (err) {
    // Ignora si no hay acceso a ScriptProperties en entorno de prueba
  }
  return CONFIG[key] !== undefined && CONFIG[key] !== null ? String(CONFIG[key]).trim() : '';
}

function normHeader_(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function normSearch_(s) {
  return normHeader_(s);
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function validateToken_(token) {
  var expected = getConfig_('API_TOKEN');
  if (!expected || expected === 'CAMBIA_ESTE_TOKEN') {
    return {
      ok: false,
      error: 'Token no configurado en Apps Script (cambie CAMBIA_ESTE_TOKEN)'
    };
  }
  if (!token || String(token).trim() !== expected) {
    return { ok: false, error: 'Token inválido' };
  }
  return { ok: true };
}

function getTargetSheet_(hojaParam) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var name = String(hojaParam || getConfig_('HOJA_POR_DEFECTO') || '').trim();
  if (name) {
    var found = ss.getSheetByName(name);
    if (found) return found;
    return ss.insertSheet(name);
  }
  var sheets = ss.getSheets();
  return sheets.length ? sheets[0] : ss.insertSheet('Registros');
}

function readHeaders_(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0 || sheet.getLastRow() === 0) return [];
  var raw = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  return raw.map(function (h) { return String(h === undefined || h === null ? '' : h); });
}

function findHeaderIndex_(headers, targetKey) {
  var target = String(targetKey === undefined || targetKey === null ? '' : targetKey);
  var i;
  // 1. Coincidencia exacta
  for (i = 0; i < headers.length; i++) {
    if (headers[i] === target) return i;
  }
  // 2. Coincidencia normalizada (sin saltos de linea, acentos ni espacios extra)
  var normT = normHeader_(target);
  if (!normT) return -1;
  for (i = 0; i < headers.length; i++) {
    if (normHeader_(headers[i]) === normT) return i;
  }
  return -1;
}

function ensureColumns_(sheet, headers, requiredCols) {
  var updated = headers.slice();
  var added = [];
  for (var i = 0; i < requiredCols.length; i++) {
    var colName = requiredCols[i];
    if (colName === undefined || colName === null || String(colName).trim() === '') continue;
    if (findHeaderIndex_(updated, colName) === -1) {
      updated.push(String(colName));
      added.push(String(colName));
    }
  }
  if (added.length > 0) {
    var startCol = headers.length + 1;
    sheet.getRange(1, startCol, 1, added.length).setValues([added]);
  }
  return updated;
}

function ensureHeadersForRow_(sheet, fila) {
  var headers = readHeaders_(sheet);
  var required = [];
  if (fila && typeof fila === 'object') {
    var keys = Object.keys(fila);
    for (var i = 0; i < keys.length; i++) {
      required.push(keys[i]);
    }
  }
  for (var j = 0; j < SYSTEM_COLS.length; j++) {
    required.push(SYSTEM_COLS[j]);
  }
  return ensureColumns_(sheet, headers, required);
}

function findRowById_(sheet, headers, id) {
  var targetId = String(id || '').trim();
  if (!targetId) return -1;
  var idColIdx = findHeaderIndex_(headers, 'ID Registro');
  if (idColIdx === -1) return -1;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var values = sheet.getRange(2, idColIdx + 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === targetId) {
      return i + 2; // fila 1-based
    }
  }
  return -1;
}

function getOrCreateRootFolder_() {
  var cfgId = getConfig_('CARPETA_DRIVE_ID');
  if (cfgId) {
    var extracted = extractFolderId_(cfgId);
    return DriveApp.getFolderById(extracted || cfgId);
  }
  var iter = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  if (iter.hasNext()) return iter.next();
  return DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function extractFolderId_(urlOrId) {
  var s = String(urlOrId || '').trim();
  if (!s) return '';
  var m = s.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  var m2 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m2) return m2[1];
  if (/^[a-zA-Z0-9_-]{10,}$/.test(s)) return s;
  return '';
}

function getFilaValue_(fila, expectedCol) {
  if (!fila || typeof fila !== 'object') return '';
  if (fila[expectedCol] !== undefined) return String(fila[expectedCol]);
  var targetNorm = normHeader_(expectedCol);
  var keys = Object.keys(fila);
  for (var i = 0; i < keys.length; i++) {
    if (normHeader_(keys[i]) === targetNorm) {
      return String(fila[keys[i]]);
    }
  }
  return '';
}

function sanitizeFilePart_(s, maxLen) {
  var clean = String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (maxLen && clean.length > maxLen) clean = clean.slice(0, maxLen).replace(/_+$/, '');
  return clean;
}

function getTimeZone_() {
  try {
    return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || 'America/Bogota';
  } catch (err) {
    return 'America/Bogota';
  }
}

function formatDateCell_(val, includeTime) {
  if (val === undefined || val === null || val === '') return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    var fmt = includeTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy';
    return Utilities.formatDate(val, getTimeZone_(), fmt);
  }
  return String(val);
}

function getOrCreatePersonFolder_(rootFolder, id, fila) {
  var tz = getTimeZone_();
  var fecha = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var cedula = getFilaValue_(fila, RESUMEN_COLS.cuidNumDoc) || getFilaValue_(fila, RESUMEN_COLS.pcdNumDoc) || id || 'sin_id';
  var nombre = getFilaValue_(fila, RESUMEN_COLS.cuidNombre) || getFilaValue_(fila, RESUMEN_COLS.pcdNombre) || 'cuidador';
  var folderName = [
    fecha,
    sanitizeFilePart_(cedula, 24) || 'sin_doc',
    sanitizeFilePart_(nombre, 40) || 'cuidador'
  ].join('_');

  var existing = rootFolder.getFoldersByName(folderName);
  if (existing.hasNext()) {
    return existing.next();
  }
  return rootFolder.createFolder(folderName);
}

function buildRowFromFila_(headers, fila) {
  var row = [];
  for (var i = 0; i < headers.length; i++) row.push('');
  if (fila && typeof fila === 'object') {
    var keys = Object.keys(fila);
    for (var j = 0; j < keys.length; j++) {
      var k = keys[j];
      var idx = findHeaderIndex_(headers, k);
      if (idx !== -1) row[idx] = fila[k];
    }
  }
  return row;
}

function setRowValue_(row, headers, colName, value) {
  var idx = findHeaderIndex_(headers, colName);
  if (idx !== -1) row[idx] = value;
}

function getCellValue_(sheet, rowIndex, headers, colName) {
  var idx = findHeaderIndex_(headers, colName);
  if (idx === -1) return '';
  return sheet.getRange(rowIndex, idx + 1).getValue();
}

function setCellValue_(sheet, rowIndex, headers, colName, value) {
  var idx = findHeaderIndex_(headers, colName);
  if (idx === -1) return;
  sheet.getRange(rowIndex, idx + 1).setValue(value);
}

function countRowDriveUrls_(sheet, rowIndex, headers) {
  var lastCol = headers.length;
  if (!lastCol) return 0;
  var values = sheet.getRange(rowIndex, 1, 1, lastCol).getValues()[0];
  var seen = {};
  var count = 0;
  for (var i = 0; i < headers.length; i++) {
    if (normHeader_(headers[i]).indexOf('doc - ') !== 0) continue;
    var txt = String(values[i] || '');
    var matches = txt.match(DRIVE_URL_RX) || [];
    for (var j = 0; j < matches.length; j++) {
      if (!seen[matches[j]]) {
        seen[matches[j]] = true;
        count++;
      }
    }
  }
  return count;
}

function parseExpectedTotalDocs_(estadoDocsText, payloadTotal) {
  if (payloadTotal !== undefined && payloadTotal !== null && Number(payloadTotal) > 0) {
    return Number(payloadTotal);
  }
  var m = String(estadoDocsText || '').match(/\/\s*(\d+)/);
  return m ? Number(m[1]) : 0;
}

function appendUrlToCell_(existingText, fileUrl) {
  var cur = String(existingText || '').trim();
  if (!fileUrl) return cur;
  if (cur.indexOf(fileUrl) !== -1) return cur;
  return cur ? cur + '\n' + fileUrl : fileUrl;
}

function saveSingleFileToFolder_(folder, nombreArchivo, mimeType, base64) {
  var cleanName = String(nombreArchivo || 'documento').trim();
  var iter = folder.getFilesByName(cleanName);
  if (iter.hasNext()) {
    var existing = iter.next();
    return { fileUrl: existing.getUrl(), reused: true };
  }
  var rawB64 = String(base64 || '');
  var commaIdx = rawB64.indexOf(',');
  if (rawB64.indexOf('data:') === 0 && commaIdx !== -1) {
    rawB64 = rawB64.slice(commaIdx + 1);
  }
  var bytes = Utilities.base64Decode(rawB64);
  var blob = Utilities.newBlob(bytes, mimeType || 'application/octet-stream', cleanName);
  var file = folder.createFile(blob);
  return { fileUrl: file.getUrl(), reused: false };
}

function extractDocsFromRow_(headers, rowValues) {
  var docs = [];
  for (var i = 0; i < headers.length; i++) {
    var h = headers[i];
    if (normHeader_(h).indexOf('doc - ') !== 0) continue;
    var texto = String(rowValues[i] || '');
    var urls = [];
    var seen = {};
    var matches = texto.match(DRIVE_URL_RX) || [];
    for (var j = 0; j < matches.length; j++) {
      if (!seen[matches[j]]) {
        seen[matches[j]] = true;
        urls.push(matches[j]);
      }
    }
    if (texto.trim() || urls.length) {
      docs.push({ col: h, texto: texto, urls: urls });
    }
  }
  return docs;
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || 'ping').trim().toLowerCase();

    if (action === 'ping') {
      return jsonOut_({
        ok: true,
        protocol: 'v2',
        version: '2.2',
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'list') {
      var auth = validateToken_(params.token);
      if (!auth.ok) return jsonOut_(auth);

      var sheet = getTargetSheet_(params.hoja);
      var headers = readHeaders_(sheet);
      var lastRow = sheet.getLastRow();
      if (!headers.length || lastRow < 2) {
        return jsonOut_({ ok: true, total: 0, headers: headers, records: [] });
      }

      var data = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
      var estadoFilter = String(params.estado || 'todos').trim().toLowerCase();
      var q = normSearch_(params.q || '');

      var idxFecha = findHeaderIndex_(headers, 'Fecha Registro');
      var idxId = findHeaderIndex_(headers, 'ID Registro');
      var idxRuta = findHeaderIndex_(headers, 'Ruta Documentos');
      var idxCarpeta = findHeaderIndex_(headers, 'Carpeta Documentos');
      var idxEstadoDocs = findHeaderIndex_(headers, 'Estado Documentos');
      var idxEstadoSispro = findHeaderIndex_(headers, 'Estado SISPRO');
      var idxFechaSispro = findHeaderIndex_(headers, 'Fecha SISPRO');
      var idxNotaSispro = findHeaderIndex_(headers, 'Nota SISPRO');

      var records = [];
      for (var r = data.length - 1; r >= 0; r--) {
        var rowVals = data[r];
        var fila = {};
        for (var c = 0; c < headers.length; c++) {
          var hdr = headers[c];
          fila[hdr] = formatDateCell_(rowVals[c], false);
        }

        var estadoSispro = idxEstadoSispro !== -1 ? String(rowVals[idxEstadoSispro] || '').trim() : '';
        if (!estadoSispro) estadoSispro = 'Pendiente';

        var esRegistrado = normSearch_(estadoSispro).indexOf('registrado') !== -1;
        if (estadoFilter === 'pendientes' && esRegistrado) continue;
        if (estadoFilter === 'registrados' && !esRegistrado) continue;

        var resumen = {
          pcdNombre: getFilaValue_(fila, RESUMEN_COLS.pcdNombre),
          pcdTipoDoc: getFilaValue_(fila, RESUMEN_COLS.pcdTipoDoc),
          pcdNumDoc: getFilaValue_(fila, RESUMEN_COLS.pcdNumDoc),
          cuidNombre: getFilaValue_(fila, RESUMEN_COLS.cuidNombre),
          cuidTipoDoc: getFilaValue_(fila, RESUMEN_COLS.cuidTipoDoc),
          cuidNumDoc: getFilaValue_(fila, RESUMEN_COLS.cuidNumDoc),
          fechaInicioCuidado: getFilaValue_(fila, RESUMEN_COLS.fechaInicioCuidado)
        };

        if (q) {
          var hay = normSearch_([
            resumen.pcdNombre,
            resumen.pcdNumDoc,
            resumen.cuidNombre,
            resumen.cuidNumDoc
          ].join(' '));
          if (hay.indexOf(q) === -1) continue;
        }

        records.push({
          rowIndex: r + 2,
          id: idxId !== -1 ? String(rowVals[idxId] || '') : '',
          fecha: idxFecha !== -1 ? formatDateCell_(rowVals[idxFecha], true) : '',
          ruta: idxRuta !== -1 ? String(rowVals[idxRuta] || '') : '',
          carpetaUrl: idxCarpeta !== -1 ? String(rowVals[idxCarpeta] || '') : '',
          estadoDocs: idxEstadoDocs !== -1 ? String(rowVals[idxEstadoDocs] || '') : '',
          estadoSispro: estadoSispro,
          fechaSispro: idxFechaSispro !== -1 ? formatDateCell_(rowVals[idxFechaSispro], true) : '',
          notaSispro: idxNotaSispro !== -1 ? String(rowVals[idxNotaSispro] || '') : '',
          resumen: resumen,
          fila: fila,
          docs: extractDocsFromRow_(headers, rowVals)
        });
      }

      return jsonOut_({
        ok: true,
        total: records.length,
        headers: headers,
        records: records
      });
    }

    return jsonOut_({ ok: false, error: 'Acción GET no reconocida: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function handleInit_(payload) {
  var id = String(payload.id || '').trim();
  if (!id) return jsonOut_({ ok: false, error: 'Falta id de registro' });

  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    acquired = lock.tryLock(25000);
    if (!acquired) return jsonOut_({ ok: false, error: 'El servidor está ocupado. Reintente en unos segundos.' });

    var sheet = getTargetSheet_(payload.hoja);
    var headers = ensureHeadersForRow_(sheet, payload.fila || {});
    var existingRow = findRowById_(sheet, headers, id);

    if (existingRow !== -1) {
      var existingUrl = String(getCellValue_(sheet, existingRow, headers, 'Carpeta Documentos') || '');
      var existingFolderId = extractFolderId_(existingUrl);
      return jsonOut_({
        ok: true,
        protocol: 'v2',
        duplicate: true,
        id: id,
        row: existingRow,
        folderId: existingFolderId,
        folderUrl: existingUrl
      });
    }

    var totalDocs = Number(payload.totalDocs || 0);
    var folderId = '';
    var folderUrl = '';
    if (totalDocs > 0) {
      var root = getOrCreateRootFolder_();
      var folder = getOrCreatePersonFolder_(root, id, payload.fila || {});
      folderId = folder.getId();
      folderUrl = folder.getUrl();
    }

    var row = buildRowFromFila_(headers, payload.fila || {});
    setRowValue_(row, headers, 'Fecha Registro', new Date());
    setRowValue_(row, headers, 'ID Registro', id);
    setRowValue_(row, headers, 'Ruta Documentos', String(payload.ruta || 'manual'));
    setRowValue_(row, headers, 'Carpeta Documentos', folderUrl);
    setRowValue_(row, headers, 'Estado Documentos', totalDocs > 0 ? '0/' + totalDocs : 'Sin documentos');
    setRowValue_(row, headers, 'Estado SISPRO', 'Pendiente');

    sheet.appendRow(row);
    SpreadsheetApp.flush();
    var rowNum = sheet.getLastRow();

    return jsonOut_({
      ok: true,
      protocol: 'v2',
      id: id,
      row: rowNum,
      folderId: folderId,
      folderUrl: folderUrl
    });
  } finally {
    if (acquired) lock.releaseLock();
  }
}

function handleUploadDoc_(payload) {
  var id = String(payload.id || '').trim();
  var col = String(payload.col || '').trim();
  var nombreArchivo = String(payload.nombreArchivo || '').trim();
  var mimeType = String(payload.mimeType || '').trim();
  var base64 = String(payload.base64 || '');

  if (!id || !col || !nombreArchivo || !mimeType || !base64) {
    return jsonOut_({
      ok: false,
      error: 'Faltan campos obligatorios en upload_doc (id, col, nombreArchivo, mimeType, base64)'
    });
  }

  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    acquired = lock.tryLock(25000);
    if (!acquired) return jsonOut_({ ok: false, error: 'El servidor está ocupado. Reintente en unos segundos.' });

    var sheet = getTargetSheet_(payload.hoja);
    var requiredCols = [col].concat(SYSTEM_COLS);
    var headers = ensureColumns_(sheet, readHeaders_(sheet), requiredCols);
    var rowNum = findRowById_(sheet, headers, id);

    if (rowNum === -1) {
      return jsonOut_({ ok: false, error: 'Registro no encontrado para ID: ' + id });
    }

    var storedFolderUrl = String(getCellValue_(sheet, rowNum, headers, 'Carpeta Documentos') || '');
    var storedFolderId = extractFolderId_(storedFolderUrl);
    var reqFolderId = extractFolderId_(payload.folderId || '');

    if (storedFolderId && reqFolderId && reqFolderId !== storedFolderId) {
      return jsonOut_({ ok: false, error: 'folderId no coincide con el registro' });
    }

    var folder;
    if (storedFolderId) {
      folder = DriveApp.getFolderById(storedFolderId);
    } else {
      var filaStub = {};
      var keys = Object.keys(RESUMEN_COLS);
      for (var i = 0; i < keys.length; i++) {
        var cname = RESUMEN_COLS[keys[i]];
        filaStub[cname] = String(getCellValue_(sheet, rowNum, headers, cname) || '');
      }
      var root = getOrCreateRootFolder_();
      folder = getOrCreatePersonFolder_(root, id, filaStub);
      storedFolderId = folder.getId();
      storedFolderUrl = folder.getUrl();
      setCellValue_(sheet, rowNum, headers, 'Carpeta Documentos', storedFolderUrl);
    }

    var saved = saveSingleFileToFolder_(folder, nombreArchivo, mimeType, base64);
    var existingCell = getCellValue_(sheet, rowNum, headers, col);
    setCellValue_(sheet, rowNum, headers, col, appendUrlToCell_(existingCell, saved.fileUrl));

    var uploadedCount = countRowDriveUrls_(sheet, rowNum, headers);
    var prevEstado = getCellValue_(sheet, rowNum, headers, 'Estado Documentos');
    var expectedTotal = parseExpectedTotalDocs_(prevEstado, payload.totalDocs);
    var newEstado;
    if (expectedTotal > 0) {
      newEstado = uploadedCount >= expectedTotal
        ? 'Completo (' + uploadedCount + '/' + expectedTotal + ')'
        : uploadedCount + '/' + expectedTotal;
    } else {
      newEstado = uploadedCount + ' archivo(s)';
    }
    setCellValue_(sheet, rowNum, headers, 'Estado Documentos', newEstado);
    SpreadsheetApp.flush();

    return jsonOut_({
      ok: true,
      protocol: 'v2',
      id: id,
      row: rowNum,
      fileUrl: saved.fileUrl,
      nombreArchivo: nombreArchivo,
      reused: saved.reused,
      uploadedCount: uploadedCount
    });
  } finally {
    if (acquired) lock.releaseLock();
  }
}

function handleMarkSispro_(payload) {
  var auth = validateToken_(payload.token);
  if (!auth.ok) return jsonOut_(auth);

  var estado = String(payload.estado || 'Registrado en SISPRO').trim();
  var nota = payload.nota !== undefined && payload.nota !== null ? String(payload.nota).trim() : '';

  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    acquired = lock.tryLock(25000);
    if (!acquired) return jsonOut_({ ok: false, error: 'El servidor está ocupado. Reintente en unos segundos.' });

    var sheet = getTargetSheet_(payload.hoja);
    var headers = ensureColumns_(sheet, readHeaders_(sheet), SYSTEM_COLS);
    var rowNum = -1;
    var id = String(payload.id || '').trim();

    if (id) {
      rowNum = findRowById_(sheet, headers, id);
    }
    if (rowNum === -1 && payload.rowIndex !== undefined && payload.rowIndex !== null) {
      var candidate = Number(payload.rowIndex);
      if (candidate >= 2 && candidate <= sheet.getLastRow() && Math.floor(candidate) === candidate) {
        rowNum = candidate;
      }
    }
    if (rowNum === -1) {
      return jsonOut_({ ok: false, error: 'No se encontró el registro para marcar en SISPRO' });
    }

    var esRegistrado = normSearch_(estado).indexOf('registrado') !== -1;
    setCellValue_(sheet, rowNum, headers, 'Estado SISPRO', estado);
    setCellValue_(sheet, rowNum, headers, 'Fecha SISPRO', esRegistrado ? new Date() : '');
    if (nota) {
      setCellValue_(sheet, rowNum, headers, 'Nota SISPRO', nota);
    } else if (payload.clearNota || !esRegistrado) {
      setCellValue_(sheet, rowNum, headers, 'Nota SISPRO', '');
    }
    SpreadsheetApp.flush();

    return jsonOut_({
      ok: true,
      id: id || String(getCellValue_(sheet, rowNum, headers, 'ID Registro') || ''),
      row: rowNum,
      estado: estado
    });
  } finally {
    if (acquired) lock.releaseLock();
  }
}

function handleLegacyPost_(payload) {
  var id = String(payload.id || (Date.now() + '-' + Math.random().toString(36).slice(2, 8))).trim();
  var fila = payload.fila || {};
  var docs = Array.isArray(payload.docs) ? payload.docs : [];

  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    acquired = lock.tryLock(25000);
    if (!acquired) return jsonOut_({ ok: false, error: 'El servidor está ocupado. Reintente en unos segundos.' });

    var sheet = getTargetSheet_(payload.hoja);
    var headers = ensureHeadersForRow_(sheet, fila);
    var existingRow = findRowById_(sheet, headers, id);
    if (existingRow !== -1) {
      var existingUrl = String(getCellValue_(sheet, existingRow, headers, 'Carpeta Documentos') || '');
      return jsonOut_({
        ok: true,
        protocol: 'v2',
        duplicate: true,
        id: id,
        row: existingRow,
        folderUrl: existingUrl
      });
    }

    var folder = null;
    var folderUrl = '';
    if (docs.length > 0) {
      var root = getOrCreateRootFolder_();
      folder = getOrCreatePersonFolder_(root, id, fila);
      folderUrl = folder.getUrl();
    }

    var row = buildRowFromFila_(headers, fila);
    setRowValue_(row, headers, 'Fecha Registro', new Date());
    setRowValue_(row, headers, 'ID Registro', id);
    setRowValue_(row, headers, 'Ruta Documentos', String(payload.ruta || (docs.length ? 'manual' : 'auto')));
    setRowValue_(row, headers, 'Carpeta Documentos', folderUrl);
    setRowValue_(row, headers, 'Estado Documentos', docs.length ? '0/' + docs.length : 'Sin documentos');
    setRowValue_(row, headers, 'Estado SISPRO', 'Pendiente');

    sheet.appendRow(row);
    SpreadsheetApp.flush();
    var rowNum = sheet.getLastRow();

    if (folder && docs.length > 0) {
      for (var i = 0; i < docs.length; i++) {
        var d = docs[i];
        if (!d || !d.base64 || !d.nombreArchivo) continue;
        var col = String(d.col || 'Doc - Cédula Persona con Discapacidad');
        if (findHeaderIndex_(headers, col) === -1) {
          headers = ensureColumns_(sheet, headers, [col]);
        }
        var saved = saveSingleFileToFolder_(folder, d.nombreArchivo, d.mimeType || 'application/octet-stream', d.base64);
        var curCell = getCellValue_(sheet, rowNum, headers, col);
        setCellValue_(sheet, rowNum, headers, col, appendUrlToCell_(curCell, saved.fileUrl));
      }
      var uploadedCount = countRowDriveUrls_(sheet, rowNum, headers);
      setCellValue_(
        sheet,
        rowNum,
        headers,
        'Estado Documentos',
        uploadedCount >= docs.length
          ? 'Completo (' + uploadedCount + '/' + docs.length + ')'
          : uploadedCount + '/' + docs.length
      );
      SpreadsheetApp.flush();
    }

    return jsonOut_({
      ok: true,
      protocol: 'v2',
      id: id,
      row: rowNum,
      folderUrl: folderUrl
    });
  } finally {
    if (acquired) lock.releaseLock();
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ ok: false, error: 'Solicitud POST vacía' });
    }
    var payload = JSON.parse(e.postData.contents);
    var action = String(payload.action || '').trim().toLowerCase();

    if (action === 'init') return handleInit_(payload);
    if (action === 'upload_doc') return handleUploadDoc_(payload);
    if (action === 'mark_sispro') return handleMarkSispro_(payload);
    if (!action && payload.fila) return handleLegacyPost_(payload);

    return jsonOut_({ ok: false, error: 'Acción POST no reconocida: ' + (action || '(vacía)') });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
