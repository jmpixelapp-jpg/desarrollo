# Aislamiento de solicitudes en el despacho literario

**Módulo:** `src/literary-operation-dispatcher.ts`  
**Pruebas:** `tests/literary-operation-dispatcher.test.mjs`

## Contrato

El despachador valida una solicitud y llama exclusivamente al handler asociado al identificador `operation`. No ejecuta operaciones adicionales, no selecciona alternativas silenciosamente y no inicia análisis al cargar un libro.

Antes de entregar la solicitud al handler, crea una copia aislada de `options` y congela recursivamente esa copia. De esta forma:
- las mutaciones posteriores del objeto original no alteran lo que recibe el handler;
- el handler no puede modificar opciones anidadas ni arreglos;
- las referencias circulares se rechazan antes de ejecutar código;
- las instancias que no son objetos simples ni arreglos se rechazan para no filtrar referencias mutables no serializables;
- solo se aceptan valores JSON: null, booleanos, cadenas y números finitos; se rechazan undefined, funciones, símbolos, bigint, NaN e infinitos;
- se rechazan propiedades Symbol, accesores (sin ejecutar getters), propiedades no enumerables, arreglos dispersos y propiedades adicionales en arreglos;
- se limita la profundidad a 64 niveles para evitar recursión excesiva.

Los campos superiores de la solicitud, la lista de documentos y el presupuesto también se copian/congelan como antes. La solicitud original permanece intacta.

## Límites

La profundidad máxima es una defensa estructural, no un presupuesto completo de memoria o tiempo. Los límites globales de ejecución, cancelación, caché y planificación DAG siguen pendientes en el backlog. Este módulo tampoco ejecuta por sí solo analizadores: el anfitrión debe registrar e invocar un handler únicamente después de una solicitud explícita validada.

## Verificación

Se agregan catorce pruebas para despacho exclusivo, aislamiento frente a mutaciones posteriores, congelación profunda, referencias circulares, objetos no simples, profundidad excesiva, ausencia de fallback y no mutación de la entrada. La ejecución de estas pruebas queda pendiente del workflow de CI sobre el commit publicado.


## Incidencia de compilación y corrección

El primer typecheck del endurecimiento JSON detectó que un descriptor indexado puede ser `undefined` bajo las opciones estrictas de TypeScript. La implementación ahora comprueba la existencia del descriptor antes de inspeccionarlo. El CI previo falló antes de build/tests; la corrección debe confirmarse en el siguiente CI.
