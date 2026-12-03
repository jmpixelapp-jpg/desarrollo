# DATA-113 — diagnóstico ortográfico por variante y residuos CJK por tag

**Fecha:** 3 de diciembre de 2026  
**Área:** `2/` — adquisición, preparación y diagnóstico del corpus  
**Estado:** implementación en rama aislada; pendiente de CI y revisión.

## Frente 1 — cobertura de reglas de variante por tag

El auditor global ahora conserva, junto a las métricas técnicas DATA-112, el resultado devuelto por `assessSourceLanguageVariant` para cada documento. `acquisition.byTag` agrega:

- cobertura por documento de reglas específicas del proyecto frente a reglas del idioma base;
- estados `consistent`, `mismatch`, `mixed`, `unverifiable`, `not-applicable` y `not-profiled`;
- señales discriminantes observadas, coincidentes y contrarias;
- documentos que presentan evidencia simplificada/tradicional mixta.

Esto permite distinguir tags con una señal regional implementada de los que siguen usando reglas del idioma base. No interpreta variantes no perfiladas como errores: se informan separadamente como `not-profiled`.

## Frente 2 — diagnóstico CJK a nivel de tag

`audit-cjk-residual-patterns.mjs` mantiene el agregado por idioma base y agrega `byTag` para los 13 tags chinos, japoneses y tailandeses del registro. Cada fila presenta documentos completos/parciales, puntos de código, grafemas, tramos y grafemas no resueltos, densidad por mil grafemas, distribución Unicode, alineación con límites de palabra ICU, cobertura ICU y recurrencia de formas residuales.

Las formas e identificadores de origen siguen excluidos. No se agregan superficies residuales, IDs, source IDs ni hashes a la salida por tag. La recurrencia y el solapamiento ICU son señales de diagnóstico, no decisiones morfológicas ni aprobación de léxico.

## Pruebas

- `owned-written-corpus-by-tag.test.mjs`: verifica tags `en`, `en-US`, `es`, `zh-Hans` y `zh-Hant`; comprueba estados regionales, cobertura de reglas, marcadores coincidentes/contrarios, métricas de adquisición y privacidad.
- La prueba de inventario real `adquiere los 2.989 escritos...` ahora exige 97 filas, concilia el total de documentos, comprueba que todos los resultados de variante sean contabilizados y emite un diagnóstico agregado por tag sin texto fuente ni IDs. Ese diagnóstico se lee del log CI y no se persiste en Git.
- `cjk-residual-pattern-audit.test.mjs`: comprueba que el fixture chino aparezca bajo `zh-Hans`, que offsets y residuos por tag concuerden con el agregado de idioma y que la salida no publique texto ni IDs.
- La misma prueba real del inventario exigirá 415 documentos CJK, 13 filas por tag, suma de documentos 415 y offsets exactos.

## Ejecución

```bash
npm --prefix 2 run audit:owned-written-corpus:acquire
npm --prefix 2 run audit:cjk-residual-patterns
npm --prefix 2 test
```

## Límites

DATA-113 no agrega textos ni altera DATA-30, los lexicones, los datos externos o los gates. La señal simplificado/tradicional usa el conjunto interno limitado que ya declara su advertencia; no certifica adecuación regional completa. Los 89 perfiles regionales que solo tienen reglas del idioma base siguen explícitamente `not-profiled`. Los residuos CJK no se insertan automáticamente al léxico y requieren revisión lingüística competente.