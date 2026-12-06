> **DIRECTIVA VIGENTE — 2026-12-06:** la evaluación operativa de RUNTIME-30 la realiza el asistente mediante IA; no se exige validación humana externa. Las menciones de este documento a revisión por hablantes, adjudicación humana o gold independiente son límites/historial de evidencia, no puertas de aceptación. Seguir [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). No ampliar las fuentes autorizadas por la política de corpus.

# RUNTIME-30 — búsqueda morfológica por formas revisadas

**Módulo:** `src/language-morphology.ts` y `src/language-morphology-paradigms.ts`  
**Integración:** `processLanguageDocument(input)`  
**Contrato de datos:** `1.0.0` · **Motor de lookup:** `0.8.0` · **Motor de paradigmas:** `0.4.0`  
**Estado:** lookup revisado y generación productiva acotada por reglas explícitas; no es todavía un analizador morfológico completo.

## Qué ejecuta

La API opcional `approvedMorphologyEntries` recibe formas flexionadas que han sido revisadas y aprobadas para un tag BCP 47 exacto. Para cada token o forma de superficie coincidente devuelve la forma original y su span UTF-16 absoluto, lema, UPOS, rasgos morfológicos, IDs y procedencia del recurso, y estado `analyzed`, `ambiguous` o `unmatched`.

No elige arbitrariamente entre análisis homógrafos. Si una forma tiene lecturas distintas, conserva todos los candidatos. Una forma ausente en el recurso queda sin analizar; no se deduce un lema por semejanza ni se inventa una flexión.

En zh/ja/th/vi el recurso exacto también puede aportar límites de palabras mediante coincidencia máxima de las formas aprobadas. Los fragmentos no cubiertos se conservan como desconocidos; esta ruta no declara una segmentación universal.

## Reglas morfológicas revisadas: afijos y raíz-plantilla

El paquete opcional `morphology-paradigms` se carga mediante `loadApprovedLanguageMorphologyParadigmsFromPackage` y se conecta con `approvedMorphologyParadigmRules`.

Cada regla declara idioma y variante exactos, UPOS, rasgos FEATS de origen/destino y las cuatro operaciones explícitas de afijos:

- `removePrefix` / `appendPrefix`;
- `removeSuffix` / `appendSuffix`.

Las filas nuevas pueden declarar además el par opcional `sourceLemma` / `replaceStem` para una sustitución irregular de raíz limitada a un solo lexema. Ambos campos deben estar presentes, ser no vacíos y no contener espacios. Cuando se usa el par, `sourceLemma` debe coincidir exactamente —tras NFC— con el lema de la entrada base; `removePrefix` y `removeSuffix` deben estar vacíos. No se permite una sustitución de raíz sin lema fuente, porque generalizaría la forma irregular a otros verbos o nombres que compartan UPOS y rasgos.

También pueden declarar `radicalTemplate`, una secuencia explícita que inserta radicales de la forma base mediante marcadores `{1}` a `{5}`. Los marcadores se sustituyen por clusters de grafema Unicode del lema, no por offsets de unidades UTF-16. La primera aparición de los marcadores debe seguir el orden contiguo `{1}`, `{2}`, etc.; se permiten repeticiones posteriores para patrones con radical duplicado. Cada plantilla requiere entre 2 y 5 radicales, no admite marcadores incompletos ni una identidad sin cambio. Por ejemplo, la raíz árabe `كتب` con `{1}َ{2}َ{3}َ` genera la forma vocalizada `كَتَبَ`; la plantilla `{1}َ{2}َّ{3}َ` representa el patrón de segunda forma `دَرَّسَ` desde `درس`.

Una plantilla de raíz se aplica solo cuando el lema base tiene exactamente el número de clusters que declara. No puede combinarse con `sourceLemma`/`replaceStem` ni con eliminación de prefijos/sufijos; sí puede combinarse con prefijos o sufijos añadidos. El motor no extrae raíces de palabras flexionadas, no elige automáticamente un patrón, no infiere clases derivativas ni genera un paradigma completo a partir de una muestra.

Las dos operaciones de prefijo siguen siendo opcionales en las filas antiguas y se interpretan como cadenas vacías para mantener compatibilidad con paquetes suffix-only. Una regla debe cambiar al menos un afijo o reemplazar explícitamente la raíz. El runtime puede ejecutar prefijación, sufijación o ambas operaciones en una derivación, por ejemplo `spielen → gespielt` mediante `ge-` + reemplazo de `-en` por `-t`. También puede ejecutar una sustitución irregular exacta como `go → went`, asociada únicamente a `sourceLemma: "go"` y a los rasgos de origen/destino declarados.

Las reglas flexivas se aplican solo cuando coinciden UPOS, rasgos de origen, lema y variante exacta; la coincidencia de lema es obligatoria cuando existe `sourceLemma`. Se rechazan transformaciones inválidas, sin operación, con prefijos/sufijos solapados o con sustitución irregular incompleta. La salida conserva la forma original, el lema, los rasgos destino y la procedencia de la regla y del recurso, incluidos `sourceLemma` y `replaceStem` cuando corresponden. Las reglas no se encadenan sobre formas que el propio runtime acaba de generar.

**Límites:** este mecanismo ejecuta únicamente afijos declarados, sustituciones de raíz aprobadas para lemas concretos y plantillas de raíz explícitas de 2 a 5 grafemas. No extrae raíces de superficies, no selecciona patrones y no construye automáticamente paradigmas completos. Siguen fuera las reglas no declaradas, infijos, reduplicación, clíticos y composiciones no representadas. Una regla cargada y ejecutada no certifica la corrección lingüística de su análisis; necesita revisión independiente por variante.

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


## Segmentación automática de tokens — motor 0.8.0

Cuando `analyzeLanguageMorphology` recibe un bloque de texto sin el campo opcional `tokens`, el motor segmenta automáticamente las secuencias Unicode de letras, marcas y números para los idiomas con separación por espacios. Conserva apóstrofos y guiones internos cuando están entre unidades léxicas, y produce spans UTF-16 absolutos antes del lookup de formas revisadas y de las reglas de paradigma. El llamador puede seguir suministrando tokens explícitos cuando su segmentación sea más adecuada.

Para zh/ja/th/vi se conserva la ruta de segmentación por diccionario y coincidencia máxima de entradas aprobadas; no se sustituye por segmentación ingenua basada en espacios. La tokenización automática no crea lemas, UPOS, rasgos, raíces ni formas flexionadas. Una palabra no cubierta sigue como `unmatched`; los números pueden separarse por puntuación (por ejemplo, la puntuación decimal no se interpreta como parte de una única forma).

La regresión `morphology automatically tokenizes Unicode words when callers omit token spans` valida tokens con diacríticos/offsets, puntuación inicial, apóstrofos internos y offsets absolutos. Otra regresión recorre los **30 idiomas base** y comprueba 26 rutas de tokenización automática y las cuatro rutas de segmentación por diccionario (zh/ja/th/vi), con offsets de fuente conservados. Sigue siendo una mejora de segmentación previa al lookup, no un analizador morfológico abierto.

## Estados

- `complete`: todas las unidades léxicas identificadas tienen exactamente un análisis.
- `partial`: hay unidades desconocidas, formas ambiguas o no se pudieron identificar unidades léxicas.
- `unavailable`: no se suministró un recurso aprobado para la variante exacta.
- `rejected`: forma malformada, span inválido, derechos sin aprobación, falta de doble revisión o contrato inválido.

La ausencia de recurso para `en-US`, por ejemplo, no se resuelve usando automáticamente `en-GB`.

## Pruebas y límites de aceptación

La nueva suite `tests/language-morphology.test.mjs` comprueba el recorrido por la API pública para los 30 códigos base, la preservación de spans, rasgos, ambigüedad, formas desconocidas, doble revisión, derechos y variante exacta. Sus textos son fixtures sintéticos de contrato: demuestran la ruta de ejecución, **no** la corrección lingüística de las formas ni aprobación gold. También cubre generación con prefijo, circunfijo alemán, sustitución irregular limitada al lema exacto (`go → went`), alternancia de raíz con diéresis y sufijo (`Maus → Mäuse`), plantillas árabes para raíces trilíteras (`كتب → كَتَبَ`), patrones con radical duplicado (`درس → دَرَّسَ`) y raíces cuadrilíteras (`دحرج → دَحْرَجَ`) con offsets UTF-16 exactos, rechazo de plantillas mal formadas y raíces de tamaño incompatible, rechazo de `sourceLemma`/`replaceStem` ausentes o vacíos, compatibilidad de filas antiguas suffix-only y rechazo de reglas sin transformación.

El lookup y las reglas de afijos cubren solo los recursos y transformaciones revisados que estén presentes. No infieren paradigmas no declarados, no cubren infijos/reduplicación/morfología templática, clíticos ausentes en el recurso, no ejecutan análisis sintáctico de dependencias, no desambiguan por contexto y no sustituyen la validación independiente por hablantes competentes.
