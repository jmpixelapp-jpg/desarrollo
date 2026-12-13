# DATA-30: corrección de snapshot Tatoeba CC0 para adquisición fresca — 2026-12-13

## Bloqueo detectado

En el run 49093612714, la etapa de adquisición Tatoeba CC0 terminó en fallo. La inspección del workflow y del registro de fuentes mostró que se invocaba `--dataset-version 2026-12-08`, identificador que ya tenía un `lastImport` histórico. Esa ruta obliga a reconstruir exactamente el snapshot del 5 de diciembre mediante tamaño/hash históricos. El export oficial actual no debe presentarse como ese snapshot antiguo.

El fallo ocurrió antes de aceptar una nueva captura Tatoeba. No se cuentan documentos ni muestras de ese intento como adquisición o entrenamiento.

## Corrección implementada

Commits:
- `afc106c12ebd17d0cc75eb0220e089a03a25fafc`: cambia la captura de Tatoeba a una versión de recuperación nueva, `2026-12-13`, y sustituye el conteo/hash histórico codificado por verificaciones del recibo de la captura actual.
- `2d1eb5fd7814428d1ed18bd79f431c226d0f846d`: alinea las rutas privadas de los archivos preparados y del recibo con la versión nueva; el control del informe de entrenamiento valida cantidades positivas, licencia CC0, versión y hash SHA-256 calculado, sin atribuirle al export actual los bytes del snapshot anterior.

La lógica de importación mantiene las defensas del script: URL HTTPS del host oficial, export CC0 dedicado, UTF-8 estricto, hash SHA-256, registros válidos, mapeo a los 30 idiomas admitidos, exclusión de texto con posibles datos personales directos, almacenamiento privado y uso exclusivo para entrenamiento. El entrenador comprueba que el recibo y cada registro preparado concuerdan con la versión, licencia, hash de texto y origen.

No se rebajó la verificación de derechos ni se permitió sustituir el archivo CC0 por el export general con atribución.

## Nueva ejecución

El commit `2d1eb5fd7814428d1ed18bd79f431c226d0f846d` activó el run:
- [49093949600 — COMPRENSIÓN-30 Wikisource rights gate and neural training](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49093949600)

Estado al redactar: pendiente de iniciar. No se afirma todavía que la captura fresca haya terminado ni que el entrenador haya consumido los datos.

## Criterios posteriores

La adquisición solo se contará si el nuevo run acredita documentos CC0 positivos, idiomas reales, hash SHA-256, ausencia de audio/identificadores/demografía y recibo privado válido. El aprendizaje solo se contará cuando el informe posterior demuestre muestras Tatoeba efectivamente consumidas, muestras IndicCorpV2 consumidas en bn/hi/ta/ur, techo externo v1.5 de 64 por idioma, calibración completa 30/97 y held-out independiente.

La prueba DATA-30 smoke separada sigue siendo DATA-77-only; no se confundirá con este entrenamiento externo.

## Alcance

Los cambios de código de esta tanda se limitan al workflow de entrenamiento y a este informe dentro de `2/`. No se modificaron carpetas 1 ni 3.
