# Síntesis cronológica global de la obra

**Módulo:** `src/narrative-work-chronology-synthesis.ts`  
**Versión:** 0.1.0  
**Estado:** implementación y pruebas publicadas; CI pendiente.

## Objetivo

Consolidar en un mismo índice las relaciones temporales internas de cada documento y las relaciones explícitas entre documentos producidas por la auditoría interdocumental.

## Comportamiento

- Comprueba que ambos informes pertenecen al mismo proyecto.
- Comprueba que eventos y documentos de cada extremo existen y coinciden.
- Comprueba que la revisión de la evidencia corresponde al inventario documental vigente.
- Conserva el alcance `within-document` o `cross-document` y el estado `candidate` o `ambiguous`.
- Construye índices entrantes y salientes por acontecimiento.
- Detecta ciclos en la precedencia estricta `before`/`after` incluso cuando atraviesan capítulos.
- No convierte relaciones de intervalo en precedencia y no usa el orden editorial para inferir cronología.

## Pruebas

Combina enlaces locales e interdocumentales, detecta ciclos entre capítulos, mantiene `overlaps` fuera del grafo de precedencia, rechaza proyectos/eventos/extremos inválidos y comprueba inmutabilidad.

**CI pendiente:** no se declara compilación ni suite aprobada hasta observar una ejecución real.

## Límites

Es una síntesis estructural de anotaciones previas, no un intérprete de texto. Un ciclo es una señal para revisión, no una decisión automática sobre qué relación es errónea.