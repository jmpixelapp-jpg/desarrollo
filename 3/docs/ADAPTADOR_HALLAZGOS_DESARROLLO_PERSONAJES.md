# Adaptador de hallazgos de desarrollo de personajes

**Módulo:** `character-development-finding-adapter.ts`  
**Versión:** 0.1.0  
**Estado:** implementado; conexión con el productor de anotaciones upstream pendiente.

## Responsabilidad

Convierte las transiciones emitidas por `auditCharacterDevelopment` al contrato común `EngineFinding<EditorialFindingValue>`. No extrae rasgos ni estados internos desde el manuscrito y no modifica el texto.

## Señales convertidas

- `character-aspect-kind-changed`: cambia la clase del aspecto anotado.
- `character-aspect-challenged`: un rasgo, valor o creencia es cuestionado.
- `character-aspect-changed`: transformación anotada.
- `character-aspect-reversed`: reversión respecto de una fase anterior.
- `character-aspect-abandoned`: abandono anotado.
- `character-aspect-embraced`: adopción o aceptación anotada.
- `character-aspect-resolved`: resolución anotada.
- `character-development-unclassified`: aspecto o transición sin clasificar.

## Evidencia y política editorial

Cada hallazgo conserva evidencias anterior y actual, personaje, aspecto, línea temporal y eventos de origen. `createEditorialFinding` valida proyecto, documento, revisión, offsets UTF-16 y extractos exactos.

Todas las salidas quedan en `candidate/unreviewed`. Un cambio, reversión, abandono o aceptación no se considera automáticamente error: puede formar parte de un arco deliberado. Los aspectos psicológicos son etiquetas narrativas, nunca diagnósticos clínicos.

## Límites

- No conecta todavía el productor upstream de anotaciones de desarrollo.
- No infiere motivaciones, causalidad, preparación ni estados psicológicos.
- No interpreta la ausencia de una mención como desaparición de un rasgo.
- No fusiona líneas temporales ni modifica el manuscrito.
- Requiere revisión humana antes de aceptar o descartar cada señal.

## Pruebas

Diez pruebas cubren los ocho mapeos, evidencias dobles, severidades conservadoras, procedencia, validación de revisión, entradas inválidas, determinismo e inmutabilidad. La ejecución real de build, typecheck y suite completa debe registrarse por separado.


## Compatibilidad con auditoría fuente 0.2.0

La auditoría fuente excluye pares adyacentes cuya precedencia no puede determinarse por empates cronológicos y devuelve ese conteo en `excludedUnorderedEventPairs`. El adaptador solo recibe las transiciones que la fuente sí pudo ordenar; no reconstruye ni infiere transiciones omitidas.
