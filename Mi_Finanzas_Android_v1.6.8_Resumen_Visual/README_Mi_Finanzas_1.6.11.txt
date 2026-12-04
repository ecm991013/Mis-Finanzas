MI FINANZAS 1.6.11 — PAQUETE DE ARRANQUE CORREGIDO

Esta compilación conserva la versión funcional 1.6.11 y corrige el arranque del modal de Nuevo movimiento.

CAMBIO TÉCNICO
- El modal inicia con el atributo HTML hidden y aria-hidden=true.
- app.js gestiona su visibilidad mediante setMovementModalVisible().
- El CSS #modal[hidden] prevalece sobre el display:flex!important del modal.
- Se actualizó el nombre de caché del Service Worker para que PWA descargue estos recursos.

ESTRUCTURA
- Publicación Render Static Site: Root Directory = Mi_Finanzas_Android_v1.6.8_Resumen_Visual; Publish Directory = www; Build Command vacío.
- Android: sustituir solo www en el proyecto Capacitor existente y ejecutar npx cap sync android. Conservar android/, applicationId y la clave de firma.

NOTA
El repositorio debe mostrar APP_VERSION = 1.6.11 en www/app.js y el atributo hidden en el div #modal de www/index.html.


COPIAS DE SEGURIDAD (añadidas sobre la base estable 1.6.11)
- En Ajustes encontrarás Exportar copia e Importar copia.
- El respaldo JSON incluye movimientos, presupuestos y ajustes (saldo inicial, categorías y apariencia).
- Importar valida el archivo, pide confirmación y reemplaza los datos locales; no combina registros.
- Mantén una copia adicional del archivo JSON en Drive, OneDrive o un computador.
- En Android, vuelve a ejecutar: npx cap sync android y genera un APK firmado con la misma clave.

FUNCION NUEVA: EXPORTAR E IMPORTAR DATOS
En Ajustes > Copias de seguridad:
1. En el dispositivo de origen, pulsa Exportar copia y guarda/compártela como archivo .json.
2. Transfiere ese archivo al dispositivo nuevo (Drive, correo, cable, etc.).
3. Instala Mi Finanzas, abre Ajustes > Copias de seguridad > Importar copia y selecciona el JSON.
4. Revisa la cantidad de movimientos y confirma. La app se recarga con los datos restaurados.

La copia contiene movimientos, presupuestos por mes, saldo inicial, mes de inicio, categorías y ajustes de apariencia.
La importación reemplaza los datos locales existentes; no los combina. Haz una copia de respaldo antes de restaurar sobre un dispositivo que ya tenga datos.
En Android, la copia se abre mediante el menú Compartir para guardarla en Archivos/Drive; se conserva la extensión .json.

Actualización de interfaz: la sección Copias de seguridad se muestra al principio de Ajustes. Se eliminó la etiqueta de versión del resumen Movimiento del mes. La versión 1.6.11 se conserva como metadato interno de los respaldos.

Para actualizar: reemplaza la carpeta www en el proyecto Capacitor, conserva android y ejecuta npx cap sync android. Para Render, conserva la ruta existente y publica los cambios.

Ajuste 1.6.11: el formulario usa el panel interno como contenedor de scroll al abrir el teclado. La sección Copias de seguridad está al final de Ajustes.
