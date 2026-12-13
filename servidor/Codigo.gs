/**
 * Escáner de campo — servidor (Google Apps Script)
 * Recibe los PDF de la app, los guarda en una carpeta de tu Drive
 * y anota cada uno en la pestaña «PDF» de esta hoja.
 *
 * Instalación: pega este código en Extensiones → Apps Script, guarda,
 * ejecuta la función «setup» una vez y publica como Aplicación web.
 */

const NOMBRE_CARPETA = 'Escáner de campo — PDF';
const ENCABEZADOS = ['id', 'nombre', 'páginas', 'tamaño (MB)', 'tipo de imagen', 'escaneado en el teléfono', 'subido a Drive', 'enlace', 'id del archivo'];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const hoja = hojaPdf_();
  const props = PropertiesService.getScriptProperties();
  let clave = props.getProperty('CLAVE');
  if (!clave) {
    clave = Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
    props.setProperty('CLAVE', clave);
  }
  carpeta_();
  const hc = ss.getSheetByName('Clave') || ss.insertSheet('Clave');
  hc.getRange('A1:B1').setValues([['Clave de la app', clave]]);
  hc.getRange('A2').setValue('Escribe esta clave en la app, en Ajustes. No la compartas.');
  hc.getRange('B1').setFontWeight('bold').setFontSize(14);
  ss.setActiveSheet(hoja);
  Logger.log('Listo. Clave de la app: ' + clave + ' · Carpeta: ' + carpeta_().getUrl());
}

function hojaPdf_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName('PDF');
  if (!h) {
    h = ss.insertSheet('PDF', 0);
  }
  if (h.getLastRow() === 0) {
    h.appendRow(ENCABEZADOS);
    h.setFrozenRows(1);
    h.getRange(1, 1, 1, ENCABEZADOS.length).setFontWeight('bold');
  }
  return h;
}

function carpeta_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('CARPETA');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  }
  const f = DriveApp.createFolder(NOMBRE_CARPETA);
  props.setProperty('CARPETA', f.getId());
  return f;
}

function salida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return salida_({ ok: true, app: 'escaner-de-campo' });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
    if (!clave) return salida_({ ok: false, error: 'Falta ejecutar setup en Apps Script.' });
    if (String(d.clave || '').toUpperCase() !== clave) return salida_({ ok: false, error: 'clave' });

    if (d.accion === 'ping') return salida_({ ok: true });

    if (d.accion === 'subir') {
      if (!d.id || !d.datos) return salida_({ ok: false, error: 'Faltan datos del PDF.' });
      const lock = LockService.getScriptLock();
      lock.waitLock(30000);
      try {
        const hoja = hojaPdf_();
        const n = hoja.getLastRow() - 1;
        if (n > 0) {
          const ids = hoja.getRange(2, 1, n, 1).getValues().map(r => String(r[0]));
          const i = ids.indexOf(String(d.id));
          if (i >= 0) return salida_({ ok: true, repetido: true, url: hoja.getRange(i + 2, 8).getValue() });
        }
        const nombre = String(d.nombre || 'Escaneo').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 100);
        const blob = Utilities.newBlob(Utilities.base64Decode(d.datos), 'application/pdf', nombre + '.pdf');
        const archivo = carpeta_().createFile(blob);
        hoja.appendRow([
          String(d.id), nombre, Number(d.paginas) || '', Math.round((Number(d.bytes) || blob.getBytes().length) / 10485.76) / 100,
          { color: 'Color', gris: 'Gris', bn: 'Blanco y negro' }[d.modo] || '', String(d.creado || ''), new Date(), archivo.getUrl(), archivo.getId()
        ]);
        return salida_({ ok: true, url: archivo.getUrl() });
      } finally {
        lock.releaseLock();
      }
    }
    return salida_({ ok: false, error: 'Acción desconocida.' });
  } catch (err) {
    return salida_({ ok: false, error: String(err && err.message || err) });
  }
}
