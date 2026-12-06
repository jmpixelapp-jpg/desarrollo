# Bloqueo externo de integración — Área 2 / narrative graph envelope

**Detectado:** 2026-12-01  
**Ruta externa:** `2/src/narrative-graph-envelope.ts`, cerca de la línea 717  
**Workflow afectado:** Área 2→3 y global 1→2→3  
**Estado al corte de detección (2026-12-01):** bloqueado, requiere corrección por el área propietaria. Este registro no certifica que el bloqueo siga activo en el HEAD actual; verificar el workflow y el contrato vigente antes de usarlo como estado presente.

## Evidencia observada

La compilación TypeScript de Área 2 falla con:

```
src/narrative-graph-envelope.ts(717,5): error TS2322:
Type 'readonly JsonValue[]' is not assignable to type 'JsonValue'.
The type 'readonly JsonValue[]' is 'readonly' and cannot be assigned to the mutable type 'JsonValue[]'.
```

El código inspeccionado declara:

```ts
type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
```

y `deepFreezeJson` retorna `Object.freeze(value)`. El tipo de retorno de `Object.freeze` para arrays es readonly, incompatible con la rama mutable `JsonValue[]`.

## Cambio sugerido al área propietaria

Elegir y aplicar una sola estrategia coherente en Área 2:

1. Definir el árbol JSON como recursivamente readonly (`readonly JsonValue[]` y propiedades readonly), si el sobre y sus consumidores deben ser inmutables; o
2. Hacer que `deepFreezeJson` sea una función de efecto que retorna `void`, congelar el objeto in situ y devolver por separado el valor original ya validado, evitando declarar que un array congelado es mutable.

La primera opción representa mejor la semántica del envelope inmutable, pero debe revisarse el uso de `JsonValue` en todo el módulo antes de adoptarla.

## Riesgos

- Cambiar solo el cast para silenciar TS puede ocultar una contradicción real entre inmutabilidad runtime y mutabilidad de tipos.
- Hacer readonly el tipo puede exigir ajustar firmas que consumen JSON mutable.
- La solución debe mantener validación profunda, rechazo de ciclos, presupuestos, serialización JSON y ausencia de referencias mutables compartidas.

## Pruebas de aceptación

- typecheck/build de Área 2;
- tests de envelope: arrays y objetos anidados quedan congelados;
- rechazo de ciclos, valores no serializables y límites excedidos;
- `JSON.stringify` conserva los datos esperados;
- pruebas Área 2→3 y global 1→2→3 alcanzan las suites de integración y pasan.

## Límite de Área 3

La ruta está fuera de `3/`. Se documenta para coordinación, sin modificarla. Mientras siga fallando el typecheck, la nueva E2E de adquisición de 30 idiomas no puede ejecutarse en el workflow global. La suite local de Área 3 es independiente y ya pasó en CI #46544740772 (1082/1082).

## Estado posterior — 2026-12-01

El error TS2322 descrito arriba **no se reprodujo** en el workflow Área 2→3 #46545636433: el typecheck y build de ambas áreas pasaron, así como las pruebas de integración 2→3. Ese run falló únicamente en un test unitario de Área 2 por expectativa de versión obsoleta (`0.12.26` esperada, `0.12.27` real). Esta ficha queda como antecedente técnico, no como bloqueo activo confirmado. Reabrirla solo si un run nuevo vuelve a mostrar exactamente el TS2322.

## Reemplazo de estado por CI posterior — 2026-12-01

La CI global #46545993566 y la CI 2→3 #46545993509 confirmaron que typecheck/build y las pruebas de integración 2→3 pasan. El fallo actual de la suite de Área 2 es independiente del envelope: `2/tests/domain-extraction-audit-adapter.test.mjs:200` espera `0.12.26`, pero la implementación reporta `0.12.27`. El error TS2322 documentado originalmente no aparece en estas ejecuciones. No tratar esta ficha como bloqueo activo.
