# DATA-210 — respetar licencias de transcripción por página y limitar solicitudes Wikisource

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — adquisición externa Wikisource  
**Estado:** corrección, pruebas y ajuste de workflow añadidos; CI pendiente.

## Incidencias observadas

La ejecución `48097523299` del workflow de seed falló durante la adquisición:
- Wikisource devolvió HTTP 429 en solicitudes repetidas.
- La página italiana *I promessi sposi (1840)* declaró CC BY-SA 3.0 en sus metadatos Dublin Core específicos, mientras que el endpoint REST genérico devolvió CC BY-SA 4.0 como licencia por defecto del wiki.
- El script de seed solo aceptaba la licencia genérica REST y rechazó la revisión aunque el manifiesto ya conservaba la licencia específica y su evidencia HTTPS.

## Correcciones

1. El seed admite una licencia de transcripción declarada por página cuando coincide exactamente con `expectedTranscriptionLicenseId` y hay una URL HTTPS de evidencia. Conserva además `siteDefaultLicenseId` y `licenseEvidenceKind` para no confundir la licencia por defecto del sitio con la declaración de la página.
2. Las páginas sin declaración específica siguen exigiendo coincidencia exacta entre licencia REST y pin.
3. El downloader añade una pausa configurable de 3 segundos entre solicitudes; las pruebas inyectan un reloj simulado para no ralentizar CI.
4. `curl` amplía el intervalo de reintento a 8 segundos y permite hasta 180 segundos de reintentos.
5. El workflow de seed deja de ejecutarse automáticamente en cada push del manifiesto. Permanece disponible mediante `workflow_dispatch`; el workflow integrado COMPRENSIÓN-30 sigue siendo el camino automático de adquisición + entrenamiento.

## Privacidad y derechos

No se relaja el gate de dominio público/CC0 de la obra ni el gate de licencia exacta de la transcripción. Se mantienen pins de page ID y revision ID, descarga privada, publicación de agregados y eliminación de texto privado al terminar.

## Pruebas

- Licencia REST CC BY-SA 4.0 normal.
- Licencia específica de página CC BY-SA 3.0 con REST default CC BY-SA 4.0.
- Rechazo de evidencia HTTP no segura.
- Rechazo de cambio de revision ID/licencia.
- Verificación de pausa entre solicitudes sin temporizadores reales.
