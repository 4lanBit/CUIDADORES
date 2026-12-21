/**
 * Mapeos exactos opcionales para campos especificos de SISPRO.
 *
 * Por defecto el asistente detecta automaticamente cada pregunta por su numero,
 * texto y palabras clave. Si en algun widget personalizado de SISPRO (por ejemplo
 * un dropdown dinamico o campo sin label estandar) hace falta fijar el selector
 * exacto despues de revisar el JSON de "Diagnostico", agregalo aqui.
 *
 * Formato de ejemplo:
 *
 * window.SISPRO_EXACT_MAPPINGS = {
 *   c1: { selector: '#ddlTipoDocPcD', type: 'select' },
 *   c2: { selector: 'input[name="NumeroDocumentoPcD"]', type: 'text' },
 *   q13: { selector: '#DepartamentoId', type: 'select' },
 *   q14: { selector: '#MunicipioId', type: 'select' },
 *   q25: { container: '#grupoPregunta25', type: 'radio' },
 *   q39: { container: '#grupoPregunta39', type: 'checkbox' }
 * };
 */
(function (global) {
  'use strict';
  global.SISPRO_EXACT_MAPPINGS = {};
})(typeof window !== 'undefined' ? window : globalThis);
