# Registro de Cuidadores y Asistente SISPRO

Este repositorio contiene tres piezas que trabajan juntas para recoger registros de personas cuidadoras sin que se pierdan y agilizar el diligenciamiento en SISPRO (`https://web.sispro.gov.co/RLCPD/FrontEnd/Cuidador/Solicitante`).

---

## 1. Formulario web (`index.html`)

Es la página pública (por ejemplo en GitHub Pages) que llenan las personas cuidadoras.

**Mejoras implementadas para que no queden registros "guardados en el dispositivo":**
- **Envío por pasos (`v2`)**: primero envía las respuestas de texto (muy livianas) y después sube **cada foto o PDF uno por uno** con barra de progreso y reintentos automáticos.
- **Compresión inteligente**: las fotos se reducen y comprimen mejor (máx. 1280 px, JPEG 0.72 → 0.58 si sigue pesada) para que pasen rápido en datos móviles.
- **Reanudación real**: si falla el documento 3 de 5, no se pierden las respuestas ni se repiten los documentos 1 y 2.
- **Diagnóstico y rescate**: muestra el error real (sin engañar con "No hubo internet"), permite **reintentar al instante**, **descargar respaldo `.json`** o **copiar respuestas para WhatsApp**, y mantiene una lista interactiva de pendientes en la pantalla inicial.
- **Compatibilidad**: si aún no has actualizado el Apps Script, funciona automáticamente en modo compatible `v1`.

---

## 2. Backend en Google Apps Script (`apps-script/`)

- [`apps-script/Code.gs`](./apps-script/Code.gs): reemplaza tu script actual en Google Sheets. Maneja envío por pasos (`init` + `upload_doc`), idempotencia (evita filas y archivos duplicados), enlaces a Google Drive y endpoints autenticados (`list` y `mark_sispro`) para la extensión.
- [`apps-script/SETUP.md`](./apps-script/SETUP.md): guía paso a paso para pegar `Code.gs`, configurar `API_TOKEN` y publicar una **Nueva versión** sin cambiar la URL actual.

---

## 3. Extensión de Chrome / Edge (`sispro-extension/`)

Panel lateral que se abre sobre tu propia sesión iniciada en SISPRO para llenar las preguntas en un clic (sin pulsar nunca *Guardar* ni *Enviar*).

### Instalación

1. Abre **Chrome** o **Edge** y entra a:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
2. Activa **Modo de desarrollador** (arriba a la derecha).
3. Haz clic en **Cargar descomprimida** y selecciona la carpeta `sispro-extension` de este repositorio.
4. Fija el ícono **Asistente SISPRO** en la barra del navegador.

### Configuración y uso

1. Haz clic en el ícono de **Asistente SISPRO** para abrir el panel lateral.
2. Ve a **Config / Diag**:
   - Verifica la **URL del Web App** (ya viene precargada con tu URL actual).
   - Escribe el **`API_TOKEN`** que configuraste en `Code.gs`.
   - Pulsa **Guardar** y luego **Probar conexión**.
3. En la pestaña **Registros**, busca o elige a la persona cuidadora (también puedes usar **Importar respaldo (.json)** si recibiste el archivo por WhatsApp).
4. Abre `https://web.sispro.gov.co/RLCPD/FrontEnd/Cuidador/Solicitante` con tu sesión iniciada y pulsa **⚡ Autollenar esta pantalla de SISPRO**.
   - Los campos llenados quedan marcados con borde **verde**.
   - Cualquier campo ambiguo o que falte por coincidir queda marcado con borde **amarillo** para revisión manual.
   - Al final encontrarás botones rápidos para copiar cada respuesta y abrir la carpeta de Google Drive con los documentos.
5. Cuando termines de radicar en SISPRO, pulsa **✅ Marcar como registrado en SISPRO** para actualizar la hoja de Google Sheets.

### Diagnóstico (si algún campo de SISPRO no se llena solo)

En **Config / Diag**, con el formulario de SISPRO abierto, pulsa **🔍 Diagnosticar formulario SISPRO actual** y luego **Copiar diagnóstico** o **Descargar JSON**. El archivo lista la estructura técnica de los campos (sin incluir datos personales: los valores escritos salen como `"[OMITIDO]"`) para poder agregar selectores exactos en [`sispro-extension/mappings.js`](./sispro-extension/mappings.js).
