# Auditoría de coherencia narrativa global

**Versión:** 0.1.0  
**Estado:** consolidación y puente tipado desde EngineFinding implementados; adopción por analizadores especializados pendiente.

## Propósito y límites de responsabilidad
Este módulo reúne observaciones ya producidas por auditorías especializadas de Carpeta 3 y las conecta mediante relaciones explícitas. Su objetivo es ofrecer una vista transversal de personajes, relaciones, objetivos, decisiones, acciones, conflictos, subtramas, cronología, causalidad, preparación y consecuencias.

No vuelve a ejecutar esos análisis, no extrae hechos del manuscrito y no declara contradicciones por comparar textos o etiquetas de forma heurística. Las relaciones deben ser anotadas por una fuente confiable o por una revisión explícita.

## Modelo de datos
Cada observación incluye ID, auditoría de origen, dominio, sujetos relacionados, clasificación, severidad, estado supported/ambiguous y evidencia exacta. Puede incluir timelineId y chronologyOrder cuando la fuente dispone de una cronología comparable.

Los enlaces relacionan dos observaciones y clasifican el vínculo como:
- `contradicts`: contradicción explícitamente anotada.
- `supports`: apoyo o consistencia anotada.
- `depends-on`: dependencia explícita.
- `duplicates`: duplicación señalada por la fuente.
- `amplifies`: refuerzo mutuo.
- `unknown`: relación aún no clasificada.

## Resultados
- Clústeres de observaciones relacionadas.
- Auditorías y dominios que participan en cada clúster.
- Sujetos compartidos y cantidad de relaciones.
- Recuento de contradicciones y dependencias anotadas.
- Señales para contradicciones explícitas, dependencias cronológicamente imposibles, líneas temporales incompatibles, referencias inexistentes, relaciones desconocidas y observaciones sin contexto transversal.

Una dependencia `source depends-on target` se considera temporalmente sospechosa si el target aparece después del source dentro de la misma timeline y con órdenes comparables.

## Validación y límites
Hasta 10.000 observaciones, 20.000 enlaces y 2.000.000 unidades UTF-16. Valida snapshot, revisión, evidencia literal, límites UTF-16, IDs, enums, sujetos, endpoints y duplicados. Rechaza offsets que dividen pares sustitutos Unicode, incluso si el fragmento resultante coincide con una unidad UTF-16 aislada. Excluye elementos ambiguos y devuelve estructuras congeladas.

## Interpretación responsable
Una contradicción solo se informa cuando un enlace supported la clasifica expresamente como `contradicts`; el módulo no deduce contradicciones de afirmaciones parecidas. Las dependencias no prueban causalidad. La ausencia de un enlace no significa que dos observaciones sean incoherentes. Las señales requieren revisión humana y no cambian el manuscrito. La operación se ejecuta únicamente a petición explícita.


## Entrada desde el contrato común de hallazgos

Se incorpora `adaptEditorialFindingsForGlobalCoherence(snapshot, sources)` para adaptar `EngineFinding<EditorialFindingValue>` sin crear un segundo contrato de hallazgos.

Cada fuente declara `auditId`, el hallazgo tipado, `subjectIds` y, cuando la fuente los conoce, `timelineId` y `chronologyOrder`. El adaptador:
- Conserva el identificador de origen en `observationId = auditId::finding.id`.
- Traduce categorías editoriales conocidas a dominios narrativos sin inferir personajes ni cronología.
- Conserva todas las evidencias textuales del hallazgo como una colección; el auditor valida cada una contra el snapshot.
- Mantiene `supported` y `ambiguous` separados.
- Excluye candidatos, hallazgos insuficientemente sustentados o rechazados; también excluye hallazgos descartados por revisión humana. Devuelve el motivo en `skippedFindings`.
- No transforma `reviewState=intentionally-open` en rechazo: una apertura deliberada puede seguir siendo una observación válida.

Ejemplo conceptual:

```ts
const adapted = adaptEditorialFindingsForGlobalCoherence(snapshot, [
  { auditId: "character-continuity", finding, subjectIds: ["character-17"] }
]);
const report = auditNarrativeGlobalCoherence({
  requestId, snapshot, observations: adapted.observations, links
});
```

La adaptación no crea enlaces entre hallazgos. Las relaciones `contradicts`, `supports` y `depends-on` deben proceder de una fuente que las haya identificado explícitamente o de una revisión autorizada.


## Integridad de límites Unicode en evidencia (2026-11-30)

La validación de evidencia ahora rechaza offsets de inicio o fin situados entre las dos unidades UTF-16 de un par sustituto. La comparación literal de slice() por sí sola no era suficiente: podía aceptar un extracto que contuviera solo la mitad de un carácter suplementario.

Se añadieron regresiones independientes para evidencia de observación y evidencia de enlace. Ambas deben fallar antes de construir clústeres o señales. No cambia el contrato de datos ni la versión 0.1.0 del auditor.
