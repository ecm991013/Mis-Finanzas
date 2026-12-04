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
