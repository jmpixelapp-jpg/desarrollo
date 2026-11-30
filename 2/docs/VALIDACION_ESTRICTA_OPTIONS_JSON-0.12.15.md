# Validación estricta de OperationRequest — 0.12.15

**Área:** 2 — Inteligencia Narrativa  
**Módulo:** `src/evidence.ts`  
**Contrato externo:** 1.0.0 (sin cambios)  
**Estado:** VALIDADO por CI específica 2→3 y matriz global 1→2→3 para el commit de código `6e57a84a594841ca55df55c221bcbce97b7c5fd7`.

## Problema reproducible

La validación previa de opciones recorría arrays con `every`, que omite índices ausentes, y objetos con `Object.entries`, que obtiene valores mediante acceso normal y puede ejecutar getters. Por tanto, una estructura dispersa o con accesores podía superar total o parcialmente un control que pretende garantizar datos JSON.

## Contrato local

Una solicitud se acepta únicamente si todo su árbol de valores es JSON representable y está dentro de límites.

- Primitivos: null, boolean, cadenas y números finitos.
- Objetos: `Object.prototype` o prototipo nulo; claves de texto; propiedades propias enumerables de datos.
- Arrays: `Array.prototype`; índices densos de 0 a length-1; ninguna propiedad propia adicional.
- Se permiten referencias compartidas cuando no forman ciclos.
- Se rechazan getters/setters, símbolos, propiedades no enumerables, prototipos host, ciclos, funciones, undefined, BigInt, símbolos como valor y números no finitos.

## Límites agregados

| Recurso | Máximo |
|---|---:|
| Profundidad | 16 |
| Longitud de cada array | 10.000 |
| Nodos del árbol de solicitud | 100.000 |
| Unidades UTF-16 en valores de cadena y claves | 2.000.000 |
| Longitud de clave | 256 |

Los topes complementan y no sustituyen presupuestos específicos de operación. Una estructura fuera de límites se rechaza; no se trunca ni normaliza.

## Implementación y pruebas

`validateOperationRequest` ejecuta la validación estructural antes de leer requestId, projectId, operation, documentIds, options o budgets. El recorrido usa descriptores de propiedad: no invoca getters/setters ordinarios.

Se añaden casos para datos válidos, prototipo nulo, arrays dispersas, propiedades extra, getters anidados y de nivel superior, Symbol, propiedades no enumerables, prototipos Date, referencias compartidas, ciclos, arrays grandes, profundidad excesiva, presupuestos agregados de nodos/cadenas, NaN y funciones.

## Límites de seguridad

Esto no constituye un sandbox ni una frontera de seguridad frente a código JavaScript activo. Un Proxy puede ejecutar traps durante operaciones de reflexión y no existe una prueba general fiable que permita detectar todo Proxy desde JavaScript estándar. La API debe recibir objetos de datos simples de un caller confiable o valores parseados desde JSON. No se almacenan ni ejecutan callbacks en options.

## Resultado de verificación

Commit de código: `6e57a84a594841ca55df55c221bcbce97b7c5fd7`.

- Typecheck y build de Áreas 1, 2 y 3: aprobados.
- Área 1: 533/533; Área 2: 495/495; Área 3: 879/879.
- Integración 2→3: 14/14.
- Integración global 1→2→3: 20/20.
- Workflow específico [#46464600396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600396) y global [#46464600355](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600355): ambos success.

La validación queda confirmada para el commit de código indicado. Las anotaciones documentales posteriores no cambian la fuente probada.
