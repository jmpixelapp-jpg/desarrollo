# DATA-30 — admisión MOT v1.11 resistente por idioma

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación y suites de código/integración aprobadas en CI; adquisición MOT con la nueva ruta y consumo por el optimizador todavía pendientes.

## Evidencia que motivó el cambio

En la ejecución externa de GitHub Actions [#49113325515](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49113325515), el entrenamiento consumió fuentes Tatoeba CC0, Wikisource e IndicCorpV2, pero MOT v1.11 terminó con:

- `motTrainingStatus=skipped-optional-source-gate`
- `motTrainingFailureClass=unsafe-archive-or-layout`
- `motTrainingDocuments=0`

La ejecución continuó correctamente con las demás fuentes; por tanto, los datos MOT no se cuentan como adquiridos ni como usados por el optimizador. El recibo no identificaba qué asset ni qué etapa falló. No había evidencia para determinar si falló la descarga, el listado TAR, la extracción, la búsqueda de artículos o la validación del contenido.

## Cambio implementado

1. Primero se descargan secuencialmente los nueve archivos y se comprueba el tamaño y SHA-256 contra los pins inmutables del registro. No se extrae ningún archivo hasta que los nueve recibos de integridad hayan pasado; si falla uno, se bloquea la fuente MOT completa y se conserva el diagnóstico saneado. Esta compuerta global mantiene la regla de derechos del registro.
2. Solo después del preflight global de hashes, cada uno de los nueve assets se audita estructural y lingüísticamente por separado. Un fallo de TAR, extracción, estructura o contenido deja un diagnóstico agregado para ese idioma, sin detener los otros idiomas que superen las compuertas posteriores.
3. La etapa queda clasificada mediante códigos constantes: descarga, staging privado, listado/estructura TAR, extracción, descubrimiento de artículos o validación de artículos. Los errores originales se conservan solo como causa interna; los recibos no exponen rutas privadas, nombres internos de miembros, URL de artículos ni texto fuente.
4. Si una inspección falla después de haber leído algunos artículos, se descartan todos los candidatos parciales de ese idioma. No se permite que texto de un asset fallido llegue al alimentador.
5. La selección train-only exige al menos 32 documentos únicos por idioma después del filtro de calidad del corpus MOT y vuelve a aplicar el mismo mínimo tras deduplicar y excluir solapamientos con el train del proyecto y otras fuentes. Si un idioma no alcanza el mínimo en cualquiera de las dos etapas, solo ese asset se excluye; los demás idiomas válidos pueden continuar. Si ninguno queda apto, el informe conserva los nueve hashes verificados, recuentos de auditoría y motivos por idioma aunque no se admita texto MOT.
6. El índice para el optimizador exige simultáneamente los nueve recibos globales verificados y un subconjunto de assets cuya SHA-256 vuelve a coincidir con su recibo global, tamaño, tag y licencia. No se debilita ningún control de derechos o integridad.
7. El recibo distingue `verifiedArchiveAssets` (los nueve archivos cuya integridad global se verificó), `auditedAssets` (los assets cuya inspección de estructura y contenido terminó) y `assets` (los idiomas que alcanzaron el mínimo y pueden entrar al entrenamiento). Publica `failedAssets` con etapa, idioma y clase de fallo. El entrenador registra los tres recuentos y verifica que los documentos y el índice de hashes correspondan exactamente a los idiomas admitidos.

## Validación CI completada

Workflow [Area 2-3 narrative integration — run #49224376890](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49224376890), ejecutado sobre el código de esta rama:

| Comprobación | Resultado |
|---|---:|
| Type-check/build de Carpeta 2 | Correcto |
| Auditoría de unión de corpus | Correcta |
| Type-check/build de Carpeta 3 | Correcto |
| Suite de Carpeta 2 | **1.531/1.531**, 0 fallos |
| Suite de Carpeta 3 | **3.066/3.066**, 0 fallos |
| Integración real 2→3 | **19/19**, 0 fallos |
| Resultado del workflow | `success` |

Esta ejecución valida la implementación, la selección por idioma, la integridad de recibos y la compatibilidad de integración. No ejecutó la descarga de los nueve archivos MOT ni demuestra todavía que sus documentos hayan llegado al optimizador.

## Pruebas añadidas

- Verificación obligatoria de los nueve SHA-256 globales antes de admitir cualquier subconjunto de idioma.
- Admisión de subconjuntos de assets solo cuando sus hashes coinciden con el preflight completo e inmutable.
- Clasificación de fallos de adquisición sin filtrar rutas o texto privado.
- Selección por idioma con mínimo de 32 documentos tanto antes como después de deduplicar contra las otras fuentes; un idioma por debajo del umbral queda excluido sin eliminar los idiomas con 32 o más.
- Conservación de recuentos de preflight, auditoría y exclusiones cuando ningún idioma pasa el umbral final.
- Rechazo de recuentos de documentos inválidos.

Comando local previsto:

```bash
node --test 2/tests/audit-mot-v1-11-public-corpus.test.mjs
```

**Límite de validación:** la suite automatizada de código e integración ya pasó. La ejecución externa nueva del flujo Tatoeba/Wikisource/IndicCorpV2/MOT sigue pendiente en GitHub Actions. El smoke DATA-77 por sí solo no ejercita la adquisición MOT. Solo se contabilizarán documentos MOT y se medirá impacto cuando el recibo del flujo externo confirme los nueve SHA-256 globales, los documentos admitidos por idioma, muestras MOT positivas en el optimizador y resultados held-out comparables.

## Qué no se declara

- No se declara que MOT haya sido descargado por este cambio.
- No se cuentan los assets auditados como documentos entrenados.
- No se infieren variantes regionales a partir del idioma base MOT.
- No se declara mejora de bits/byte, pérdida ni generación hasta tener un recibo de optimizador y una evaluación retenida comparable.
- No se modifica el corpus propio, los conjuntos de evaluación ni la política de licencias.


## Recibo de consumo efectivo por optimizador

El entrenador emite ahora `motOptimizerConsumption`: concilia los contadores de fuente y los contadores por locale de los tres optimizadores (LM autoregresivo de caracteres, BPE-MLP y BPE-Transformer). El recibo separa muestras por modelo y por cada idioma MOT admitido, informa idiomas sin muestras y solo marca `consumedByEveryModel=true` cuando todos los idiomas admitidos llegaron a los tres optimizadores. Si hay documentos MOT admitidos pero falta consumo en cualquier par idioma/modelo, el entrenamiento falla en cerrado. El recibo también rechaza cualquier muestra atribuida a un idioma no incluido en la lista de assets admitidos, y comprueba que el número de idiomas del ledger coincide con el número de idiomas admitidos por la auditoría. Un recuento de documentos preparados nunca se interpreta como muestra entrenada.

La política de adquisición MOT sigue siendo tolerante a fallos cuando es automática: una fuente externa opcional puede quedar excluida y el resto del corpus autorizado puede entrenarse. En ese caso el nuevo recibo lo muestra explícitamente como no consumido; no se eleva el estado a entrenamiento MOT exitoso.


## Reconciliación integral de muestras del optimizador

El recibo MOT valida además que la suma de muestras de todas las fuentes declaradas coincida con `training.samples`, y que cada contador de fuente coincida con la suma de su ledger `samplesByLocaleAndSource`. No basta con que el total MOT sea positivo: cada idioma admitido debe tener muestras positivas en cada uno de los tres optimizadores, ningún idioma no admitido puede aportar muestras MOT y el número de idiomas conciliados debe coincidir con el número de idiomas admitidos. Cuando MOT no se solicita o no admite ningún documento, el recibo registra `not-requested-no-admitted-documents` en lugar de clasificarlo como un fallo de consumo.

Se añadieron regresiones para la fuente opcional no solicitada y para discrepancias entre totales por fuente y ledgers por locale.


## Ablación controlada de la contribución MOT

Cuando MOT aporta documentos train-only, el entrenador crea un control adicional del LM autoregresivo de caracteres: conserva exactamente los hiperparámetros seleccionados y el mismo test retenido, pero retira exclusivamente los documentos MOT. Publica pérdida y bits por byte globales, macro por idioma y por variante, deltas por cada idioma MOT admitido y el balance de variantes mejoradas/regresadas. El control debe mantener cobertura 30/97 y evaluar el mismo número de muestras.

Esta ablación mide la contribución de MOT al LM autoregresivo de caracteres; no atribuye textos MOT a variantes regionales ni afirma que el BPE-MLP o el BPE-Transformer hayan obtenido la misma mejora. Para esos dos optimizadores se conserva la verificación separada de consumo efectivo por fuente e idioma. La comparación held-out es exclusivamente de medición, nunca de selección de hiperparámetros ni de elegibilidad de producción.


## Cobertura de adquisición que llega al LM de caracteres

- El paquete Wikisource se admite en el entrenador solo si los documentos train-only cubren los 30 idiomas base del catálogo; cada etiqueta Wikisource debe ser exactamente su idioma base, sin inferir una variante regional.
- Se publican los documentos Tatoeba y Wikisource por idioma base, y el número de idiomas distintos del paquete Wikisource.
- El LM autoregresivo de caracteres ahora genera el mismo recibo de consumo por fuente/locale que BPE-MLP y BPE-Transformer. Las sumas por fuente y locale deben conciliar con el total de muestras del optimizador; cada par fuente/idioma presente en el lote debe aportar muestras positivas.
