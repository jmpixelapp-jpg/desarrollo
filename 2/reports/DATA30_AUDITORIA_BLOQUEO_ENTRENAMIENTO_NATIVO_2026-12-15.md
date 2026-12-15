# DATA-30 — auditoría del bloqueo de entrenamiento externo y separación del motor propio

**Fecha:** 2026-12-15  
**Ámbito:** exclusivamente `2/`  
**Base auditada:** `main` en `7177ee4ab9fa378e341016c82d105368e7677d75`  
**Rama de esta auditoría:** `data30/audit-native-training-boundary-20261215`

## Resultado verificable de la ejecución más reciente inspeccionada

Workflow [DATA-30 fresh Tatoeba CC0 neural training #49623602045](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49623602045), commit ejecutado `6f0ee21de18017c1d3b0257787180081bba41d0b`, rama colaborativa `data30/repair-neural-subword-ci-20261215`:

| Paso | Resultado |
|---|---|
| Verificación de política y pruebas Tatoeba | success |
| Descarga oficial CC0 y preparación train-only Tatoeba | success |
| Adquisición de páginas Wikisource fijadas | success |
| Conversión de páginas al contrato de entrenamiento | failure |
| Entrenamiento autoregresivo | skipped |
| Verificación de consumo y evaluación held-out | skipped |
| Limpieza de staging privado | success |

**Conclusión:** esta ejecución no produjo entrenamiento multifuente ni muestras consumidas por el optimizador. La adquisición correcta no se contabiliza como entrenamiento.

## Causa arquitectónica confirmada en el código de Área 2

El paso fallido ejecuta `2/scripts/build-wikisource-neural-training-package.mjs`. El archivo declara explícitamente que el puente de transferencia de texto externo de DATA-30 a COMPRENSIÓN-30 está deshabilitado y que sus funciones lanzan un error. Por tanto, la ejecución intenta atravesar un adaptador que, por política, rechaza la operación.

No se debe reactivar ese puente ni hacer depender el motor de DATA-30 de COMPRENSIÓN-30 para resolver el bloqueo. El camino correcto es una ruta de ingesta y entrenamiento propiedad de Área 2, con contrato y validación propios, sin importar módulos de `3/`.

El workflow que invoca el adaptador reside en `.github/workflows/area2-external-corpus-intake.yml`, fuera de `2/`; no se modificó porque el alcance de esta intervención es exclusivamente la carpeta `2/`. Tampoco se modificó la rama colaborativa de la ejecución fallida.

## Evidencia previa que sí acredita entrenamiento

La ejecución [DATA-30 multifuente #49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300) terminó correctamente y su recibo registra:

- 102.146 documentos en el feed agregado, que no equivalen a muestras consumidas.
- 12.162 muestras Tatoeba consumidas.
- 376 ejemplos neuronales derivados de Wikisource.
- Evaluación retenida en 30 idiomas y 97 tags.
- 3,0053625491 bits por byte y perplejidad 31,9804883511.

El informe advierte que la cifra de bits/byte no es una comparación causal controlada y que la cobertura de evaluación 30/97 no implica cobertura de entrenamiento equivalente.

El baseline independiente del motor propio de DATA-30 está documentado por separado: 1.940 escritos originales asistidos por IA; 1.164 documentos train, 194 validation y 582 test; Transformer subword experimental con 1.200 muestras y una época; 6,4225 bits por byte y perplejidad 623,2556. Sus checkpoints temporales se eliminaron al terminar la prueba. No es una demostración de comprensión ni una mejora frente al entrenamiento multifuente.

## Estado de CI de integración observado

En ejecuciones recientes de PR, los jobs de integración de Área 2 y contrato transversal finalizaron correctamente:

- [Cross-area contract integration #49625579969](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49625579969): success.
- [Area 2-3 narrative integration #49625579951](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49625579951): success.
- [COMPRENSIÓN-30 neural multitask training #49625579963](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49625579963): success en su propio pipeline; no es evidencia de entrenamiento DATA-30.

Estas ejecuciones verifican build, suites y contratos; no sustituyen el recibo de entrenamiento externo.

## Siguiente trabajo de máximo impacto dentro de 2/

1. Incorporar un adaptador DATA-30 nativo que lea directamente los registros Wikisource preparados en staging privado, sin construir un paquete para Área 3.
2. Validar por documento: dataset/release, licencia de obra y transcripción, evidencia de revisión asistida por IA, edición, pageId, revisionId, tag exacto, URL HTTPS, hash SHA-256 y partición train-only.
3. Deduplicar por texto normalizado y hash contra las fuentes ya admitidas; rechazar solapamiento con calibration/held-out.
4. Alimentar un optimizador propiedad de Área 2 y emitir recibos por fuente × idioma × variante que distingan preparado, admitido y consumido.
5. Evaluar antes/después sobre el mismo holdout reservado, con tokenizador, arquitectura, semilla y presupuesto fijados; publicar métricas macro y por los 30 idiomas/97 tags.
6. Mantener textos y checkpoints fuera del repositorio público; publicar únicamente agregados y evidencia de integridad.

## Decisión

DATA-30 sigue abierto. El código de adquisición Tatoeba/Wikisource y el entrenamiento multifuente previo aportan evidencia real, pero la ejecución #49623602045 no entrenó. El próximo avance aceptable es un entrenamiento nativo de Área 2 con recibo de consumo y comparación reproducible, no otro conteo de páginas descargadas.
