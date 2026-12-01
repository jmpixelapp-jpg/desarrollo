# Contexto regional y validación de locale

## Objetivo

Proporcionar una capa determinista para conservar y validar el contexto regional/script declarado junto al idioma base. Ejemplos estructurales admitidos: `pt-BR`, `pt-PT`, `zh-Hans`, `zh-Hant`, `nb-NO`, `nn-NO`, `en-US` y `en-GB`.

## Implementación

- `src/multilingual-locale-context.ts` exporta `parseMultilingualLocaleTag` y `resolveMultilingualLocaleContext`.
- Canonicaliza mayúsculas/minúsculas de idioma, script, región y variantes.
- Comprueba que el subtag de idioma coincida con el idioma base declarado.
- Distingue locale ausente, válido, malformado e incompatible.
- Rechaza explícitamente extensiones y private-use que el parser aún no implementa.
- No modifica textos, no infiere dialectos y no activa reglas ortográficas regionales.

## Contrato y límites

El parser admite el subconjunto estructural `language[-script][-region][-variant...]`. No implementa todo BCP 47: quedan fuera extlangs, extensiones, private-use, alias y canonicalizaciones registrales avanzadas. No debe utilizarse como sustituto de un registro lingüístico normativo.

Una etiqueta válida solo significa que su estructura básica es coherente con el idioma declarado. No prueba que el texto pertenezca realmente a esa región, que sea nativo ni que la variante haya sido revisada por especialistas.

## Pruebas

Las pruebas usan únicamente cadenas sintéticas escritas para comprobar el parser. No son ejemplos de corpus, no proceden de hablantes y no sirven para medir calidad lingüística.

## Siguiente etapa

Ampliar el registro de variantes objetivo para relacionar cada etiqueta regional con una especificación revisada y evidencia humana propia. Hasta que exista esa evidencia, los analizadores deben seguir absteniéndose de aplicar reglas regionales no documentadas.

## Reconciliación con las 97 etiquetas target

El resolver ahora valida la etiqueta canónica contra `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`, no solo contra igualdad del subtag inicial. Esto permite respetar asignaciones explícitas del manifiesto, incluidos `nb` y `nn` bajo el grupo base `no`, sin declarar que sean equivalentes lingüísticos de `no`. Se añadió una prueba exhaustiva sobre las 97 etiquetas declaradas. Esta comprobación mide consistencia del catálogo, no cobertura lingüística ni validación por hablantes.
