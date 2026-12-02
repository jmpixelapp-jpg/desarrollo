# LNG-003A.2 — Selección conservadora de candidato de idioma

**Módulo:** `src/language-candidate-selection.ts`  
**API:** `selectProvisionalLanguageCandidate({ evidenceResult })`  
**Versión:** 0.1.0  
**Estado:** sugerencia candidata, no detector calibrado.

## Qué añade

La operación consume la evidencia estructurada de LNG-003A y calcula si existe un candidato principal suficientemente separado de los demás. Por defecto exige:
- bloque de al menos 48 unidades UTF-16;
- al menos 3 marcadores distintos;
- ventaja mínima de 2 marcadores sobre el segundo candidato compatible;
- evidencia completa, sin límites/omisiones.

Cuando no se cumplen los requisitos devuelve `abstained` y un motivo explícito. Si los cumple devuelve `candidate`, con evidencia literal y rangos UTF-16.

## Salvaguardas

- `language.tag` permanece siempre en `und`: el candidato no es una asignación.
- No produce confianza, probabilidad ni tag regional.
- Rechaza candidatos duplicados, spans fuera del bloque, offsets incoherentes y límites malformados.
- Se abstiene ante evidencia parcial, texto corto, marcadores insuficientes o diferencia pequeña entre candidatos.
- Todo candidato exige revisión independiente. Los umbrales son provisionales y no están calibrados con corpus representativos.

## Pruebas

`tests/language-candidate-selection.test.mjs` cubre sugerencia provisional en inglés y español, rangos absolutos, texto corto, evidencia parcial, empate, datos malformados, candidatos duplicados y límites.

La operación es un paso adicional de ayuda de búsqueda dentro de LNG-003; **no cierra LANG-02 ni aumenta RUNTIME-30**. La detección de idiomas mezclados y variantes regionales, el corpus de evaluación con derechos y la calibración independiente permanecen pendientes.
