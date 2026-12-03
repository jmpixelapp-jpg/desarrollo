# Perfiles runtime lingüísticos — LNG-002

**Área propietaria:** 1 — ingesta y comprensión estructural  
**Módulo:** `src/language-runtime-profile.ts`  
**API pública:** `listLanguageRuntimeProfiles()`, `resolveLanguageRuntimeProfile(input)`  
**Versión del perfil:** `1.3.0` · **Cantidad:** 30 perfiles  
**Estado:** manifiesto declarativo; no equivale a soporte lingüístico operativo.

## Propósito

Mantener una ficha runtime serializable, inmutable y versionada para cada idioma base del catálogo LNG-001. El perfil consolida las políticas que hoy se pueden afirmar y enumera explícitamente las capacidades ausentes. No detecta idioma a partir del texto, no añade gramática y no inicia OCR, traducción ni análisis narrativo.

## Fuente única de identidad

Los 30 perfiles se generan desde `LANGUAGE_CATALOG`; no mantienen un segundo catálogo de idiomas. Cada ficha hereda etiqueta base, nombre español/nativo, variantes aceptadas, scripts y dirección predeterminada. Al resolver una variante, el resultado conserva `requestedTag` y `canonicalTag`, e informa `isVariant`; el perfil compartido sigue siendo el de la lengua base hasta que exista evidencia para reglas específicas de variante.

Los estados especiales `und` y `mul`, idiomas no catalogados, variantes no admitidas y formas no soportadas no crean perfiles artificiales: devuelven `not-resolved` con el diagnóstico de LNG-001.

## Campos del perfil

| Campo | Qué declara | Lo que no promete |
|---|---|---|
| `normalization` | Fuente inmutable; proyecciones NFC/NFD reversibles y módulos de mapa UTF-16/auditoría de grafemas | Reglas locale o normalización del manuscrito |
| `segmentation.structuralBlocks` | Segmentación documental genérica TXT/Markdown | Palabras, oraciones, cláusulas o diálogo |
| `segmentation.words` | Candidatos ortográficos propios en 26 idiomas; zh/ja/th/vi conservan texto como `other` y declaran `partial` sin léxico propio aprobado | Límites léxicos CJK/Thai validados sin diccionario, morfología ni lematización |
| `segmentation.sentences` | Candidatos de puntuación propios en los 30 idiomas | Reglas de oración gold o revisión nativa independiente |
| `segmentation.requiredValidation` | Requisitos pendientes de cada familia de escritura, incluidos CJK/Thai, mezcla de scripts y bidi | Un segmentador ya disponible |
| `punctuation` | Preservación literal sin sustitución | Corrección o adaptación tipográfica por idioma |
| `transliteration` | Estado no implementado y ausencia de esquemas registrados | Conversión reversible de nombres o texto |
| `typography` | Scripts/dirección referenciales; métricas de fuentes delegadas al host | Line breaking validado ni reconstrucción visual bidi |
| `resources` | Ausencia actual de recursos y política de checksum/licencia futura | Diccionarios, modelos o dependencias instaladas |
| `readiness` | `technical-candidate-runtime-unvalidated` | Detección automática, comprensión, morfología/sintaxis o soporte lingüístico gold validado |

## Inmutabilidad y serialización

Los perfiles, arrays y objetos anidados se congelan al construirse. La API retorna la misma instancia de perfil base para una variante conocida, sin exponer mapas runtime como parte del contrato.

La validación de serialización inspecciona los valores reales y no busca subcadenas en el JSON: nombres de campos como `offsetMapModule` son texto legítimo y no indican una instancia runtime de `Map`. La prueba recorre recursivamente el árbol, admite únicamente valores JSON planos, rechaza `Map`, `Set`, `Date`, `RegExp`, `undefined`, funciones, símbolos, bigint, prototipos ajenos al objeto plano y números no finitos; verifica además determinismo y round-trip por `JSON.parse`.

## Límites obligatorios

- La lista de scripts y la dirección son metadatos de catálogo, no clasificación demostrada de cada segmento.
- La segmentación estructural de bloques no es segmentación lingüística.
- El backend lingüístico de la API es `project-owned`; no delega palabra/grafema/oración en `Intl.Segmenter`, ICU o CLDR. Sin léxico propio revisado, zh/ja/th/vi devuelven `partial` y conservan corridas desconocidas como `other`.
- La detección automática de idioma/variante y las reglas específicas de variantes siguen pendientes; la API exige que el consumidor declare el locale o las franjas.
- La cobertura debe medirse por idioma, variante, escritura, operación y formato; no inferirse del número de perfiles.
- Ningún recurso podrá registrarse sin fuente, versión, checksum, licencia, cobertura y pruebas.
- Las mejoras de contrato común requieren coordinación; este documento describe el perfil 1.3.0; el esquema de respuesta serializable permanece en el contrato 1.0.0.

## Pruebas y estado de validación

La suite `tests/language-runtime-profile.test.mjs` contiene 16 pruebas. Tras corregir un falso positivo de regex y dos incidencias de sintaxis en ediciones generadas, la CI #46359850663 aprobó typecheck/build de las tres áreas, Área 1 466/466, Área 2 463/463 e integración 18/18. Área 3 tuvo cinco fallos en adaptadores propios, sin fallo de la integración 1→2→3.

LNG-002 nunca debe presentarse como soporte lingüístico operativo de los 30 idiomas.


### Resultado validado — CI #46359850663

LNG-002 queda validado como manifiesto declarativo versionado, serializable e inmutable. La clasificación operativa de idioma, la segmentación por lengua, la detección de variante y la cobertura de cada idioma siguen fuera de lo que este manifiesto demuestra.


## Prioridad P0 de adquisición de datos — 2026-12-01

Los 30 perfiles que expone este módulo son fichas declarativas para un runtime técnico candidato y siguen con `readiness: technical-candidate-runtime-unvalidated`. No se deben contar como paquetes de datos adquiridos, diccionarios, reglas morfológicas, corpus ni segmentadores propios. La adquisición real se gobierna mediante LNG-011 y la puerta G-DATA-30 en `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`. Hasta que los 30 paquetes estén completos y auditados, no se promueve la interpretación lingüística.


## Perfil 1.3.0 — prudencia en segmentación léxica vietnamita

Vietnamita se incorpora al grupo que exige léxico propio aprobado para clasificar palabras. Los espacios delimitan sílabas ortográficas, que no siempre equivalen a palabras compuestas; por ello, sin entradas revisadas, el runtime conserva esos fragmentos como `other` y declara `partial`. La política mantiene la procedencia propia y el requisito de revisión competente antes de promover entradas.
