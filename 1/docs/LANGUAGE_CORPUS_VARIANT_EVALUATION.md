> **AVISO DE VIGENCIA — 2026-12-06:** este evaluador LNG-003G compara evidencia candidata con etiquetas gold existentes; su descripción de revisión humana regional pertenece a un flujo histórico opcional. No es la ruta de aceptación de RUNTIME-30. La evaluación operativa se realiza por IA conforme a [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md); los datos gold humanos no son requisito ni bloqueo.

# Evaluación de evidencia regional contra corpus gold — LNG-003G

**Área propietaria:** 1 · **Dependencia:** LNG-003D + LNG-003F · **Schema de salida:** `1.1.0`.

## Propósito

Conectar el recolector conservador de LNG-003F con el manifiesto de corpus revisado de LNG-003D. El evaluador mide si los marcadores regionales observados aparecen como candidatos cuando el registro del corpus declara una etiqueta regional gold revisada. La evaluación opera solo sobre la partición solicitada y después de verificar longitud UTF-16, longitud UTF-8 y SHA-256 del texto canónico.

## Qué mide

- Recuperación de evidencia gold por variante, agregada y para cada uno de los ocho tags cubiertos: `en-US`, `en-GB`, `pt-BR`, `pt-PT`, `es-ES`, `es-MX`, `zh-Hans` y `zh-Hant`.
- Ejemplos gold recuperados, no recuperados, parciales y no evaluados por separado.
- Marcadores candidatos adicionales dentro de los mismos idiomas gold, sin etiquetarlos como falsos positivos definitivos.
- Ambigüedad cuando el recolector encuentra marcadores de variantes opuestas de una misma lengua.
- Tokens examinados y agotamiento de presupuesto agregado.
- Registros omitidos por pertenecer a variantes que el recolector aún no cubre o por superar sus límites.

La métrica `candidateEvidenceRecall` se calcula solo sobre ejemplos gold completamente examinados. Devuelve `null` cuando no hay ejemplos gold regionales evaluables. Nunca se transforma la falta de etiquetas en recall cero. Una lectura parcial no convierte los marcadores no observados en errores de recuperación.

## Qué no mide ni hace

- No detecta el idioma ni el locale del autor, no asigna variantes y no expone probabilidades, confianza o umbrales.
- No interpreta una coincidencia como voz del narrador: puede proceder de una cita, diálogo, nombre, ejemplo o mención de otra región.
- No mide exactitud de clasificación ni calidad lingüística general.
- No extrapola resultados a tags gold no cubiertos por el recolector.
- No entrena, ajusta ni modifica marcadores.

El idioma sigue siendo `und` en la API de evidencia. Los resultados son métricas de recuperación de candidatos para revisión, no decisiones operativas.

## Contrato y límites

La entrada existente `evaluateLanguageCorpusPartition` acepta `variantLimits.maxAggregateTokens` opcional (default 262.144; máximo 1.048.576). El escaneo por registro conserva el límite del recolector LNG-003F (256 Ki unidades UTF-16 y máximo de tokens por llamada). El presupuesto agregado se reparte en orden del manifiesto. Los registros posteriores a su agotamiento quedan `not-evaluated`; no se descartan silenciosamente.

La respuesta añade `variantAnalysis`, con estado `complete`, `partial` o `not-evaluated`; resumen, métricas por variante y registros resumidos. No incluye texto fuente ni extractos. El estado global pasa a `partial` cuando la evaluación base o la regional queda incompleta.

## Criterio de validación

Las pruebas sintéticas comprueban recuperación, misses, candidatos adicionales, ambigüedad, etiquetas no cubiertas, ausencia de gold, presupuestos, rechazo de entrada, determinismo y no filtración de texto. Esto solo valida el comportamiento técnico del evaluador. La calidad lingüística no se deduce de esta métrica candidata. Para RUNTIME-30, la evaluación funcional se realiza mediante el protocolo interno por IA y se reporta por variante; los resultados de este evaluador no equivalen por sí solos a aceptación.


## Validación integrada LNG-003G — CI #46516144262

- **Commit validado:** `8288e839283a0f8834b3a77f3d92ba1999365e71`.
- **Workflow:** [Cross-area contract integration #46516144262](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46516144262), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **695/695**; Área 2 **587/587**; Área 3 **1033/1033**; integración real **21/21**; fallos **0**.
- **Cobertura nueva:** los ocho escenarios agregados en `tests/language-corpus-evaluation.test.mjs` quedaron incluidos en la suite de Área 1: recuperación positiva, candidato adicional, ambigüedad, gold fuera de cobertura, ausencia de gold, presupuesto agotado, rechazo de límites y determinismo/privacidad.
- **Cierre técnico:** LNG-003G queda **VALIDADA por CI** para evaluar recuperación de evidencia candidata frente a gold regional, con los límites y seis tags documentados. No es detector ni asignador de variantes, no calibra confianza y no acredita calidad lingüística real.
- **Límite del módulo:** LNG-003G no es un detector ni un evaluador completo de calidad lingüística. La aceptación operativa de RUNTIME-30 requiere la evaluación IA de las cinco capas, no este único evaluador.


## Gold mixto con variantes evaluadas y no evaluadas

Un registro multilingüe puede declarar una variante por idioma base. Si algunas variantes gold pertenecen al alcance actual y otras no (por ejemplo `en-GB` + `pt-PT` en un registro con bases `en` y `pt`), el evaluador mide la recuperación de las etiquetas cubiertas sobre el texto completamente examinado y cuenta por separado las no cubiertas. **El registro y la evaluación global quedan en estado `partial`**. Las etiquetas fuera del alcance incrementan `notEvaluatedGoldVariantOccurrences` y nunca `missedGoldVariantOccurrences`.

El manifiesto limita las etiquetas gold a una variante por idioma base en cada registro; no es válida una pareja como `en-GB` + `en-CA` dentro del mismo registro. La regresión usa dos bases distintas para cubrir el caso de gold mixto.

La recuperación por tag cubierto sigue siendo útil, pero debe leerse junto al estado parcial y a los contadores de no evaluados. El número `candidateEvidenceRecall` no representa cobertura total de un gold mixto mientras existan tags no evaluados. Un candidato adicional de la misma lengua se conserva como evidencia adicional y no se etiqueta como falso positivo definitivo.


## Extensión LNG-003G.1 — evaluación gold de forma ortográfica china

El evaluador de corpus ahora reconoce `zh-Hans` y `zh-Hant` como tags cubiertos y los vincula al idioma base `zh`. Una partición puede medir su recuperación por separado sin extrapolar a etiquetas territoriales. El test integrado declara dos registros gold sintéticos, uno simplificado y otro tradicional, y exige recuperación 2/2. El resultado sigue siendo evaluación de candidatos, no detección de locale ni certificación lingüística.


### Integridad de fixture multirregistro — LNG-003G.1b

Cada registro gold del fixture representa un archivo fuente original distinto con digest propio. El manifiesto rechaza reutilizar el mismo `contentSha256` entre documentos diferentes, aunque cada texto canónico tenga su hash correcto. La regresión simplificado/tradicional asigna ahora un SHA-256 de origen independiente a cada documento; no se relaja la validación del manifiesto ni se altera el digest canónico comprobado por el evaluador.
