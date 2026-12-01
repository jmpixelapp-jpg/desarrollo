# DATA-EVAL-30 — Evaluación propia de adquisición con corpus gold 0.1.0

**ID:** `2-DATA-EVAL-30-001`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — medición de extracción antes de interpretación  
**Módulo:** `src/source-acquisition-gold-evaluation.ts`  
**API:** `evaluateSourceAcquisitionGold(input, options?)`  
**Pruebas:** `tests/source-acquisition-gold-evaluation.test.mjs`  
**Versión del paquete:** 0.12.35

## 1. Objetivo

Incorporar un evaluador propio que compare los spans y las etiquetas emitidos por el observador de superficie 0.3.0 con anotaciones gold adjudicadas de un corpus **creado por el proyecto o encargado con cesión de derechos al proyecto**.

El evaluador consume snapshots y anotaciones en memoria. No descarga recursos, no incorpora corpora externos, no crea ejemplos, no traduce, no normaliza el texto, no llama servicios ni instala dependencias. El texto original tampoco se incluye en el informe de métricas.

Su propósito es que Área 2 pueda medir la obtención real por documento, idioma, variante y familia de señales en una partición test independiente, en lugar de considerar que admitir un código o pasar fixtures sintéticas equivale a cobertura lingüística.

## 2. Contrato de entrada

La entrada contiene:
- `projectId` y el conjunto exacto de snapshots de la partición `test`;
- un manifiesto gold versionado con corpus ID/versión, origen propio/encargado, referencias de autoría, cesión de derechos, procedencia y fecha;
- lista de documentos con revisión, idioma base, tag de variante, fuente independiente, género/registro, partición y longitud UTF-16;
- familias evaluadas y una matriz explícita de cobertura para cada par documento test/familia;
- anotaciones gold con ID, documento/revisión, idioma/tag, familia, etiqueta, offsets UTF-16 y fragmento literal;
- revisión aprobada, al menos dos referencias de revisores, fecha, evidencia y referencia de adjudicación.

Se exige un mínimo de tres documentos en el corpus, dos fuentes independientes, dos géneros/registros, al menos un test y documentos no-test. La función recibe exactamente todos los snapshots test; no recibe los textos train/dev. Los tags BCP 47 se validan con un subconjunto sintáctico conservador y su subtag base debe coincidir con el código de idioma. No pretende implementar todo el registro IANA de BCP 47.

Las referencias de autoría, derechos, revisores y adjudicación son **declaraciones verificables por el responsable del proyecto**, pero el evaluador no autentica identidades ni contratos. No se admiten orígenes externos como corpus funcionales.

## 3. Familias actualmente evaluables

| Familia | Etiqueta exacta de predicción |
|---|---|
| `unicode-scalar` | `script:category:valid` o `script:category:malformed` |
| `script-run` | nombre de escritura del tramo |
| `grapheme` | `grapheme` |
| `line` | `line` |
| `paragraph` | `paragraph` |
| `sentence-candidate` | `terminal-punctuation` o `unterminated-tail` |
| `line-break` | `line-break` |
| `blank-line` | `blank-line` |
| `whitespace-gap` | `whitespace-gap` |
| `text-unit` | `kind:basis` del productor de unidades |
| `quote-span` | estilo de delimitador |
| `quote-open` | `style:unclosed-at-end` o `style:open-at-budget` |
| `quote-delimiter` | `role:style` |

Las etiquetas se comparan literalmente. Una etiqueta desconocida o equivocada produce discrepancias, no una corrección silenciosa. Los spans coinciden solo si documento, familia, etiqueta, inicio y final UTF-16 son idénticos. Los offsets del gold deben reproducir exactamente `snapshot.text.slice(start, end)`; no se normalizan espacios, acentos, signos ni caracteres Unicode.

## 4. Partición y adjudicación

La matriz `coverage` debe incluir cada documento test × cada familia declarada. Si el anotador adjudica que no hay señales, tiene que declarar `expectedAnnotationCount: 0` y `reviewedEmpty: true`. La ausencia de una fila nunca se interpreta como ausencia de datos. El número anotado debe coincidir con el recuento de registros.

No se permite mezclar versiones de un documento ni evaluar snapshots ajenos al proyecto, corpus, revisión, idioma o partición. IDs duplicados, spans duplicados, getters, propiedades extra en listas, huecos y metadatos incompletos se rechazan.

## 5. Métricas

Para cada `languageTag × family` se informa separadamente:
- `goldCount` y `predictedCount`;
- verdaderos positivos, falsos positivos y falsos negativos;
- precisión, recobrado y F1;
- documentos evaluados y documentos cuyo productor terminó completo/parcial.

Las coincidencias requieren frontera y etiqueta exactas. Si una familia no tiene positivos gold ni predicciones y el cero está adjudicado, las métricas quedan `null`, no se inventa un 100 %. Si el productor alcanza un presupuesto, la fila y el estado global quedan `partial`.

El informe también contiene las 30 filas base de cobertura: `not-evaluable` cuando no se entregó material test para ese código, `measured` cuando se ejecutó la comparación y `partial` si alguna familia se truncó. Cada variante aparece por separado.

**No se calcula un promedio global de los 30 idiomas**, ni se define un umbral universal. Los umbrales deben acordarse por familia, idioma y variante antes de examinar los resultados. `measured` significa que se ejecutó el cálculo, no que el idioma haya superado la evaluación.

## 6. Seguridad, procedencia y límites

- El informe no contiene texto del manuscrito; solo IDs de corpus/documento, familias, contadores y métricas.
- Se comprueban proyecto, documento, revisión, idioma, variante, longitud UTF-16 y todos los fragmentos anotados.
- No se calcula SHA-256 del documento dentro de Área 2; la verificación criptográfica de archivos pertenece al intake/auditor de Área 1. El responsable debe enlazar el recurso/hash original y preservar esa identidad al proporcionar el snapshot.
- Las referencias de derechos, autoría, independencia y revisión son caller-attested; no se autentican.
- El evaluador mide las cinco capas del observador actual y sus spans asociados. No valida aún información léxica amplia, lemas, POS, morfología, sintaxis, menciones, verbos/eventos, tiempo/espacio ni perspectiva discursiva no implementados como productores de adquisición.
- El subconjunto de tags BCP 47 no equivale a una implementación completa del registro de variantes.
- La operación es una API de medición, no un módulo de interpretación ni una etapa DAG. No cambia el contrato compartido ni acredita ejecución canónica 30/30.

## 7. Pruebas y estado real

Diez grupos de pruebas sintéticas comprueban métricas exactas, códigos base, separación de variantes, gold vacío adjudicado, parcialidad, offsets y excerpt, revisión/adjudicación, revisión documental, matriz exhaustiva y entradas hostiles. Estas pruebas validan el evaluador; **no son corpus reales ni gold lingüístico**.

A la fecha de esta implementación, los 30 manifiestos de Área 1 revisados siguen con `resources: []`. No hay corpus reales propios incorporados que permitan ejecutar este evaluador sobre material auténtico. Por ello:
- G-DATA-30: 0/30 paquetes completos acreditados.
- G-EXTRACT-30: 0/30 idiomas con extracción integral validada.
- Este módulo no cambia ninguna puerta.
- La Fase 2 de interpretación permanece BLOQUEADA.

La siguiente operación real será recibir/crear/encargar corpus propios con derechos, ingresarlos en Área 1, preparar sus snapshots test y gold revisado y ejecutar este evaluador antes de ajustar o ampliar cada extractor.


## Enmienda de validación por variante — DATA-EVAL-30 0.1.0

El validador ahora exige mínimos independientes **por cada tag BCP 47** del corpus: tres documentos, dos fuentes, dos géneros, al menos un test y al menos un documento no-test. Además, cada snapshot test de entrada debe aportar su propio `languageTag`, coincidente con el del manifiesto gold; no se permite medir `es-ES` con un snapshot declarado `es-MX`. El informe mantiene las variantes separadas.

La batería final tiene **12 grupos de prueba sintéticos**: incluye un caso negativo que rechaza el desacuerdo de variante en el snapshot. Esto no cambia el hecho de que aún no hay corpus real y gold para medir.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.
