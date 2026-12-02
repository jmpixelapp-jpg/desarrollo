# Matriz ejecutable de señales narrativas — 30 idiomas

**Estado:** prueba técnica sintética propia; no es corpus humano ni validación lingüística gold.  
**Alcance:** verifica que cada perfil léxico declarado en `narrative-signal-analysis.ts` atraviesa el analizador y produce evidencia trazable para cinco familias: acción, habla, temporalidad, negación y pronombre.

## Diseño

La prueba `tests/narrative-signal-lexicon-coverage.test.mjs` obtiene un término ya declarado por cada familia y cada idioma, compone un texto mínimo de control y ejecuta el analizador real. Para cada señal comprueba:

- detección de la familia correcta;
- conservación literal del término;
- offsets UTF-16 que reconstruyen exactamente el fragmento;
- identidad de proyecto, documento y revisión.

No se traduce ni se incorpora texto de terceros: los casos se componen mecánicamente a partir de los recursos léxicos propios del repositorio.

## Límites explícitos

Esta matriz acredita únicamente que los términos enumerados son reconocidos por el código actual. No acredita cobertura morfológica, sintáctica, semántica o pragmática general, precisión en prosa natural, correferencia, identidad de hablante ni comprensión literaria. Un idioma puede pasar esta prueba y seguir teniendo una cobertura lingüística muy limitada.

La aceptación de COMPRENSIÓN-30 requiere además datos versionados de Área 2, ejecución de extremo a extremo, resultados persistidos por idioma y evaluación independiente cuando exista anotación gold válida. Los resultados reales no deben inferirse de esta prueba.
