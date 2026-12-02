# Evidencia candidata de variantes regionales — LNG-003F

**Propietaria:** Área 1 · **API:** `collectLanguageVariantEvidenceCandidates` · **Estado inicial:** implementada sin validar.

## Objetivo y alcance

Este módulo recoge marcadores ortográficos o léxicos propios para ocho etiquetas regionales iniciales:

- Inglés: `en-US`, `en-GB`.
- Portugués: `pt-BR`, `pt-PT`.
- Español: `es-ES`, `es-MX`.
- Chino: `zh-Hans`, `zh-Hant`, únicamente como indicios de forma ortográfica simplificada/tradicional.

No asigna idioma ni variante. El campo de idioma siempre permanece en `und`. Una ocurrencia puede proceder de una cita, un diálogo, un ejemplo, un topónimo o texto que describe una región distinta de la variante del autor.

## Contrato

La entrada requiere proyecto, documento, revisión, bloque, offset UTF-16 y texto. Se valida el origen con el perfil Unicode existente y se preservan los fragmentos literales y sus offsets absolutos.

La salida expone la etiqueta regional candidata y su idioma base; tipos de marcador; marcadores distintos y ocurrencias; spans de evidencia; omisiones por presupuesto; parcialidad; ambigüedad cuando aparecen marcadores de más de una variante de la misma lengua; y una lista explícita de variantes no evaluadas.

No hay score, probabilidad, confianza, umbral ni decisión automática. El orden de candidatos es determinista para reproducir resultados, no para priorizar una decisión lingüística.

## Marcadores cubiertos

Los marcadores ingleses son contrastes ortográficos comunes (color/colour, center/centre, organize/organise, etc.). Portugués y español usan un conjunto reducido de lexemas regionales curados.

Para chino se buscan caracteres de correspondencia ortográfica propia dentro de secuencias Han continuas, sin exigir espacios. La búsqueda se desactiva si el bloque contiene Hiragana, Katakana o Hangul, para no confundir caracteres compartidos por japonés o coreano. Los spans señalan únicamente el carácter literal que respalda el candidato. La evidencia `zh-Hans` o `zh-Hant` **no** permite inferir `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW` ni `zh-HK`; todas esas etiquetas territoriales permanecen fuera de evaluación.

Se excluyen contrastes demasiado generales o que necesitan más contexto, como voseo, vocabulario panhispánico común y simples diferencias de tratamiento. No se infiere es-AR, es-419, en-CA, en-AU ni otras variantes por pertenecer al catálogo.

## Ambigüedad, límites y revisión

Si un texto contiene marcadores de dos variantes de la misma lengua, se exponen ambas y una entrada de ambigüedad; no se elige una. El límite de tokens, candidatos o spans produce `partial` y conserva contadores de omisiones. Las variantes no incluidas se enumeran en `notEvaluatedVariantTags`; no producir candidato no constituye evidencia contra ellas.

## Limitaciones y siguiente validación

La capacidad es preclasificación de evidencia, no detector de variante. La lista evaluada actual contiene 8 de las 67 etiquetas variantes registradas por el catálogo; las restantes siguen explícitamente no evaluadas. Para ampliarla se necesita corpus con derechos y privacidad revisados, gold adjudicado por hablantes competentes y evaluación de recall/precision por variante, región, género, formato, longitud y texto mixto. El recolector no debe activar locale ni umbrales automáticos.


## Validación integrada LNG-003F — CI #46514401499

- **Commit de implementación:** `62d88ec1e62bb8b375300146c3882b5f2b2c681b`.
- **Snapshot completo validado:** `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`; el commit concurrente que lo completa modificó solo `2/src/built-in-handlers.ts`, sin alterar `1/`.
- **Workflow:** [Cross-area contract integration #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **687/687**; Área 2 **587/587**; Área 3 **1030/1030**; integración real **21/21**; fallos **0**.
- **LNG-003F:** los **12/12** casos de `tests/language-variant-evidence.test.mjs` pasaron dentro de la suite de Área 1. Se cubrieron marcadores ortográficos ingleses, lexicales portugueses y españoles, ambigüedad, tags no evaluados, offsets, Unicode, límites, parcialidad, determinismo e inmutabilidad.
- **Incidencia previa y separación de áreas:** la primera CI #46514130702 pasó 1/1/3 y la integración, pero falló 4/587 en Área 2: tres pruebas de `action-relation-graph-handler.test.mjs` y una de `extractor-registry.test.mjs`. La corrección quedó en el commit independiente `52f1c6269ec0e69b2ae6f20148f2a096f734e1de` de Área 2; la nueva CI pasó todas las suites. Área 1 no modificó ni sustituyó esos archivos.
- **Cierre de alcance:** LNG-003F queda **VALIDADA como recolector de evidencia candidata** para los seis tags declarados, no como detector ni asignador de variantes. El idioma sigue `und`. La cobertura de las demás variantes, corpus gold por región, métricas de recall/precision, calibración y revisión humana permanecen pendientes.


## Evaluación contra corpus gold — LNG-003G

El módulo de evaluación de corpus ahora consume este recolector únicamente después de validar el texto canónico y los derechos/metadatos del manifiesto. Mide recuperación de evidencia por tag en seis variantes; las anotaciones no cubiertas, las lecturas parciales y el agotamiento de presupuesto quedan separados. No asigna locale, no calibra confianza y no considera una evidencia adicional como error definitivo. Ver `docs/LANGUAGE_CORPUS_VARIANT_EVALUATION.md`.


## Validación técnica LNG-003G — CI #46516144262

Snapshot `8288e839283a0f8834b3a77f3d92ba1999365e71`: SUCCESS. Typecheck/build de las tres áreas aprobados; Área 1 695/695, Área 2 587/587, Área 3 1033/1033 e integración 21/21; fallos 0. LNG-003G valida solo la medición técnica de evidencia candidata para seis tags y no asigna locale ni certifica exactitud lingüística.


## Extensión LNG-003F.1 — evidencia ortográfica china

Se amplía la lista de seis a ocho etiquetas evaluadas al añadir `zh-Hans` y `zh-Hant`. El recolector busca quince caracteres contrastivos por cada forma ortográfica dentro de secuencias Han continuas; no depende de separación por espacios. Cada señal conserva carácter literal, offset UTF-16 absoluto y longitud exacta. La evidencia se limita a la forma simplificada/tradicional; no atribuye país, territorio ni subvariante regional.

Se añadieron pruebas para texto simplificado, tradicional, mezcla de ambas formas, ausencia de marcadores y preservación de offsets tras un prefijo astral. Los tags `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW` y `zh-HK` permanecen en `notEvaluatedVariantTags`.

**Estado al publicar:** implementación y pruebas incorporadas; typecheck/build/CI pendientes. No se asigna idioma o variante; la salida continúa en `und`.


### Control de escrituras CJK compartidas — LNG-003F.1a

Los caracteres simplificado/tradicional solo generan candidatos cuando el perfil del bloque observa Hani sin Hira, Kana ni Hang. Los textos japoneses o coreanos mixtos que contienen kanji/hanja no reciben por ello un candidato chino. Un bloque formado únicamente por Han todavía puede ser ambiguo entre chino y japonés; la API mantiene `und` y no intenta decidir idioma.
