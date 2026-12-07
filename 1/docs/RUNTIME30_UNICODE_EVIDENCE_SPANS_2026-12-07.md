# RUNTIME-30 — integridad Unicode de spans de evidencia

**Fecha:** 2026-12-07  
**Rama:** `main`

## Cambio implementado

El orquestador valida los offsets de `Runtime30Evidence.span` como índices UTF-16 y ahora rechaza límites que caen entre los dos sustitutos de un carácter Unicode suplementario.

Ejemplo: en `A😀B`, el carácter `😀` ocupa las unidades UTF-16 1 y 2. El intervalo válido que lo cubre es `[1,3)`; `[1,2)` y `[2,3)` se rechazan porque cortarían el carácter.

## Por qué importa

- Evita que un motor estadístico, neuronal o especialista atribuya evidencia a medio carácter.
- Mantiene consistentes los offsets compartidos por los tres motores y la reconciliación.
- Protege especialmente escrituras que contienen caracteres fuera del plano multilingüe básico.
- No convierte una evidencia en comprensión ni modifica puntuaciones o decisiones semánticas.

## Pruebas añadidas

- Rechazo de un span cuyo inicio corta un par sustituto.
- Rechazo de un span cuyo final corta un par sustituto.
- Aceptación de un span que cubre el punto de código suplementario completo.

## Alcance y límites

Este cambio es una mejora de integridad del contrato de integración. No cuenta como adquisición de corpus, entrenamiento, cobertura de idiomas o validación lingüística. Los motores siguen ejecutándose en paralelo y conservan el ledger de evidencia y las contradicciones.

La verificación de compilación y pruebas debe confirmarse mediante CI posterior a estos commits; hasta que termine, el cambio no se declara validado por CI.
