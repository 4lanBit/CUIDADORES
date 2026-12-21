# Configuración del Backend en Google Apps Script (`Code.gs`)

Este script reemplaza tu código actual de Apps Script y resuelve dos problemas de raíz:

1. **Evita que los registros se queden "guardados en el dispositivo"**: primero guarda las respuestas en la hoja (`init`) y luego sube **cada documento uno por uno** (`upload_doc`). Si falla una foto por internet lento, no se pierde ni se duplica el registro: al reintentar solo sube el documento faltante.
2. **Conecta Google Sheets con la extensión de Chrome/Edge**: expone los registros y permite marcar cada persona como registrada en SISPRO (protegido con un `API_TOKEN`).

> Es **100% compatible** con tus columnas actuales (no borra ni mueve columnas; solo agrega al final columnas de control como `Fecha Registro`, `ID Registro`, `Carpeta Documentos`, `Estado Documentos`, `Estado SISPRO`, `Fecha SISPRO` y `Nota SISPRO`).

---

## Paso 1: Pegar el código en tu Apps Script actual

1. Abre tu hoja de Google Sheets de registros.
2. Ve al menú **Extensiones → Apps Script**.
3. Selecciona todo el contenido de `Code.gs` (o `Código.gs`), bórralo y pega el contenido completo del archivo [`Code.gs`](./Code.gs).
4. Guarda los cambios con **Ctrl + S** (o el ícono del disquete).

## Paso 2: Configurar la clave (`API_TOKEN`) y carpeta opcional

En la parte superior de `Code.gs`:

```javascript
var CONFIG = {
  HOJA_POR_DEFECTO: '',
  CARPETA_DRIVE_ID: '',
  API_TOKEN: 'CAMBIA_ESTE_TOKEN'
};
```

- **`API_TOKEN` (obligatorio para la extensión):** reemplaza `'CAMBIA_ESTE_TOKEN'` por una clave secreta larga (por ejemplo, `SisproCuidadores_2026_x8k9m2p5`). Guarda esa misma clave para pegarla en la extensión de Chrome/Edge.
  - *Alternativa más segura:* puedes dejarla en **Configuración del proyecto (ícono de engranaje) → Propiedades del script** con el nombre `API_TOKEN`.
- **`CARPETA_DRIVE_ID` (opcional):** si quieres usar una carpeta específica de Drive, pega su ID (la parte final de la URL `https://drive.google.com/drive/folders/AQUI_ESTA_EL_ID`). Si lo dejas vacío, se crea automáticamente una carpeta llamada `Cuidadores_Documentos`.
- **`HOJA_POR_DEFECTO` (opcional):** si tu archivo tiene varias pestañas, escribe el nombre exacto de la pestaña donde caen los registros. Si lo dejas vacío, usa la primera pestaña.

## Paso 3: Publicar una nueva versión (sin cambiar la URL)

Para que el enlace actual de `index.html` siga funcionando igual sin que tengas que cambiarlo:

1. Arriba a la derecha, haz clic en **Implementar → Administrar implementaciones**.
2. Busca tu implementación activa de tipo **Aplicación web** y haz clic en el ícono del **lápiz (Editar)**.
3. En **Versión**, elige **Nueva versión**.
4. Verifica que siga así:
   - **Ejecutar como:** `Yo`
   - **Quién tiene acceso:** `Cualquier persona`
5. Haz clic en **Implementar**.
   - Si Google pide autorizar permisos de Drive/Sheets, acéptalos.

> Si por algún motivo creas una **Nueva implementación** (en lugar de editar la existente), copia la nueva URL `/exec` y reemplaza el valor de `D.cfg.url` en `index.html`.

## Paso 4: Verificar que quedó funcionando

Abre esta dirección en tu navegador (reemplazando `TU_URL_EXEC` por la URL de tu implementación):

```text
TU_URL_EXEC?action=ping
```

Debes ver una respuesta parecida a:

```json
{"ok":true,"protocol":"v2","version":"2.1","timestamp":"..."}
```

¡Listo! Desde ese momento:
- El formulario `index.html` detecta automáticamente el modo `v2` y sube las respuestas y cada archivo paso a paso.
- La extensión de Chrome/Edge puede conectarse usando la misma URL y tu `API_TOKEN`.
