# Auditoría ortográfica por idioma — primer módulo propio

**Código:** `src/multilingual-language-orthography.ts`  
**Pruebas:** `tests/multilingual-language-orthography.test.mjs`  
**Estado:** implementación inicial; no equivale a adquisición de corpus ni a validación lingüística.

## Trabajo realizado

Se implementó una auditoría explícita para los 30 idiomas objetivo. Cada perfil declara su familia de escritura, un inventario de señales ortográficas relevantes cuando existen y límites propios (por ejemplo, la escritura compartida entre idiomas árabes/cirílicos, los diacríticos vietnamitas, la ausencia de separación fiable por espacios en tailandés y la mezcla de escrituras japonesa).

El analizador cuenta letras, marcas combinantes y grafemas incluidos en el inventario declarado. Devuelve `signals-observed`, `no-discriminative-signal` o `empty-or-nonletter`. No transforma el documento ni infiere que la etiqueta lingüística sea correcta.

## Criterios epistemológicos

- La presencia de una letra distintiva es una señal, no una prueba de idioma.
- La ausencia de una señal no es un error.
- Para perfiles sin marcador discriminativo, el resultado se abstiene y no calcula cobertura.
- La normalización NFC/NFD se usa únicamente para contar; el texto de entrada permanece intacto.
- Las pruebas usan cadenas escritas para probar el código. No son corpus, datos humanos ni gold.

## Lo que sigue pendiente por idioma

Este módulo no implementa segmentación, morfología, sintaxis, semántica ni corrección. Es el primer control ortográfico propio y no debe anunciarse como cobertura lingüística completa. El siguiente trabajo debe añadir segmentadores y reglas lingüísticas independientes, evaluados con documentos originales encargados y revisados por hablantes competentes. Sin esos documentos, no se publicarán métricas de calidad.
