# Guía de anotación y validación humana — COMPRENSIÓN-30

**Ámbito:** exclusivamente Área 3 / `3/corpus/human/`.  
**Objetivo:** transformar textos humanos de dominio público en un conjunto de evaluación reproducible, sin confundir procedencia del texto, salida del motor y verdad de referencia (*gold*).

## 1. Estados que nunca deben mezclarse

| Estado | Significado | ¿Cuenta como gold? |
|---|---|---|
| `source_candidate` | Fuente localizada; aún no descargada ni revisada | No |
| `human_authored_public_domain` | Texto humano incorporado con procedencia/licencia registrada | No |
| `integrity_audited` | UTF-8, offsets, hashes y metadatos comprobados | No |
| `engine_analyzed` | El motor generó candidatos sobre el texto | No |
| `human_annotated` | Una persona añadió etiquetas | No, por sí solo |
| `human_gold_adjudicated` | Dos anotaciones independientes revisadas y desacuerdos adjudicados | Sí, solo para las unidades aprobadas |

Estado actual: 27 muestras `human_authored_public_domain`, 27 análisis completos ejecutados, **0 unidades gold adjudicadas**.

## 2. Requisitos de fuente y derechos

Antes de admitir una obra:
1. Conservar título, autor, fecha, idioma BCP-47, edición, fuente primaria y URL directa.
2. Conservar la declaración de licencia del archivo y la licencia/estado de la edición/transcripción concreta.
3. No asumir que un catálogo abierto, un PDF gratuito o una página de Wikisource equivale a CC0.
4. No incorporar traducciones modernas protegidas, OCR no verificado ni capas editoriales con licencia incompatible.
5. Mantener la muestra en uso interno de desarrollo/evaluación. Cualquier redistribución requiere revisión legal y territorial separada.
6. Calcular y conservar SHA-256 del archivo exacto incorporado y del texto analizado.

El manifiesto canónico es `manifest.json`; no duplicar ni reconstruir la procedencia en hojas de cálculo paralelas.

## 3. Protocolo de anotación gold

Cada unidad que vaya a evaluarse necesita:

- Dos anotadores independientes, competentes en el idioma/variante exactos y familiarizados con el registro histórico del texto.
- Primera pasada a ciegas: no mostrarles las salidas del motor antes de que completen su anotación inicial.
- Un adjudicador competente para resolver desacuerdos; conservar ambas anotaciones originales y la decisión final.
- Registro del idioma, locale, obra, edición, revisor, versión de guía, fecha, decisión y motivo de incertidumbre.
- Una etiqueta explícita de incertidumbre cuando el texto no permita una decisión. No forzar una identidad, causa, cronología o hablante.

Si no hay dos revisores competentes y adjudicación, el estado permanece `human_annotated` o `pending_review`, nunca `human_gold_adjudicated`.

## 4. Fenómenos que se anotan

Anotar solo lo que el texto respalda, con evidencia exacta:

1. **Menciones y entidades:** spans, identificadores canónicos locales al documento, alias, atributos y posesiones explícitamente atribuidos.
2. **Correferencia e identidad:** antecedente, pronombre, sujeto omitido, referencia ambigua, identidad confirmada, identidad posible o identidad no resuelta.
3. **Proposiciones:** predicado, participantes, polaridad, negación, modalidad, tiempo/aspecto y alcance cuando el texto lo permita.
4. **Acontecimientos:** evento, participantes y roles; separar coaparición de participación semántica.
5. **Temporalidad y causalidad:** antes/después/simultaneidad/duración; causa explícita, causa hipotética, consecuencia o mera sucesión.
6. **Discurso y diálogo:** cita exacta, hablante confirmado, candidato de hablante y hablante no resoluble.
7. **Continuidad:** cambios de estado, conocimiento, recuerdos, relaciones, contradicciones y cambios de posesión a lo largo del documento.

No convertir una hipótesis de superficie en hecho. Mantener por separado `confirmed`, `candidate`, `ambiguous`, `insufficient_evidence` y `rejected` según el esquema de anotación vigente.

## 5. Evidencia y offsets

- El texto fuente es inmutable. No corregir ortografía, normalizar NFC, traducir, transliterar ni retirar signos invisibles en el archivo original.
- Registrar offsets UTF-16 sobre la cadena exacta incorporada, con `start` inclusivo y `end` exclusivo.
- El excerpt debe coincidir exactamente con el snapshot y la revisión del documento.
- Nunca cortar un par sustituto UTF-16 ni separar un grafema o secuencia ortográfica al definir spans.
- Las traducciones o glosas auxiliares van en campos separados; nunca reemplazan la evidencia original.
- Toda decisión de identidad, temporalidad, causalidad o hablante debe poder rastrearse a uno o más spans.

## 6. Tratamiento de controles Unicode

El análisis inicial detectó 320 caracteres de formato invisibles en dos textos:

- Bengalí: 66 U+200C y 18 U+200D.
- Persa: 236 U+200C.

U+200C ZERO WIDTH NON-JOINER y U+200D ZERO WIDTH JOINER son controles de unión que pueden ser ortográficamente necesarios. Unicode documenta que retirarlos puede cambiar la representación o el significado. **No eliminarlos automáticamente ni contarlos como corrupción sin revisión de un hablante competente.** Revisar el contexto y registrar la decisión por aparición o regla ortográfica. Referencias: [Unicode UTS #39](https://www.unicode.org/reports/tr39/tr39-33.html), [Unicode capítulo 9](https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-9/).

## 7. Diseño de evaluación y métricas

- Separar entrenamiento/desarrollo/prueba por obra y, cuando sea posible, por autor; nunca repartir párrafos de una misma obra entre train y test y luego presentar el resultado como generalización.
- Mantener resultados por idioma y locale; no ocultar una lengua con bajo rendimiento detrás de un promedio macro o micro global.
- Para spans: exact match y F1 por límites; para entidades/correferencia: métricas de enlace y clúster apropiadas; para temporalidad, causalidad, negación y hablante: precision/recall/F1 por categoría.
- Medir acuerdo interanotador antes de adjudicar; reportar desacuerdos y cobertura de anotación.
- Reportar tamaño de muestra, número de obras, fuentes, géneros, época y proporción de decisiones ambiguas.
- Comparar conteos brutos del motor solo como diagnóstico de carga/cobertura. No son métricas de exactitud.
- No declarar validación de una variante regional solo porque exista una muestra en otro locale del mismo idioma.

## 8. Umbral interno para declarar cobertura lingüística

Para considerar una lengua suficientemente representada antes de calcular métricas de generalización, objetivo mínimo propuesto:

- Tres obras independientes por idioma.
- Al menos dos fuentes/ediciones y dos géneros cuando la disponibilidad lo permita.
- Dos anotaciones independientes por unidad gold y adjudicación de desacuerdos.
- Un conjunto de prueba retenido por obra, no usado para ajustar reglas.
- Un informe individual por idioma con métricas, intervalos de incertidumbre y ejemplos de errores.

Este umbral es un criterio operativo propuesto para el proyecto; no describe el estado actual. Los 27 textos incorporados son un primer lote de fuentes, no cumplen por sí solos este umbral.

## 9. Reglas para evitar regresiones y confusiones

- `synthetic_test` nunca se mezcla con `human_authored_public_domain`.
- `human_authored_public_domain` nunca se promueve automáticamente a `human_gold_adjudicated`.
- Los conteos de candidatos no se presentan como aciertos.
- Un resultado cero puede significar que faltan anotaciones de entrada; no necesariamente que el motor haya detectado ausencia semántica.
- No retirar ZWNJ/ZWJ ni alterar offsets para “limpiar” datos.
- Toda incorporación o cambio de estado debe actualizar `manifest.json`, este registro, `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md`.
