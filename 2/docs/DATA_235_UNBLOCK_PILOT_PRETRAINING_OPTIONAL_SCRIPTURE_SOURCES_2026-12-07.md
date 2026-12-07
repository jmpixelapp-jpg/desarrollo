# DATA-235 — Desbloqueo del preentrenamiento piloto sin esperar corpus suplementarios

Fecha: 2026-12-07  
Rama: `work/data30-neural-engine-main-20261206`

## Hallazgo

La ejecución del workflow de preentrenamiento mixto estaba detenida en la fase de preparación porque su barrera de entrada exigía siete adquisiciones completas, incluidas las dos colecciones bíblicas. Sin embargo, el constructor `2/scripts/build-data30-mixed-nine-task-dataset.mjs` ya implementa explícitamente ambas colecciones como entradas opcionales: `bibleArg` y `midvashArg` aceptan `-` y solo se ingieren cuando se proporciona un directorio.

Esto convertía dos corpus suplementarios en bloqueantes innecesarios para el piloto.

## Corrección aplicada

- La barrera inicial espera ahora cinco fuentes principales: UN, Wikidata, Wikidata Lexemes, etiquetas exactas Wikidata y Tatoeba CC0.
- PleIAs continúa como fuente opcional, condicionada a que el escaneo encuentre un shard elegible y verificable.
- Los corpus bíblicos PD/CC0 siguen teniendo workflows de adquisición propios y no se descartan; dejan de bloquear el primer piloto.
- El constructor recibe `-` para los dos argumentos bíblicos cuando el piloto se ejecuta sin ellos.
- Se mantienen intactas las validaciones de derechos, procedencia, hashes, particiones y presencia de las nueve tareas.

## Evidencia

- Workflow corregido: commit `1634da923e6a7cb7bf127e0f7e9e3fb9b1416278`.
- El constructor admite ambas fuentes opcionales y mantiene obligatorias las fuentes principales UD/UN/Wikidata/Lexemes.
- La última validación estricta antes de esta modificación terminó SUCCESS. La validación de este cambio y la ejecución de entrenamiento deben confirmarse en los nuevos workflows; no se consideran aprobadas por anticipado.

## Límites importantes

Este cambio solo elimina una dependencia suplementaria innecesaria. No crea datos que falten, no garantiza que las fuentes pendientes ya estén disponibles y no convierte los ejemplos machine-derived en anotaciones expertas. El piloto seguirá etiquetado como experimental y no equivale a cobertura 30/30 ni a competencia demostrada.

## Próximos pasos

1. Verificar que el push activa el nuevo workflow y que se asigna un runner.
2. Confirmar la disponibilidad y los artifacts de las cinco fuentes principales.
3. Auditar el dataset de nueve tareas y ejecutar el piloto.
4. Conservar la adquisición bíblica como suplemento paralelo y añadirla en una ejecución posterior si resulta útil.
5. Inspeccionar checkpoint, métricas retenidas, cobertura por idioma y errores por clase.
