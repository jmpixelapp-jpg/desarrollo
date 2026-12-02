# DATA-42 — extracción explícita de unidades eojeol 0.6.0

**Área:** 2 — adquisición propia de datos  
**Módulo:** `src/source-text-units.ts`  
**API:** `observeNarrativeTextUnits(snapshot, options?)`  
**Ruta integrada:** `observeNarrativeSourceSurface(snapshot, options?)` → `textUnits`

## Brecha corregida

El perfil de coreano ya declaraba `space-delimited-orthographic-unit`, pero el extractor publicaba esos spans con el tipo genérico `orthographic-token-candidate`. Se perdía una distinción útil para conservar lo que realmente se observa en el texto fuente.

## Cambio ejecutable

- El perfil del idioma ahora dirige la clasificación de unidades: vietnamita produce `syllable-candidate`; coreano produce `eojeol-candidate`; los perfiles restantes con separación por espacios conservan `orthographic-token-candidate`.
- El resultado añade `eojeolCandidates` y `counts.eojeolCandidates`. La lista general `wordCandidates` mantiene compatibilidad e incluye también los eojeol como candidatos, sin afirmar que sean palabras morfológicas.
- Cada unidad conserva `surface`, offsets UTF-16 absolutos, orden y el mismo texto literal. Los espacios y signos siguen apareciendo como unidades separadas.
- El agregado de superficie cambia a versión 0.7.0 y entrega la nueva señal sin alterar ni normalizar el manuscrito.

## Límites

Un eojeol es aquí una unidad ortográfica candidata delimitada por espacios. No se segmentan morfemas, partículas, raíces, terminaciones ni palabras léxicas; no se infiere idioma y no se resuelven excepciones de espaciado coreano. La etiqueta solo se activa cuando el documento declara `ko`.

Las pruebas emplean frases escritas expresamente como fixtures técnicos propios. No son corpus humano, anotación lingüística aprobada, gold ni evidencia de precisión. No cambia RUNTIME-30, G-DATA-30 ni G-EXTRACT-30.

## Validación exigida

El cambio se conecta a los recibos batch, ingesta JSONL y evaluación gold como una familia independiente `eojeol-candidate`. La CI del commit que contiene estos cambios debe confirmar typecheck/build y la suite completa antes de declarar la validación técnica cerrada.
