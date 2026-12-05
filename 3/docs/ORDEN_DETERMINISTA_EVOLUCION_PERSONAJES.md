# Orden determinista de la auditoría de evolución de personajes

**Módulo:** `src/character-development-audit.ts`  
**Cambio:** comparación ordinal UTF-16 independiente del locale del host.

## Regla

Los desempates de eventos y el orden final de transiciones usan comparación ordinal de cadenas JavaScript (`<` / `>`). No se usa `localeCompare`, porque su resultado puede variar con el locale/configuración del entorno y alterar el orden serializado de un mismo informe.

## Alcance

- No cambia la agrupación por personaje, aspecto o línea temporal.
- No cambia la interpretación de `chronologyOrder`, los empates ni la abstención ante eventos ambiguos.
- No normaliza IDs ni altera el texto fuente.
- La salida conserva evidencias y offsets UTF-16 exactos.
- La prueba cubre IDs con mayúscula, minúscula y diéresis: el orden esperado es ordinal UTF-16 (`Z`, `a`, `ä`), no una colación lingüística.

## Validación

La regresión automatizada se añade a `tests/character-development-audit.test.mjs`. Typecheck/build/suite deben confirmarse mediante CI para el commit que contiene el cambio; no se anticipa un PASS.
