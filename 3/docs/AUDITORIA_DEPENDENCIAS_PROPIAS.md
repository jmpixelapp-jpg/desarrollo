# Auditoría y control de dependencias propias — Área 3

**Fecha:** 2026-11-30  
**Política rectora:** `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`  
**Ámbito de esta entrega:** imports del código fuente de `3/src/`.

## Objetivo

Convertir el mandato de desarrollo propio en una condición automatizada de CI. El código de dominio no debe importar paquetes, SDK, frameworks ni módulos funcionales de terceros. Solo se admiten:
- imports relativos a módulos propios de Área 3 (`./` y `../`);
- módulos nativos explícitos de Node.js mediante el prefijo `node:`, cuando sean necesarios.

La prueba no instala dependencias, no consulta servicios y no ejecuta programas externos.

## Control implementado

Archivo: `tests/own-code-dependency-policy.test.mjs`.

La prueba:
1. recorre recursivamente `src/`;
2. inspecciona archivos TypeScript/JavaScript;
3. identifica imports estáticos, exports re-enviados, imports dinámicos con literal y llamadas CommonJS `require()`;
4. rechaza cualquier especificador que no sea relativo ni empiece por `node:`;
5. falla con la ruta y el nombre exacto de cada dependencia prohibida.

Se ejecuta automáticamente con el script existente `npm test`, porque el script incluye `tests/*.test.mjs`.

## Alcance y límites

- Este control protege imports directos visibles en el código fuente de Área 3.
- No es un inventario completo de dependencias transitivas de herramientas de desarrollo.
- No detecta por sí solo ejecución de binarios mediante procesos, llamadas de red construidas dinámicamente, código copiado ni recursos externos descargados. Esos riesgos requieren auditorías separadas.
- No declara independencia absoluta del toolchain. `package.json` mantiene TypeScript como herramienta de compilación externa y Node.js como runtime/plataforma. La excepción está declarada en la política y no autoriza nuevas dependencias.
- No modifica el código ni los contratos de las Áreas 1 y 2.

## Criterio de aceptación

- [ ] La prueba de política pasa en CI para el commit que la incorpora.
- [ ] Cualquier import externo futuro provoca fallo de la suite.
- [ ] Una excepción requiere autorización explícita del propietario y actualización de la política; no se debe añadir una allowlist silenciosa.
- [ ] El resultado se limita a Área 3 y no se extrapola al repositorio completo.

## Estado

**Implementación añadida; validación CI pendiente.** Hasta que el workflow de este commit finalice en verde, no se afirma que el control haya pasado en ejecución real.

## Resultado de CI — commit `30d66444404712b395babaa0d1fffc63b29c7e05`

<badge>CI Área 3: SUCCESS</badge>

El workflow [Area 3 Literary Analysis Quality #46547545851](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46547545851) ejecutó typecheck, build y suite completa. Resultado: **1085/1085 pruebas aprobadas, 0 fallos**. El job incluye la prueba de política de imports y sus casos de reconocimiento de patrones. El workflow de integración Área 2→3 [#46547545876](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46547545876) también terminó SUCCESS. La integración global [#46547545859](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46547545859) también terminó SUCCESS. Los tres workflows del commit de código `30d66444404712b395babaa0d1fffc63b29c7e05` (Área 3, Área 2→3 y global) están verdes.

El resultado acredita el control estático de imports directos dentro de Área 3 en ese commit; no acredita auditoría transitiva completa ni independencia total del toolchain.
