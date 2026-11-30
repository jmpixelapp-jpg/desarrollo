# Perfiles runtime lingüísticos — LNG-002

**Área propietaria:** 1 — ingesta y comprensión estructural  
**Módulo:** `src/language-runtime-profile.ts`  
**API pública:** `listLanguageRuntimeProfiles()`, `resolveLanguageRuntimeProfile(input)`  
**Versión del esquema:** `1.0.0`  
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
| `segmentation.requiredValidation` | Requisitos pendientes de cada familia de escritura, incluidos CJK/Thai, mezcla de scripts y bidi | Un segmentador ya disponible |
| `punctuation` | Preservación literal sin sustitución | Corrección o adaptación tipográfica por idioma |
| `transliteration` | Estado no implementado y ausencia de esquemas registrados | Conversión reversible de nombres o texto |
| `typography` | Scripts/dirección referenciales; métricas de fuentes delegadas al host | Line breaking validado ni reconstrucción visual bidi |
| `resources` | Ausencia actual de recursos y política de checksum/licencia futura | Diccionarios, modelos o dependencias instaladas |
| `readiness` | `metadata-only` | Detección, comprensión o soporte lingüístico validado |

## Inmutabilidad y serialización

Los perfiles, arrays y objetos anidados se congelan al construirse. La API retorna la misma instancia de perfil base para una variante conocida, sin exponer mapas runtime como parte del contrato.

La validación de serialización inspecciona los valores reales y no busca subcadenas en el JSON: nombres de campos como `offsetMapModule` son texto legítimo y no indican una instancia runtime de `Map`. La prueba recorre recursivamente el árbol, admite únicamente valores JSON planos, rechaza `Map`, `Set`, `Date`, `RegExp`, `undefined`, funciones, símbolos, bigint, prototipos ajenos al objeto plano y números no finitos; verifica además determinismo y round-trip por `JSON.parse`.

## Límites obligatorios

- La lista de scripts y la dirección son metadatos de catálogo, no clasificación demostrada de cada segmento.
- La segmentación estructural de bloques no es segmentación lingüística.
- La detección de idioma/variante y la mezcla a nivel de bloque/segmento siguen pendientes de calibración.
- La cobertura debe medirse por idioma, variante, escritura, operación y formato; no inferirse del número de perfiles.
- Ningún recurso podrá registrarse sin fuente, versión, checksum, licencia, cobertura y pruebas.
- Las mejoras de contrato común requieren coordinación; este documento no cambia el contrato v1.0.0.

## Pruebas y estado de validación

La suite `tests/language-runtime-profile.test.mjs` contiene 16 casos nuevos dentro de un paquete esperado de 466 pruebas y 24 archivos. La primera CI integrada #46356736809 ejecutó 466 pruebas de Área 1, con 465 aprobadas y una falla del falso positivo descrito arriba. La prueba se ha corregido; el resultado del snapshot corregido permanece pendiente hasta que una nueva CI apruebe typecheck, build y 466/466.

Por tanto, LNG-002 solo podrá promocionarse a **manifiesto declarativo validado** tras esa CI. Nunca debe marcarse como validación operativa de los 30 idiomas.


### Incidencia de sintaxis en el test

La primera reescritura del test produjo un `SyntaxError` al cargar el módulo ESM porque un template literal interno cortó la cadena usada para generar código. El bloque se ha reescrito sin backticks anidados; solo una CI posterior podrá confirmar que Node lo importa y ejecuta correctamente.
