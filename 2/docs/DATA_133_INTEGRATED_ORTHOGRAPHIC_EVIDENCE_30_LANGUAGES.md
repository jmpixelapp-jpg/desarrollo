# DATA-133 — evidencia ortográfica integrada en la adquisición de 30 idiomas

**Área:** 2 — adquisición de señales de texto.  
**Fecha:** 3 de diciembre de 2026.  
**Versión del observador:** `0.8.0` (cambio de contrato aditivo). **Estado:** implementación en rama de trabajo; validación CI pendiente.  
**Alcance:** integrar la evidencia ortográfica ya definida por perfil en el recorrido real de `observeNarrativeSourceSurface()`.

## Brecha abordada

El evaluador `assessDeclaredSourceLanguageOrthographicEvidence()` ya tenía perfiles propios para los 30 idiomas, pero el resultado compuesto del observador de superficie no exponía esa evidencia. Quedaba separada de las señales de escritura, grafemas, estructura, unidades, citas, números y puntuación que el programa entrega como recorrido integrado.

## Cambio funcional

`observeNarrativeSourceSurface()` añade `orthographicEvidence` con tres campos:

- `assessment`: perfil, modo de evidencia, estado, número de marcadores observados, cantidad de marcadores distintos, puntos de código de los marcadores y cautela del perfil.
- `processingStatus`: `complete` o `partial`, independiente del estado de presencia/ausencia de marcadores.
- `processedTextUnits`: longitud UTF-16 exacta del prefijo incluido en la evaluación ortográfica.

La evaluación reutiliza exclusivamente el prefijo que completaron todas las capas del observador. No escanea silenciosamente la cola que otro extractor dejó sin procesar. Si el prefijo es parcial, el resultado lo declara y advierte que la falta de marcadores no es evidencia negativa para el documento completo.

La comparación Unicode NFC es transitoria: el texto original, sus superficies, offsets, grafemas, hashes y bytes no se reescriben.

## Alcance por perfil

- **16 perfiles** usan conjuntos propios de marcadores ortográficos candidatos. La prueba integrada verifica señales positivas para es, fr, de, ru, pt, ur, tr, pl, sv, fa, vi, uk, ro, cs, da y no.
- **14 perfiles** son de escritura-base únicamente: en, zh, ja, it, ar, ko, nl, hi, bn, id, el, he, th y ta. Se exponen como `script-profile-only`; no se inventan marcadores distintivos.

La presencia o ausencia de estos marcadores no identifica por sí sola el idioma, no certifica una variante regional y no demuestra gramática, naturalidad ni calidad nativa. Los perfiles candidatos contienen señales limitadas, no diccionarios completos ni clasificadores probabilísticos.

## Pruebas incorporadas

`tests/source-surface-observations.test.mjs` comprueba:

1. disponibilidad de la evaluación integrada para los 30 perfiles y separación de los modos 16/14;
2. señal positiva en cada uno de los 16 perfiles con conjunto candidato;
3. respeto del prefijo cuando `maxCodePoints` fuerza procesamiento parcial;
4. comparación NFC de una forma descompuesta sin reescribir la fuente;
5. distinción entre ausencia de marcadores y mismatch del perfil.

Comando de validación:

```bash
npm --prefix 2 run build
node --test --test-name-pattern="orthographic|evidencia ortográfica|marcadores|formas canónicas" 2/tests/source-surface-observations.test.mjs
npm --prefix 2 run typecheck
npm --prefix 2 test
```

La suite completa y los workflows de integración deben ejecutarse sobre el mismo HEAD antes de marcar la entrega como validada.

## Integración en el handler DAG

La prueba de `source-surface-acquisition-handler` también verifica que la salida del observador llega al artefacto del ejecutor: en las muestras de 30 idiomas base y en los lotes de 97 tags, comprueba `orthographicEvidence.processingStatus`, el prefijo procesado, la identidad del perfil base y la versión `0.8.0`. Así se prueba la nueva señal en el recorrido integrado, no solo mediante una llamada unitaria.

## Separación de estados

DATA-133 integra una señal en el flujo ejecutable; no añade corpus, no crea anotaciones humanas, no promueve léxicos y no modifica DATA-30, PROFILE-30, G-DATA-30 ni G-EXTRACT-30. Los 30 perfiles ya definidos siguen sin equivaler a 30 idiomas empíricamente validados. La ausencia de marcadores candidatos tampoco se cuenta como fallo del idioma.
