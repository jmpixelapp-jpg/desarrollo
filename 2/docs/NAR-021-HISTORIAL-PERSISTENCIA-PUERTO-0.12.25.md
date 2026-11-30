# NAR-021 — Puerto transaccional para persistir y recuperar historial (0.12.25)

**ID estable:** `2-NAR-021-ACTION-RELATION-GRAPH-STORE-PORT-01`  
**Paquete:** 0.12.25  
**Contrato del puerto:** 1.0.0  
**Adaptador:** 0.1.0  
**Estado:** implementado y cubierto por pruebas del puerto; las garantías de durabilidad del backend real solo pueden confirmarse cuando el anfitrión conecte su almacén.

## 1. Objetivo y separación de responsabilidades

La versión 0.12.24 producía un estado histórico inmutable y serializable, pero dejaba la carga/guardado transaccional en el caller. Esta entrega añade un puerto de almacenamiento inyectado y un coordinador que restaura el estado, aplica un grafo y publica el siguiente estado mediante compare-and-swap (CAS).

Área 2 no elige ni implementa IndexedDB, SQLite, archivos, servidor ni otro backend. No importa código de otras áreas, no abre conexiones y no accede a estado global. El anfitrión proporciona las dos operaciones del puerto.

## 2. API pública

Archivo: `src/narrative-action-relation-graph-history-store.ts`.

- `loadNarrativeActionRelationGraphHistoryFromStore({ projectId, store })`: lee el estado del proyecto, comprueba contrato, secuencias, snapshots, revisiones y deltas, y devuelve un grafo de historial independiente e inmutable. Si no existe registro, devuelve un estado vacío de secuencia 0; la lectura no escribe.
- `appendNarrativeActionRelationGraphHistoryToStore({ projectId, graph, store, ...budgets })`: valida el grafo y budgets antes de consultar al almacén, restaura el historial actual, calcula el append y lo guarda con CAS.
- `validateNarrativeActionRelationGraphHistoryState({ history, projectId })`: valida/rehidrata datos serializados sin confiar en sus objetos o referencias originales.

Resultados del append:
- `committed`: el puerto confirmó una escritura atómica y durable y devolvió un token nuevo.
- `already-present`: el grafo ya estaba en el historial; no se escribe una segunda secuencia.

## 3. Contrato del puerto

`NarrativeActionRelationGraphHistoryStoragePort` recibe un `projectId` y expone:

1. `read(projectId)`: devuelve `not-found` con token `null`, o `found` con el estado persistido y un token opaco de versión.
2. `compareAndSwap({ contractVersion, projectId, expectedVersionToken, nextState })`: debe comparar el token y sustituir el estado completo en una sola transacción. Devuelve `conflict` si el token ya cambió o `committed` con un token nuevo si guardó durablemente.

Reglas obligatorias del backend:
- La lectura y escritura quedan aisladas por proyecto y sujetas a autorización del anfitrión.
- La comparación y la sustitución son atómicas: no existe ventana entre comparar y escribir.
- Cada commit exitoso cambia el token, incluso si la secuencia se reinicia por una migración que el host admita.
- `committed` solo se emite después de confirmar durabilidad conforme a las garantías del almacén.
- Un conflicto no modifica el estado.
- El almacén no debe aceptar escrituras sin validar permisos/propiedad del proyecto; el token no sustituye autenticación.
- Backups, cifrado, cuotas, política de retención y restauración física corresponden al anfitrión.

El token es opaco para Área 2. Puede ser una versión de fila, ETag o revisión transaccional que el backend ya ofrezca; no se interpreta como dato narrativo.

## 4. Concurrencia y reintentos

Por defecto se permiten 8 intentos CAS; el caller puede fijar de 1 a 32. Ante `conflict`, el coordinador vuelve a leer el estado más reciente y recalcula el append desde esa base:

- Dos escritores que intentan guardar el mismo grafo convergen en una sola entrada; el segundo reconoce `already-present`.
- Dos escritores con grafos distintos conservan ambos cambios en secuencias consecutivas, siempre que las reglas de revisión lo permitan.
- Si se agotan los intentos, se lanza `NarrativeActionRelationGraphHistoryStorageConflictError`. El caller debe volver a leer y decidir si reintenta.
- Un error de transporte/almacén durante CAS se propaga. El resultado puede ser incierto si el backend guardó pero se perdió la confirmación; el caller debe recargar. La repetición es segura porque el append ya es idempotente.

No se crea cola, worker, timer ni reintento en segundo plano.

## 5. Recuperación tras reinicio

El host persiste el estado JSON completo al confirmar CAS. Tras reiniciar:
1. El host restaura/lee el registro del proyecto y entrega su resultado al puerto.
2. `loadNarrativeActionRelationGraphHistoryFromStore` valida el sobre completo y devuelve una copia congelada.
3. Si faltan datos, el contrato es inválido, la cadena de secuencias está rota, los deltas no cuadran o el estado pertenece a otro proyecto, la carga falla de forma explícita; no repara ni descarta entradas silenciosamente.
4. El host puede volver a pasar el estado a la etapa DAG o usar el coordinador para el siguiente append.

La validación estructural no vuelve a cotejar extractos con el manuscrito histórico si el host no conserva y proporciona ese snapshot textual.

## 6. Presupuestos y fallos

Se mantienen los límites absolutos de historial definidos en 0.12.24 (500 snapshots, 100.000 aristas, 50.000 nodos y 10.000 resúmenes documentales). Los presupuestos de append se aplican antes de la primera lectura; un grafo de otro proyecto o un presupuesto inválido no toca el almacén.

Los formatos inesperados de respuestas del host generan `NarrativeActionRelationGraphHistoryStorageProtocolError`. Un token de commit igual al token esperado se rechaza porque no acredita una nueva versión.

## 7. Pruebas

`tests/narrative-action-relation-graph-history-store.test.mjs` incluye 14 escenarios:
- estado ausente y carga recuperada desde JSON;
- persistencia de un único estado;
- idempotencia al repetir el mismo grafo;
- dos escrituras concurrentes del mismo grafo;
- dos escrituras concurrentes con revisiones humanas distintas;
- pérdida de la confirmación posterior a un commit y recuperación por lectura/replay;
- estado corrupto o de otro proyecto;
- token no renovado;
- conflictos agotados y límites de reintentos;
- respuestas malformadas, graph/budget inválidos antes de acceder al almacén.

Los escenarios de concurrencia usan un puerto en memoria con CAS atómico de prueba. Demuestran el comportamiento del coordinador frente a ese contrato; no demuestran que el backend real del anfitrión sea durable o transaccional.

## 8. Fuera de alcance / integración pendiente

No se implementa un backend concreto. El siguiente consumidor debe adaptar su almacén de proyectos al puerto, garantizar el aislamiento/autorización, probar cierres reales y commits de recuperación, pérdida de respuesta, corrupción, backup y restauración. No se marca como terminada la persistencia física del producto hasta que ese adaptador anfitrión exista y se pruebe en el entorno real.

Tampoco se amplían las familias del grafo narrativo, no se realiza compaction/poda, y no se infieren identidad, sintaxis, causalidad ni canon.


## Validación CI final — 0.12.25

- [Área 2→3 #46535853723](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46535853723): success; typecheck/build; Área 2 635/635, Área 3 1054/1054, integración 15/15; fail 0, skipped 0.
- [Matriz global #46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437): success; typecheck/build de las tres áreas; Área 1 842/842, Área 2 635/635, Área 3 1054/1054, E2E 21/21; fail 0, skipped 0.

El coordinador CAS se probó con store in-memory; estos workflows no certifican por sí mismos la durabilidad de un backend real del anfitrión.


## 9. Suite reutilizable de conformidad del puerto host

Archivo `tests/helpers/narrative-action-relation-graph-history-storage-port-conformance.mjs`. El host entrega `createClient()` y un prefijo temporal para proyectos de prueba. La factory debe devolver handles distintos conectados al mismo backend.

La suite verifica ocho invariantes: forma exacta de respuesta, lectura `not-found`, primer CAS y readback completo, visibilidad desde otro handle, aislamiento por projectId, rotación de token, stale token sin escritura, exactamente un ganador de dos CAS simultáneos y rechazo de un estado cuyo projectId no coincide. Rechaza objetos de clase no plana, accesores, claves Symbol y campos extra, de acuerdo con el parser estricto del adaptador.

Pruebas que validan el propio helper:
- fake correcto: pasa las ocho comprobaciones;
- fake que ignora expectedVersionToken: el helper lo rechaza;
- factory con un almacén nuevo por cliente: el helper detecta que no hay estado compartido.

El runner no certifica durabilidad tras caída/reinicio físico, seguridad de credenciales, permisos, cifrado, backup/restore ni cuotas. La integración real deberá ejecutar el helper contra el backend del anfitrión y añadir pruebas de reinicio de proceso.


## 10. Validación CI del runner de conformidad — 0.12.25

SHA de helper, tests y documentos: `1fdd65f824523ae70b893c09d49e5a0803614578`.

- [Área 2→3 #46538026641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026641): success; typecheck/build; Área 2 638/638, Área 3 1058/1058, integración 15/15; fail 0, skipped 0.
- [Matriz global #46538026615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026615): success; typecheck/build 1–3; Área 1 850/850, Área 2 638/638, Área 3 1058/1058, E2E 21/21; fail 0, skipped 0.

