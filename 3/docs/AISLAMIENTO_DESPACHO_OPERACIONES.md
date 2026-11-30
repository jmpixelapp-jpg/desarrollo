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


## Límites de recursos y presupuestos de solicitud

El despachador aplica límites conservadores a `options` antes de invocar cualquier handler:

- Máximo 20.000 nodos de valores (objetos, arreglos y valores hoja).
- Máximo 1.048.576 bytes contabilizados en UTF-8 para valores de texto, claves y estructura.
- Profundidad máxima de 64 niveles.
- Los arreglos se comprueban antes de copiar para evitar reservar más nodos de los permitidos.

Los presupuestos explícitos de ejecución admiten únicamente estas claves y techos:

| Campo | Rango admitido |
|---|---:|
| `maxTextUnits` | 1–2.000.000 |
| `maxItems` | 1–100.000 |
| `maxDurationMs` | 1–300.000 |

Se rechazan claves desconocidas, fracciones, cero, negativos, valores superiores al techo y accesores. La validación inspecciona descriptores sin ejecutar getters. Los presupuestos se copian y congelan antes de entregar la solicitud.

**Alcance importante:** estos campos son límites declarados para el handler, no un temporizador/cancelador impuesto desde el despachador. El handler debe aplicarlos al procesar texto, elementos y tiempo. La cancelación cooperativa, memoria real, concurrencia y límites de ejecución siguen siendo responsabilidad del futuro ejecutor/orquestador. El cómputo de bytes es un límite conservador del payload textual/estructural, no una medición de heap del proceso.

La fábrica `createLiteraryOperationHandlerRegistry` exige los 27 IDs soportados, rechaza handlers ausentes/no función y claves desconocidas, y devuelve un registro congelado. No ejecuta handlers al construirlo.


## Validación automatizada de límites

CI de Carpeta 3 #46349310246: typecheck y build aprobados; **637 pruebas aprobadas, 0 fallidas, 0 omitidas**. Incluye nueve regresiones nuevas para límites de payload, presupuestos y registro completo de handlers.


La fábrica del registro también inspecciona descriptores de propiedad: rechaza getters/setters, claves Symbol, propiedades no enumerables y prototipos personalizados sin ejecutar getters ni handlers durante la validación.


## Validación final del registro seguro

La revisión adicional del registro encontró un error de tipado estricto en el acceso indexado a descriptores. Se añadió una guarda explícita antes de usar cada descriptor. CI #46349457961, sobre el código corregido, aprobó typecheck, build y **639/639 pruebas** (0 fallidas, 0 omitidas).


## Ejecución controlada

El despacho sigue siendo una frontera de selección de handler, no un planificador. La administración de cola, concurrencia, deadline y cancelación se implementa en `src/literary-operation-executor.ts`; sus garantías y límites están descritos en [Ejecutor de operaciones literarias](EJECUTOR_OPERACIONES_LITERARIAS.md). El executor valida y congela la solicitud antes de encolarla y luego invoca el dispatcher con el único handler solicitado.
