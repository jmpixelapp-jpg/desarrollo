# Asignación contextual de personajes a oraciones — diálogo

**Fecha:** 2026-12-04  
**Área:** COMPRENSIÓN-30  
**Módulo:** `src/narrative-dialogue-speaker-candidates.ts`

## Cambio

La asignación de cada mención de personaje a su oración se realizaba buscando linealmente en toda la lista de oraciones. En un escrito largo con muchas menciones, esa etapa podía crecer como O(M × S), donde M es el número de menciones y S el número de oraciones.

Ahora el módulo:
1. valida y ordena una copia local de los spans de oración por offset;
2. rechaza spans solapados, porque una mención no puede asignarse inequívocamente a dos oraciones;
3. localiza la oración contenedora mediante búsqueda binaria;
4. conserva el mismo contrato de candidatos, offsets UTF-16, evidencia exacta y estado no confirmado.

La asignación pasa a O(S log S + M log S), además del coste lineal de validar y procesar los datos. No se modifica el orden del informe narrativo original.

## Regresiones

- Un escrito sintético de 500 turnos repetidos conserva los 500 candidatos de hablante y la evidencia literal de cada mención.
- Un informe manipulado con spans de oración solapados se rechaza antes de atribuir menciones.
- Las pruebas existentes mantienen las variantes de orden lineal, ambigüedad, ausencia de verbo de habla, revisión del snapshot y 30 códigos de idioma.

## Límites

Este cambio mejora la asignación y la seguridad estructural; no añade análisis sintáctico ni resuelve el sujeto gramatical. Los hablantes siguen siendo candidatos no confirmados. No se infieren citas sin verbo de habla, discurso indirecto libre, ironía, voz pasiva ni identidad de personajes. Las menciones y señales de habla continúan dependiendo de sus extractores upstream.

## Validación

La implementación y las regresiones se publicaron en `main`. La ejecución de typecheck, build y suite completa queda pendiente del workflow CI disparado por estos commits; no se afirma aquí que ya hayan pasado.
