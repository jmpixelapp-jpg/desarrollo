# RUNTIME-30 — búsqueda morfológica por formas revisadas

**Módulo:** `src/language-morphology.ts` y `src/language-morphology-paradigms.ts`  
**Integración:** `processLanguageDocument(input)`  
**Contrato de datos:** `1.0.0` · **Motor de lookup:** `0.6.0` · **Motor de paradigmas:** `0.3.0`  
**Estado:** lookup revisado y generación productiva acotada por reglas explícitas; no es todavía un analizador morfológico completo.

## Qué ejecuta

La API opcional `approvedMorphologyEntries` recibe formas flexionadas que han sido revisadas y aprobadas para un tag BCP 47 exacto. Para cada token o forma de superficie coincidente devuelve la forma original y su span UTF-16 absoluto, lema, UPOS, rasgos morfológicos, IDs y procedencia del recurso, y estado `analyzed`, `ambiguous` o `unmatched`.

No elige arbitrariamente entre análisis homógrafos. Si una forma tiene lecturas distintas, conserva todos los candidatos. Una forma ausente en el recurso queda sin analizar; no se deduce un lema por semejanza ni se inventa una flexión.

En zh/ja/th/vi el recurso exacto también puede aportar límites de palabras mediante coincidencia máxima de las formas aprobadas. Los fragmentos no cubiertos se conservan como desconocidos; esta ruta no declara una segmentación universal.

## Reglas productivas de afijos revisadas

El paquete opcional `morphology-paradigms` se carga mediante `loadApprovedLanguageMorphologyParadigmsFromPackage` y se conecta con `approvedMorphologyParadigmRules`.

Cada regla declara idioma y variante exactos, UPOS, rasgos FEATS de origen/destino y las cuatro operaciones explícitas de afijos:

- `removePrefix` / `appendPrefix`;
- `removeSuffix` / `appendSuffix`.

Las filas nuevas pueden declarar además el par opcional `sourceLemma` / `replaceStem` para una sustitución irregular de raíz limitada a un solo lexema. Ambos campos deben estar presentes, ser no vacíos y no contener espacios. Cuando se usa el par, `sourceLemma` debe coincidir exactamente —tras NFC— con el lema de la entrada base; `removePrefix` y `removeSuffix` deben estar vacíos. No se permite una sustitución de raíz sin lema fuente, porque generalizaría la forma irregular a otros verbos o nombres que compartan UPOS y rasgos.

Las dos operaciones de prefijo siguen siendo opcionales en las filas antiguas y se interpretan como cadenas vacías para mantener compatibilidad con paquetes suffix-only. Una regla debe cambiar al menos un afijo o reemplazar explícitamente la raíz. El runtime puede ejecutar prefijación, sufijación o ambas operaciones en una derivación, por ejemplo `spielen → gespielt` mediante `ge-` + reemplazo de `-en` por `-t`. También puede ejecutar una sustitución irregular exacta como `go → went`, asociada únicamente a `sourceLemma: "go"` y a los rasgos de origen/destino declarados.

Las reglas flexivas se aplican solo cuando coinciden UPOS, rasgos de origen, lema y variante exacta; la coincidencia de lema es obligatoria cuando existe `sourceLemma`. Se rechazan transformaciones inválidas, sin operación, con prefijos/sufijos solapados o con sustitución irregular incompleta. La salida conserva la forma original, el lema, los rasgos destino y la procedencia de la regla y del recurso, incluidos `sourceLemma` y `replaceStem` cuando corresponden. Las reglas no se encadenan sobre formas que el propio runtime acaba de generar.

**Límites:** este mecanismo ejecuta únicamente reescrituras concatenativas declaradas y sustituciones de raíz aprobadas para lemas concretos. No deduce paradigmas, no genera formas para lemas sin regla y no cubre automáticamente infijos, reduplicación, alternancias internas, morfología templática/no concatenativa, clíticos o composición no declarados. Una regla cargada y ejecutada no certifica la corrección lingüística de su análisis; necesita revisión independiente por variante.

## Contrato mínimo por entrada

Cada fila de `LanguageMorphologyEntry` debe incluir:

- `languageTag` (idioma base) y `variantTag` (variante exacta);
- `surfaceForm`, `lemma`, `upos` y `featureBundle` en sintaxis CoNLL-U FEATS;
- `resourceId` y `resourceSha256`;
- `sourceType`, `sourceReference`, licencia y URL de licencia;
- operaciones permitidas que incluyan `runtime-analysis`;
- aprobación de derechos y evidencia para el texto subyacente;
- estado de revisión aprobado, dos referencias de revisores distintas, evidencia y fecha UTC.

Las entradas de terceros solo se admiten cuando los derechos del dataset, las anotaciones y los textos subyacentes están verificados para uso en runtime. La autorización del propietario no reemplaza licencias ni derechos de terceros. Las entradas propias usan el identificador interno de licencia del proyecto.

Las filas no se pasan manualmente: deben cargarse con `loadApprovedLanguageMorphologyFromPackage`, que valida el manifiesto, el origen propio, la revisión independiente y los bytes reales contra longitud y SHA-256. El motor rechaza arrays construidos a mano o copiados. Los recursos externos necesitan un loader y una autorización separados.

## Estados

- `complete`: todas las unidades léxicas identificadas tienen exactamente un análisis.
- `partial`: hay unidades desconocidas, formas ambiguas o no se pudieron identificar unidades léxicas.
- `unavailable`: no se suministró un recurso aprobado para la variante exacta.
- `rejected`: forma malformada, span inválido, derechos sin aprobación, falta de doble revisión o contrato inválido.

La ausencia de recurso para `en-US`, por ejemplo, no se resuelve usando automáticamente `en-GB`.

## Pruebas y límites de aceptación

La nueva suite `tests/language-morphology.test.mjs` comprueba el recorrido por la API pública para los 30 códigos base, la preservación de spans, rasgos, ambigüedad, formas desconocidas, doble revisión, derechos y variante exacta. Sus textos son fixtures sintéticos de contrato: demuestran la ruta de ejecución, **no** la corrección lingüística de las formas ni aprobación gold. También cubre generación con prefijo, circunfijo alemán, sustitución irregular limitada al lema exacto (`go → went`), alternancia de raíz con diéresis y sufijo (`Maus → Mäuse`), rechazo de `sourceLemma`/`replaceStem` ausentes o vacíos, compatibilidad de filas antiguas suffix-only y rechazo de reglas sin transformación.

El lookup y las reglas de afijos cubren solo los recursos y transformaciones revisados que estén presentes. No infieren paradigmas no declarados, no cubren infijos/reduplicación/morfología templática, clíticos ausentes en el recurso, no ejecutan análisis sintáctico de dependencias, no desambiguan por contexto y no sustituyen la validación independiente por hablantes competentes.
