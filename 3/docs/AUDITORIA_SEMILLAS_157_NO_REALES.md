# Auditoría de los paquetes seed originales — 30 idiomas / 97 variantes

**Fecha de auditoría:** 2026-11-30  
**Ámbito:** exclusivamente `3/data/corpus-original-seed-30/`.

## Resultado

Se inspeccionaron cuatro JSONL: `corpus.jsonl` (30), `expansion-60.jsonl` (60), `regional-expansion-20.jsonl` (20) y `regional-expansion-47.jsonl` (47). Total: **157 registros**, 30 códigos base y 97 etiquetas de variante únicas representadas.

Los 157 registros declaran origen compuesto para el proyecto, autoría del asistente, estado `ORIGINAL_AUTHORED_UNREVIEWED`, no traducción de otra semilla, `thirdPartySource: false` y `countsTowardVerifiedRealWorldCorpus: false`. Los manifiestos declaran contribución verificada al corpus real igual a cero. El manifiesto inicial fija SHA-256 para `corpus.jsonl`; no se extrapola a los demás archivos.

## Clasificación

**Los 157 registros NO son datos reales obtenidos del mundo real.** Son textos originales compuestos para el proyecto por el asistente. No son documentos empíricos recibidos de autores humanos ni publicaciones auténticas; no son corpus gold y no acreditan autenticidad dialectal. Se conservan como material interno de desarrollo, pero no cuentan para documentos auténticos, fuentes/titulares independientes, géneros empíricos, particiones ni gold humano.

## Cobertura aparente frente a acreditada

- Muestras internas compuestas: 157.
- Etiquetas de variante representadas por muestras compuestas: 97/97.
- Variantes con datos auténticos recibidos y aceptados: 0/97.
- Idiomas con corpus empírico completo acreditado: 0/30.
- Variantes READY_OFFLINE: 0/97.

Una etiqueta BCP 47 en una muestra compuesta solo expresa el perfil previsto; no certifica que un hablante competente haya producido o validado esa variedad.

## Próximo paso y bloqueo

El brief de encargo y el tablero de recepción están preparados. La adquisición requiere originales creados por el equipo o encargados específicamente con derechos expresos, recepción privada autorizada, revisión de privacidad/derechos, procesamiento de Área 1 y revisión lingüística independiente. La evidencia disponible no muestra creadores identificados, encargos acordados ni archivos humanos recibidos. No se inventan contactos, documentos, hashes, licencias o revisiones. No se incorpora material de corpus de terceros ni software funcional de terceros.

## Validación

Se añade una prueba automatizada para proteger esta clasificación y verificar recuentos/variantes. No se ejecutó en esta sesión remota; tampoco se declaran ejecutados typecheck, build ni suite completa.
