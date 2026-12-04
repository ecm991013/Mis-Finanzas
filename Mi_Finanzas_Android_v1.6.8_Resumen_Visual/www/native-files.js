import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { LocalNotifications } from '@capacitor/local-notifications';

let notificationPermission = 'prompt';

async function ensureNotificationPermission() {
  try {
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
    notificationPermission = permission.display;
    return notificationPermission === 'granted';
  } catch (error) {
    console.warn('[Mi Finanzas] Notificaciones no disponibles:', error);
    return false;
  }
}

async function notify(title, body, id = Math.floor(Date.now() / 1000)) {
  const allowed = notificationPermission === 'granted' || await ensureNotificationPermission();
  if (!allowed) return false;
  try {
    await LocalNotifications.schedule({ notifications: [{
      title,
      body,
      id: Math.abs(Number(id)) % 2147483000,
      schedule: { at: new Date(Date.now() + 500) },
      extra: { app: 'Mi Finanzas' }
    }] });
    return true;
  } catch (error) {
    console.warn('[Mi Finanzas] No se pudo mostrar la notificación:', error);
    return false;
  }
}

function cleanFilename(filename) {
  const safe = String(filename || 'Mi_Finanzas_Exportacion').replace(/[\\/:*?"<>|]/g, '_');
  return safe.toLowerCase().endsWith('.pdf') || safe.toLowerCase().endsWith('.xlsx') ? safe : `${safe}.pdf`;
}

async function writeFileWithFallback(base64, filename) {
  const path = `Mi Finanzas/${filename}`;
  try {
    const result = await Filesystem.writeFile({
      path,
      data: base64,
      directory: Directory.Documents,
      recursive: true
    });
    return { ...result, location: 'Documentos/Mi Finanzas', persistent: true };
  } catch (documentsError) {
    console.warn('[Mi Finanzas] No se pudo guardar en Documentos; se usará Caché para compartir:', documentsError);
    const result = await Filesystem.writeFile({
      path: filename,
      data: base64,
      directory: Directory.Cache,
      recursive: true
    });
    return { ...result, location: 'archivo temporal para compartir', persistent: false };
  }
}

async function shareSavedFile(saved, filename, mimeType, label) {
  const common = {
    title: `${label} de Mi Finanzas`,
    text: `${label} generado por Mi Finanzas: ${filename}`,
    dialogTitle: `Guardar o compartir ${label}`
  };
  // files indica al sistema que debe compartir el archivo adjunto y conservar su tipo MIME.
  try {
    await Share.share({ ...common, files: [saved.uri] });
    return true;
  } catch (fileShareError) {
    console.warn('[Mi Finanzas] El envío como archivo no funcionó; se probará con URI:', fileShareError);
    try {
      await Share.share({ ...common, url: saved.uri });
      return true;
    } catch (uriShareError) {
      console.warn('[Mi Finanzas] No se pudo abrir el menú Compartir:', uriShareError);
      if (!saved.persistent) {
        throw new Error('El documento se generó, pero Android no pudo abrir el menú para guardarlo. Vuelve a exportar y acepta la opción Compartir.');
      }
      return false;
    }
  }
}

async function saveAndShareFile(base64, filename, mimeType, label = 'Archivo') {
  if (!base64 || typeof base64 !== 'string') throw new Error('No se recibieron datos válidos para guardar el archivo.');
  const safeName = cleanFilename(filename);
  const saved = await writeFileWithFallback(base64, safeName);
  const shared = await shareSavedFile(saved, safeName, mimeType, label);
  const message = saved.persistent
    ? `${safeName} guardado en Documentos/Mi Finanzas.`
    : `${safeName} se abrió para compartir. Elige Archivos o Drive para guardarlo.`;
  await notify(`${label} listo`, message, Math.floor(Date.now() / 1000));
  return {
    uri: saved.uri,
    location: saved.location,
    persistent: saved.persistent,
    shared,
    filename: safeName,
    mimeType
  };
}

window.MiFinanzasNative = {
  async notify(title, body, id) {
    return notify(title, body, id);
  },
  async saveAndShareFile(base64, filename, mimeType, label) {
    return saveAndShareFile(base64, filename, mimeType, label || 'Archivo');
  },
  async saveAndSharePdf(base64, filename) {
    return saveAndShareFile(base64, filename, 'application/pdf', 'PDF');
  }
};
