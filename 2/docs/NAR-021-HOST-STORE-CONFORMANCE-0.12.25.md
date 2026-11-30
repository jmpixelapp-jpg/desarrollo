# NAR-021 — Suite de conformidad del puerto de almacenamiento host (0.12.25)

**ID estable:** `2-NAR-021-ACTION-RELATION-GRAPH-STORE-CONFORMANCE-01`  
**Contrato probado:** `NarrativeActionRelationGraphHistoryStoragePort` 1.0.0  
**Paquete runtime:** 0.12.25 (sin cambios de API pública)  
**Estado:** suite reutilizable añadida; ejecución CI pendiente para este commit.

## 1. Propósito

El puerto CAS de Área 2 ya coordina carga y escritura, pero el backend durable pertenece al anfitrión. Para que la integración no se apruebe solo por implementar dos métodos con los nombres correctos, esta entrega añade una suite de conformidad reutilizable y de caja negra.

La suite no implementa almacenamiento ni reemplaza el backend. El host inyecta una fábrica de clientes que apunten al mismo almacén y ejecuta las mismas comprobaciones contra su adaptador real.

## 2. Archivos

- `tests/helpers/narrative-action-relation-graph-history-storage-port-conformance.mjs`: función `runNarrativeActionRelationGraphHistoryStoragePortConformance({ createClient, projectIdPrefix })`.
- `tests/narrative-action-relation-graph-history-storage-port-conformance.test.mjs`: pruebas de la suite contra un backend en memoria correcto, un backend que ignora tokens obsoletos y una fábrica que devuelve clientes aislados en vez de compartir almacenamiento.
- Este documento: contrato de uso, criterios y límites.

La suite es herramienta de prueba y no se exporta desde `src/index.ts`, no cambia el runtime de producto y no añade imports entre áreas.

## 3. Uso desde el anfitrión

El host debe proporcionar una fábrica que cree clientes nuevos sobre el mismo almacén persistente:

```js
import {
  runNarrativeActionRelationGraphHistoryStoragePortConformance
} from "./tests/helpers/narrative-action-relation-graph-history-storage-port-conformance.mjs";

const result = await runNarrativeActionRelationGraphHistoryStoragePortConformance({
  createClient: () => projectHistoryRepository.createStoragePortClient(),
  projectIdPrefix: "ci-history-adapter"
});

console.log(result.passed, result.checks);
```

Cada ejecución utiliza dos proyectos de prueba aislados (`<prefix>:primary` y `<prefix>:isolated`). El prefijo debe ser único por ejecución para no colisionar con datos existentes. El backend de pruebas debe usar un namespace/base de datos efímero o limpiar esas claves al finalizar.

La fábrica se invoca varias veces. No debe crear almacenes independientes: los clientes deben compartir el mismo backing store. Para comprobar una caída real de proceso, el anfitrión además debe ejecutar una prueba adicional que cierre y vuelva a abrir el backend/worker/servidor; una segunda instancia cliente dentro del mismo proceso no acredita por sí sola recuperación tras reinicio del proceso.

## 4. Comprobaciones ejecutadas

| Comprobación | Criterio |
|---|---|
| Lectura inicial por proyecto | Dos projectId nuevos devuelven `not-found` y token `null` |
| Alta atómica y lectura completa | CAS con token null devuelve `committed`; una lectura posterior devuelve el mismo token y todo el estado |
| Cliente independiente | Un segundo cliente observa estado y token persistidos por el primero |
| Aislamiento | Escribir el proyecto B no modifica token ni estado del proyecto A |
| Rotación de token | Cada CAS exitoso devuelve token distinto al esperado |
| Token obsoleto | Un CAS con versión anterior devuelve `conflict` y no altera estado/token |
| Carrera CAS simultánea | Dos clientes que usan el mismo token producen exactamente un `committed` y un `conflict` |
| Clave/estado cruzados | No se confirma un estado cuyo `state.projectId` no coincide con la clave de proyecto |

La función devuelve un informe inmutable con contrato, prefijo, identificadores de comprobaciones y total aprobado; ante un incumplimiento arroja un error con la comprobación que falló.

## 5. Qué no demuestra

- No demuestra fsync, replicación, consistencia ante particiones ni durabilidad después de pérdida eléctrica.
- No sustituye pruebas de cierre abrupto/reinicio real del proceso.
- No autentica usuarios ni autoriza miembros a acceder a proyectos; el puerto no recibe un principal de usuario. El host debe aplicar autorización antes de llamar a CAS/read.
- No verifica cifrado, backup/restore, retención, cuotas ni migraciones.
- El backend en memoria solo verifica que la suite detecta contratos correctos/incorrectos; no debe presentarse como evidencia de producción.

## 6. Criterio de aceptación de la integración anfitriona

El adaptador del host solo puede declararse integrado cuando:

1. pase esta suite contra el backend/almacén real de la aplicación;
2. pase la suite después de recrear el cliente y en una segunda ejecución tras reiniciar el proceso/servicio;
3. existan pruebas de autorización entre dos usuarios/proyectos distintos;
4. pruebe cierre durante escritura, pérdida de confirmación y recuperación/replay;
5. pruebe backup y restauración, corrupción, migraciones y comportamiento de cuotas;
6. conserve los resultados y el SHA/versión del backend en la bitácora del anfitrión.

Hasta que eso ocurra, NAR-021 mantiene estado **PARCIAL** y la persistencia física del producto sigue pendiente.


## Validación CI del kit (2026-11-30)

SHA probado: `1fdd65f824523ae70b893c09d49e5a0803614578`.

- Área 2→3 [#46538026641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026641): success; Área 2 638/638, Área 3 1058/1058, integración 15/15; typecheck/build; fallos 0 y omitidas 0.
- Global [#46538026615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026615): success; Área 1 850/850, Área 2 638/638, Área 3 1058/1058, E2E 21/21; typecheck/build; fallos 0 y omitidas 0.

