# Detección coordinada de sujetos implícitos (0.11.2)

## Objetivo

Extender el extractor experimental de sujetos gramaticales implícitos para localizar formas enumeradas de primera persona que aparecen inmediatamente después de un coordinante, sin limitar el análisis al inicio de la oración.

## Perfiles

- Español: coordinantes `y`, `e`, `pero`.
- Portugués: coordinantes `e`, `mas`, `porém`.

El coordinante debe ir seguido directamente por una forma finita presente en el inventario del idioma. No se intenta completar paradigmas mediante sufijos.

## Datos y trazabilidad

Los nuevos candidatos indican:

- `subjectPosition: "unexpressed-after-coordinator"`.
- Perfil `es-first-person-coordination-v1` o `pt-first-person-coordination-v1`.
- Evidencia literal del verbo y offsets UTF-16 absolutos.
- Referente sin resolver: `referentEntityIds: []`, `referentResolution: "unresolved"`.
- Estado `candidate`, nunca identidad confirmada.

El adaptador anuncia la capacidad `implicit-subject-candidates.coordinated-first-person`.

## Abstención y límites

- No se genera candidato cuando el coordinante va seguido de un pronombre explícito (`y yo volví`) o de un nombre.
- No se considera coordinante inicial de oración suficiente: debe existir contenido previo dentro de la misma oración.
- No se analiza la sintaxis completa, la correferencia ni los cambios de focalización.
- Las coordinaciones con adverbios, sujetos explícitos interpuestos, elipsis o estructuras complejas quedan fuera.
- Las formas homógrafas del imperfecto singular se excluyen. En particular, `estava` portugués coincide en primera y tercera persona singular y no debe clasificarse como primera persona.

## Pruebas incorporadas

Seis pruebas cubren:
1. Predicado coordinado de primera persona en español.
2. Predicado coordinado de primera persona plural en portugués.
3. Pronombre explícito después del coordinante.
4. Abstención ante `estava` portugués.
5. Detección coordinada tras un adverbio inicial.\n6. Rechazo de coordinantes al inicio de oración.

Se amplía además la prueba de capacidades del adaptador.

## Verificación

Los cambios y pruebas se han escrito en la rama de trabajo. No se ha ejecutado `npm test`, `npm run typecheck` ni `npm run build` en este entorno; por tanto, no se declara la suite aprobada. La revisión estática de esta entrega debe preceder a cualquier fusión.

Versión del extractor: `0.1.4`.\n\n## Archivos

- `src/implicit-subject-candidates.ts`: perfiles, posiciones y detección coordinada.
- `src/adapter.ts`: capacidad anunciada y versión 0.11.2.
- `package.json`: versión 0.11.2.
- `tests/implicit-subject-candidates.test.mjs`: pruebas positivas y negativas.
