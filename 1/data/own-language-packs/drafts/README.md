# Borradores lingüísticos no registrados

Este directorio conserva candidatos propios que no forman parte de los paquetes funcionales.

- `lexicon-v0.3.0/registry.json`: índice de 30 borradores con idioma, recuento, byteLength y SHA-256.

El lote contiene 960 propuestas léxicas asistidas por IA (32 por idioma base). Todas siguen pendientes de revisión por hablantes competentes. No son corpus auténticos, literatura humana ni gold. No se importaron diccionarios ni datasets de terceros para redactarlas.

No integrar los archivos en `manifest.resources` hasta que Área 2 acepte recuentos variables/versionados y se haya completado revisión lingüística y de derechos.

Verificación desde `1/`: `npm run verify:lexicon-drafts`. Comprueba archivos, filas, etiquetas, hashes, longitud UTF-8 y que los manifiestos activos conserven 48 filas léxicas por idioma; no aprueba calidad lingüística.
