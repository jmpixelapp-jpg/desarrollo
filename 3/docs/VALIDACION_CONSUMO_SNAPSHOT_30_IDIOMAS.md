# Validación del consumidor documental para 30 idiomas

**Área:** 3 — análisis literario  
**Prioridad:** Fase A (obtención/preservación), nunca interpretación  
**Fecha:** 2026-11-30  
**Alcance:** aceptación y preservación de snapshots canónicos ya producidos por Área 1/2.

## Hallazgo que bloqueaba el consumo

Antes de este cambio, `src/contracts.ts` limitaba `EngineLanguage` a `es | pt | en | und`, y `src/literary-document-resolver.ts` repetía esa allowlist. Aunque Área 1 ya tiene un catálogo declarativo de 30 códigos base, el consumidor de Área 3 rechazaba 27 de ellos antes de cualquier auditoría. Esto impedía completar un recorrido real 1→2→3 con esos idiomas.

## Cambio aplicado en Área 3

- Se amplió el tipo local `EngineLanguage` a los 30 códigos base oficiales y `und`.
- El resolver valida contra el mismo conjunto de 31 valores; no aplica fallback silencioso.
- Se añadió `tests/multilingual-document-snapshot.test.mjs` con una muestra textual por cada código base.
- Las pruebas comprueban que el código declarado se conserva y que el texto permanece idéntico en la cadena JS recibida.
- Se añadió un caso multiescritura con caracteres suplementarios, emoji ZWJ, marcas combinantes y escrituras RTL/LTR, comprobando longitud UTF-16 y cortes `slice`.
- Se comprueba que códigos ajenos, `mul` y tags regionales/script no admitidos por el campo base se rechazan; no se reducen automáticamente a un código base.

## Resultado y límites

**Cerrado en Área 3:** el consumidor ya no bloquea los 30 códigos base al resolver snapshots y tiene pruebas automatizadas de preservación textual para un fixture de cada código.

**No cerrado:** esto NO demuestra que Área 1 haya extraído correctamente los datos de los 30 idiomas desde archivos reales. Los fixtures empiezan en el límite del snapshot; no ejercitan decodificación binaria, OCR, detección de idioma, detección de variante, segmentación primaria, extracción de páginas ni cobertura de formatos.

Según la matriz de Área 1 revisada en este trabajo:
- LNG-001: catálogo de 30 códigos base y tags curados implementado; catálogo no equivale a detección ni soporte de ingesta.
- LANG-02: detección de idioma/variante/mezcla y abstención sigue pendiente.
- El perfil de escritura LNG-007 reconoce escrituras, pero devuelve `und`; no identifica idioma.
- LNG-008/LNG-009 se describen como parciales y limitados a los modelos documentales indicados en la matriz; no acreditan cobertura general de formatos ni los 30 idiomas.

La matriz y CI de Área 1 son la autoridad para el estado real de adquisición; Área 3 no debe cambiar esos estados ni declarar 30/30 por sus propios fixtures de consumo.

## Bloqueo contractual pendiente

El contrato compartido v1.0.0 y los contratos locales de Áreas 1 y 2 todavía declaran `EngineLanguage = "es" | "pt" | "en" | "und"`. Área 3 amplió solo su consumidor local, de forma compatible hacia atrás, para no rechazar datos. Hace falta una propuesta coordinada de versión contractual que:
1. amplíe el enum a los 30 códigos base y `und`;
2. decida cómo conservar variante BCP 47/script (por ejemplo, `languageTag` separado del código base);
3. mantenga explícito `und` y `mul` sin inferencias ni fallback;
4. actualice las tres copias del contrato y los productores/consumidores en un cambio coordinado.

No se modifica unilateralmente el contrato común ni archivos fuera de `3/`.

## Validación ejecutada

- Cambio de código y pruebas añadido a la suite `npm test` de Área 3 (el script incluye `tests/*.test.mjs`).
- En este entorno no se ejecutó localmente Node/npm ni typecheck/build.
- La ejecución de CI posterior a este commit debe confirmar typecheck, build y la suite completa; registrar su número y resultado en esta ficha y en la bitácora.
- Hasta esa confirmación, la prueba se considera **añadida, pendiente de ejecución CI**, no aprobada.

## Próximo trabajo prioritario

1. Confirmar CI de Área 3 para este cambio.
2. Preparar y documentar la propuesta de contrato multilingüe coordinado dentro de Área 3.
3. Seguir auditando la matriz de Área 1 para encontrar la primera capacidad real de adquisición pendiente por idioma/formato; escalarla mediante una propuesta concreta sin modificar Área 1.
4. Añadir fixtures E2E que empiecen en lectores reales de Área 1 para cada idioma y formato, no solo snapshots simulados.

## Actualización de CI y corrección de regresiones — 2026-12-01

La primera ejecución de Área 3 confirmó que el typecheck detectaba dos mapas tipados como `Record<EngineLanguage, ...>` que solo tenían reglas específicas para cuatro valores. Se corrigió haciendo esos mapas parciales y usando abstención explícita cuando no existe regla para el idioma. El mapa de atribuciones de diálogo también quedó parcial.

Una ejecución posterior pasó typecheck/build, pero detectó que un test antiguo esperaba que `fr` fuese inválido. La expectativa se actualizó a `xx`, porque francés ahora forma parte del catálogo admitido. Se añadieron además pruebas de smoke para que el analizador acepte los 30 códigos sin atribuirle reglas gramaticales específicas que no están implementadas.

**Estado:** corrección aplicada; la ejecución de CI del commit más reciente debe confirmarse antes de marcar la suite como aprobada. La validación de smoke no mide calidad lingüística ni equivale a interpretación correcta.

## E2E de adquisición TXT con bytes reales — 2026-12-01

Se añadió `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs`. Para cada uno de los 30 códigos utiliza una muestra en UTF-8 real y ejecuta:
1. `readTextDocument` de Área 1 desde `Uint8Array`;
2. `segmentTextDocument` y `buildCanonicalTextDocumentModel`;
3. comprobación de reconstrucción exacta y cero unidades UTF-16 sin cubrir;
4. conversión byte↔UTF-16 al final del documento;
5. paso del texto canónico al resolver real de snapshots de Área 3.

Incluye además una prueba mixta con emoji no-BMP, secuencia ZWJ, marca combinante, tamil, tailandés, árabe, hebreo y Han.

**Alcance:** evidencia de adquisición TXT UTF-8 con idioma suministrado por el fixture. No valida detección automática de idioma/variante, OCR, PDF/DOCX/EPUB, segmentación lingüística específica ni formatos/codificaciones alternativos. La prueba E2E está añadida pero aún no ejecutada: el workflow global actual se detiene antes de los tests porque Área 2 no compila (`2/src/narrative-graph-envelope.ts:717`, incompatibilidad `readonly JsonValue[]`/ `JsonValue`). No atribuir este bloqueo a Área 3 ni declarar la prueba aprobada hasta que se ejecute.

## Confirmación posterior de CI — 2026-12-01

La CI local de Área 3 volvió a pasar en el snapshot documental que incluye la matriz de 30 idiomas: workflow #46545117664, **SUCCESS**, typecheck/build correctos, **1082/1082** pruebas aprobadas y 0 fallidas. La prueba anidada de adquisición real `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs` no forma parte de esa suite local.

El workflow Área 2→3 #46545123501 sigue fallando antes de ejecutar pruebas por el mismo error externo en `2/src/narrative-graph-envelope.ts:717` (`readonly JsonValue[]` no asignable a `JsonValue`). Por ello, la nueva E2E de adquisición TXT sigue pendiente de ejecución.

## CI de documentación y cambios finales — 2026-12-01

Workflow Área 3 #46545401672: **SUCCESS**, typecheck/build correctos, **1082/1082** pruebas, 0 fallidas. Este run incluye la corrección de texto de la aserción y la documentación del bloqueo UTF-32.

Workflow Área 2→3 #46545401537: **FAILURE** antes de ejecutar las suites por el TS2322 en `2/src/narrative-graph-envelope.ts:717`. La E2E real de adquisición TXT permanece sin ejecutar hasta resolver ese bloqueo.

## Corrección de alcance y estado — 2026-12-01

**Esta nota sustituye cualquier afirmación anterior de que existe una E2E real Área 1→Área 3 ejecutable.** La prueba `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs` importaba `../../../1/dist/index.js`, lo que viola el contrato de desarrollo independiente (no importar código de otra carpeta). Se eliminó para no consolidar ese acoplamiento.

Se amplió `tests/multilingual-document-snapshot.test.mjs` con una prueba de ida/vuelta JSON de un DTO serializable de upstream que comprueba conservación literal, longitud UTF-16 y offsets de una secuencia combinante/emoji. Es una **prueba de contrato del consumidor con fixture**, no prueba el lector, decodificador, segmentador ni modelo canónico de Área 1.

Por tanto:
- Los 30 idiomas están cubiertos por fixtures del consumidor Área 3, no por pruebas ejecutadas del lector real.
- LANG-01 no se marca validado para ninguno de los 30 a partir de estas pruebas.
- La integración real 1→3 queda pendiente de un fixture serializado producido por Área 1 y compartido mediante contrato, o de una orquestación de integración aprobada que no importe código fuente/artefactos privados entre carpetas.
- El workflow 2→3 más reciente #46545636433 completó typecheck/build, suite Área 3 e integración 2→3; falló únicamente la suite unitaria de Área 2 por una aserción de versión obsoleta (`expected 0.12.26; actual 0.12.27` en `2/tests/domain-extraction-audit-adapter.test.mjs:200`). El antiguo bloqueo TS2322 no aparece en esta ejecución y no debe seguir describiéndose como bloqueo actual sin nueva evidencia.

## CI verificada del snapshot — 2026-12-01 (commit `ce7065ce5c8dd09b3b2fafc054cfe947e7da771d`)

- Área 3 #46545993745: **SUCCESS**, typecheck correcto, **1083/1083** pruebas aprobadas.
- Integración 2→3 #46545993509: typecheck/build de ambas áreas correctos; suite Área 3 correcta; prueba real 2→3 correcta. El workflow termina FAILURE porque la suite unitaria de Área 2 tiene 1 fallo: `2/tests/domain-extraction-audit-adapter.test.mjs:200`, espera versión `0.12.26` pero el código entrega `0.12.27`.
- Integración global 1→2→3 #46545993566: typecheck/build de las tres áreas correctos; Área 1 aprobó su suite; Área 3 aprobó su suite; las pruebas reales de integración cruzada pasaron. El workflow termina FAILURE por el mismo test de Área 2.
- La prueba de snapshot serializado añadida a Área 3 está incluida en las 1083 aprobadas.
- La prueba acoplada a `1/dist` ya no existe.

**Lectura correcta:** el consumidor Área 3 y los puentes de integración actuales funcionan en este snapshot; la suite unitaria de Área 2 conserva un fallo de expectativa de versión. La adquisición real de Área 1 para los 30 idiomas no queda validada por la suite de Área 3.

## E2E con escritos originales de DATA-30 — 2026-12-02

La auditoría de main encontró un corpus de desarrollo sustancialmente ampliado en Área 2: AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS, registro schema 1.0.0, con **1.940 escritos únicos**, 20 por cada uno de los **97 tags** (600 documentos de tags base y 1.340 de variantes regionales). El registro declara explícitamente assistant-generated-original-project-writing, humanAuthored:false, goldStatus:not-gold y gateEffect:none. Es material original del proyecto útil para integración y regresión, no corpus humano adjudicado ni evidencia de Puerta A superada.

Se añadió tests/integration/areas-1-2-3.corpus-preservation.integration.test.mjs. La prueba lee los shards declarados por el registro, selecciona un escrito base de cada uno de los 30 idiomas y ejecuta el recorrido real:

1. Bytes UTF-8 → readTextDocument y segmentTextDocument de Área 1.
2. buildCanonicalTextDocumentModel v1.0.0, exigiendo reconstrucción exacta y cero unidades sin cubrir.
3. adaptCanonicalTextDocument de Área 2.
4. resolveLiteraryDocumentSnapshots de Área 3, verificando proyecto, documento, revisión, código base, texto literal y longitud UTF-16.

La prueba también comprueba que las muestras conservan su clasificación de origen asistido por IA y not-gold; no promueve sus contenidos a evidencia humana. Commit de prueba: 680577e166f0b7d8ee78d34fcc413ec726d99ffb.

**Límites que permanecen:** esta integración consume un documento por cada código base (30/30), no certifica los 20 documentos de cada tag ni ejecuta los 67 tags regionales a través de Área 3. El snapshot local de Área 3 conserva un código base, no un languageTag BCP 47; no se debe descartar ni fingir la identidad regional. La prueba cubre TXT UTF-8 con idioma base suministrado, no detección automática, segmentación lingüística validada, formatos adicionales ni otras codificaciones. La evidencia de corpus del proyecto sigue separada de la revisión de derechos/procedencia y del gold humano. **Puerta A continúa ABIERTA; Fase B continúa BLOQUEADA.** CI de este nuevo test pendiente de ejecución sobre el HEAD que lo incorpora.
## Auditoría de los 97 tags DATA-30 sin colapsar variantes — 2026-12-02

Se amplió la prueba de integración de corpus para leer los 15 shards declarados por el registro DATA-30 y auditar el inventario completo antes de seleccionar fixtures para Área 3. La regresión exige 1.940 IDs documentales únicos, 97 tags, veinte escritos por tag, 600 documentos de tags base y 1.340 de 67 tags regionales. También comprueba la clasificación de procedencia asistida por IA, `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, la etiqueta de escritura y la dirección declaradas por cada registro.

El recorrido Área 1→2→3 sigue limitado deliberadamente a un documento por cada uno de los 30 tags base. Ningún registro regional se convierte silenciosamente en un idioma base. Esta auditoría demuestra integridad estructural del inventario del proyecto, no corrección lingüística, autenticidad humana, derechos de terceros ni interpretación validada.

**Contrato regional pendiente:** Área 2 documenta que los tags regionales/script se conservan en metadatos de ingesta, mientras el `DocumentSnapshot` consumido por Área 3 solo expone `language` como código base. El modelo canónico v1.0.0 tampoco declara por sí mismo idioma o tag. Área 3 no debe fabricar `languageTag` a partir de `baseLanguage`, `scriptTag` o heurísticas. Para que las variantes regionales recorran el consumidor sin pérdida se necesita un campo/tag versionado en el DTO upstream y su adaptación explícita; esa modificación pertenece al contrato productor y no se implementa fuera de `3/`.

Prueba ampliada: `tests/integration/areas-1-2-3.corpus-preservation.integration.test.mjs`. Commit: `2112d15df8e18bb1410308addbf5feda58c5f0c3`. CI pendiente para este HEAD. Puerta A ABIERTA; Fase B BLOQUEADA.
### Conciliación contra el registro oficial de alcance 30/97

La prueba ahora lee también `2/data/source-corpus-intake/target-registry.json` y exige que el conjunto exacto de 97 `variantTag` presentes en los escritos coincida con los 97 tags objetivo, sin duplicados, y que cada tag apunte al `baseLanguage` declarado por ese registro. Esto detecta tags ausentes, extras o asignados al idioma base incorrecto; no equivale a validación lingüística de cada variante.

Commit de esta ampliación: `59a80fc1ca23795e1a86a11fa1c76f14c962c382`. Pendiente de CI.
## Semántica de formas con prefijo compartido en el escáner verbal — 2026-12-03

Se aclaró el comportamiento real del barrido regex: el lookahead conserva coincidencias que comienzan en posiciones solapadas diferentes; cuando varias entradas de la misma clase comienzan exactamente en la misma posición, el orden descendente por longitud hace que se emita solo la forma más larga. Esto evita fragmentar formas flexionadas incluidas junto a formas más cortas (por ejemplo, `es`/`estar`, `fue`/`fueron`), pero no equivale a desambiguación morfológica ni contextual.

Se añadieron regresiones para la selección de formas españolas con prefijo compartido y para dos coincidencias adyacentes chinas en posiciones distintas (`去去`). El comportamiento conserva offsets y evidencia literal. Commits: comentario `851822a4c09a0c04f6e710dd4fef14d408e43305`; pruebas `2b1505bc8a975b6194c2ba0d713f4af2407b2edc`. CI pendiente.
## Límite de acumulación de candidatos verbales — 2026-12-03

El escáner verbal ahora limita cada análisis a 100.000 candidatos acumulados, además del límite de entrada de 2.000.000 unidades UTF-16. El control se aplica durante cada barrido por clase gramatical, antes de continuar acumulando coincidencias excesivas; al superar el umbral se lanza `RangeError` en lugar de construir una salida potencialmente desproporcionada. Se añadió una regresión con 100.001 coincidencias chinas contiguas.

Este límite protege recursos y no es un umbral lingüístico ni un recorte silencioso: el análisis falla explícitamente si lo supera. Los límites y la semántica superficial del escáner siguen documentados. Commits: implementación `b2b57b8eba6d585bab1790b7bd702ee6f23f1f16`; prueba `1c5ab00f722149a42ab38da734505a205935b44c`. CI pendiente.
## Límite de fragmentos contextuales del escáner verbal — 2026-12-03

Se detectó que el límite de 100.000 candidatos no acotaba por sí solo la memoria de los fragmentos contextuales: una coincidencia podía copiar una oración de hasta el tamaño completo del snapshot. Ahora cada `contextEvidence` se limita a 512 unidades UTF-16 alrededor de la forma candidata. El nuevo campo `contextEvidenceTruncated` indica si el contexto de oración fue recortado. La evidencia exacta de la forma (`evidence`) permanece sin recortes y los offsets del contexto se ajustan para no partir pares sustitutos.

Se añadieron regresiones con 20.000 coincidencias en una secuencia sin puntuación y con caracteres suplementarios Unicode alrededor de una forma inglesa. Las pruebas exigen que el fragmento contextual sea acotado, contenga la evidencia exacta y pueda reconstruirse desde el snapshot. Este límite es de recursos; no cambia la detección superficial ni aporta desambiguación gramatical. Commits: implementación `a992328fbb707bf24877e95f990b2377225b2d9e`; pruebas `476de5efd6187936f1af6998ec20ca920626112f`. CI pendiente.
### Corrección de límites UTF-16 en el recorte contextual

En la revisión del recorte se endureció un detalle: ajustar una frontera para evitar dividir un par sustituto podía aumentar el fragmento por encima de 512 unidades. La implementación ahora desplaza las fronteras hacia dentro cuando hace falta y vuelve a comprobar el máximo después del ajuste. Así mantiene simultáneamente el límite estricto y la integridad de pares sustitutos. Commit correctivo: `1fc6f9a27f68870e656b18561bba0e40a75e7128`.