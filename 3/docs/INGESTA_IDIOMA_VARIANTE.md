# Validación de idioma y variante en la ingesta multilingüe

## Objetivo

Impedir que un registro de ingesta asocie una etiqueta regional ajena al idioma base declarado o una etiqueta que no figure en el catálogo objetivo vigente de Área 3.

## Comportamiento implementado

`assessMultilingualSourceIntake` consulta `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`:
- El idioma debe pertenecer a los 30 códigos base definidos por el catálogo.
- La etiqueta de variante debe aparecer exactamente en la lista del idioma declarado.
- Etiquetas desconocidas producen `language-not-in-30-language-target`.
- Etiquetas ajenas al grupo producen `variant-not-in-declared-target-scope`.
- No se normaliza casing de forma silenciosa ni se infieren alias.

## Alcance y seguridad

La validación comprueba consistencia del manifiesto, no autenticidad lingüística del documento, procedencia, derechos ni consentimiento. Los controles previos de derechos, privacidad, originalidad, integridad de hash y revisión independiente siguen siendo necesarios. Un registro completo solo puede alcanzar la cola de verificación independiente; nunca se admite automáticamente como corpus.

Las pruebas utilizan fixtures sintéticos propios. No representan muestras humanas ni datos empíricos.

## Pruebas añadidas

- El fixture de ejemplo usa `es-MX`, etiqueta del catálogo.
- Se rechaza un idioma desconocido.
- Se rechaza una variante de otro idioma.
- Se rechaza casing que no coincide con la etiqueta declarada.
