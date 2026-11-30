# Informe de ejecución narrativa serializable — 0.12.15

**Área:** 2 — Inteligencia narrativa  
**Paquete:** 0.12.15  
**Contrato de informe:** `narrative-execution-report.v1.0.0`  
**Runner:** 0.2.0  
**Contrato común:** 1.0.0, sin cambios

## Objetivo

Permitir que el caller persista, transfiera y vuelva a consumir el resultado terminado del runner sin reconstruirlo a partir de logs ni separar manualmente etapas y artefactos. El informe conserva el identificador de ejecución, estado global, etapas, métricas, diagnósticos, artefactos, productor, proyecto y revisiones documentales.

## API pública

```ts
serializeNarrativeExecutionReport(run: NarrativeExecutionRun): string

deserializeNarrativeExecutionReport(
  serialized: string
): NarrativeExecutionReportEnvelope
```

La envoltura contiene:

```ts
interface NarrativeExecutionReportEnvelope {
  producer: "narrative-execution-report";
  contractVersion: "1.0.0";
  run: NarrativeExecutionRun;
}
```

El módulo está exportado desde `src/index.ts`. La capacidad anunciada por el adaptador es `narrative-execution-report.versioned-json-roundtrip`.

## Validación y garantías

- Solo JSON de datos: primitivas, arrays densos y registros planos. Se rechazan ciclos, funciones, `undefined`, símbolos, getters/setters, propiedades no enumerables, prototipos especiales, números no finitos y `-0` (que JSON normalizaría).
- Se validan la envoltura y la versión exactas, los estados admitidos, identificadores, contadores enteros seguros, duraciones finitas, límites de arrays y diagnósticos.
- Se comprueban IDs únicos de etapa/artefacto, proyecto de cada artefacto y coherencia bidireccional entre `producedBy`, `producedArtifactIds` y etapas completadas. Los artefactos de entrada conservan `producedBy: "caller"`.
- Se copia y congela la estructura recibida; la serialización no modifica el objeto de ejecución original y la deserialización devuelve estructuras independientes e inmutables.
- Las advertencias y omisiones conservan orden y multiplicidad; no se deduplican porque pueden representar observaciones distintas.
- Los mapas de revisión se conservan por `documentId`; las entradas se validan como revisiones enteras no negativas.
- Límites: 50 etapas, 500 artefactos, 2.000 diagnósticos por colección, 250.000 nodos JSON, profundidad 40 y 50.000.000 unidades UTF-16 para entrada y salida serializada.

## Semántica y límites

El contrato transporta el informe que produjo el runner; no crea persistencia, almacenamiento, caché, recuperación tras reinicio, reintentos ni firmas criptográficas. No autentica al productor anfitrión ni cambia la propiedad de los artefactos: `producedBy` es trazabilidad declarada por el runner, no una prueba criptográfica. Tampoco convierte un estado `partial` en `complete` ni resuelve la autenticidad de la evidencia. La integración del callback real de auditoría y de sus nueve dominios sigue siendo responsabilidad del host.

Los documentos parciales y sus gaps se serializan literalmente, manteniendo la distinción entre cobertura de evidencia y completitud semántica. Los informes de ejecuciones fallidas/canceladas se pueden transportar si cumplen el contrato; no se inventan artefactos no publicados.

## Pruebas

Se añadieron verificaciones de ida y vuelta usando una ejecución del runner con el handler de auditoría y callback fixture: versión, estado, revisión, productor, relación etapa-artefacto, IDs documentales, inmutabilidad y serialización determinista. También se prueban versión desconocida, procedencia de etapa rota, revisión inválida, JSON malformado, campos extra, ciclos y repetición válida de advertencias.

## Validación CI final

- **PR:** [PR #70](https://github.com/jmpixelapp-jpg/desarrollo/pull/70) (abierto, aún no fusionado).
- **Commit validado:** `4eb6fafb1e0ef968b7f64d36e487e02fe3f8b927`.
- **CI Área 2→3:** [CI Área 2→3 #46363235653](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363235653), success; typecheck/build; Área 2 476/476, Área 3 863/863 e integración 12/12.
- **CI global:** [CI global #46363235648](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363235648), success; typecheck/build; Área 1 488/488, Área 2 476/476, Área 3 863/863 e integración 18/18.
- La primera ejecución encontró tres expectativas de versión/capacidad obsoletas; quedaron corregidas antes de esta validación final.



## Nota posterior de integración

La CI del commit de código/pruebas `4eb6fafb1e0ef968b7f64d36e487e02fe3f8b927` aprobó todas las suites y compilaciones descritas arriba. Tras el commit documental `33cbe9fa850ac514decf09ea54212f5f1a8fa889`, los workflows de revalidación `46363433866` y `46363433927` fallaron durante el typecheck de la base combinada en `3/src/narrative-subplot-finding-adapter.ts` (líneas 15–16). No es un archivo de este PR. El PR queda abierto a la espera de la corrección correspondiente en el área propietaria.


## Revalidación final sobre la base actualizada

La rama actual (`7acf13f7b399a34f6fb696fba70fa8461b0cc91b`) volvió a pasar ambos workflows tras actualizarse la base:

- [CI Área 2→3 #46363724302](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363724302): success; Área 2 476/476, Área 3 863/863, integración 12/12 y typecheck/build.
- [CI global #46363724318](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363724318): success; Área 1 488/488, Área 2 476/476, Área 3 863/863, integración global 18/18 y typecheck/build.
- El fallo externo de sintaxis referido en la nota posterior se produjo sobre una base temporal anterior; no se reproduce en la base actual. No se modificó ninguna ruta de Área 3.


## Resultado de la reejecución más reciente

Head `fdba5bf7536fade1f9b2de59829ee83ea6d0f5c9` (documentación únicamente). Typecheck/build y Área 2 476/476 pasaron; Área 1 491/491 pasó. Área 3 terminó 862/863 por una sola expectativa fuera de alcance en `3/tests/text-quality.test.mjs:455` (esperaba 28, recibió 3). La integración 2→3 12/12 y global 18/18 pasaron. No se modificó Área 3. El CI totalmente verde registrado para head `7acf13f7b399a34f6fb696fba70fa8461b0cc91b` sigue siendo un resultado histórico válido; en el head más reciente, el workflow global no queda verde por esa falla ajena al PR.


## CI definitiva del head actual

Head `d8b01b345961c56265639ee28cba7b7c5a78598f`:

- [Área 2→3 #46364101894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46364101894): success; typecheck/build, Área 2 476/476, Área 3 864/864, integración 12/12.
- [Global #46364101943](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46364101943): success; typecheck/build, Área 1 491/491, Área 2 476/476, Área 3 864/864, integración 18/18.

La prueba aislada que falló en una reejecución intermedia no se reproduce en el head definitivo. No se modificó código fuera de `2/**`.


## Extensión retrocompatible posterior — razones estructuradas 0.12.16

El runner 0.3.0 incorpora reasonCodes? en etapas y ejecución. Estos arrays son opcionales dentro del informe wire 1.0.0: los informes históricos sin la extensión siguen siendo válidos. Cuando están presentes, el deserializador valida cada código contra el catálogo cerrado y comprueba que el agregado de ejecución incluya todas las razones de las etapas. La semántica completa y el inventario de 15 códigos se documentan en docs/CODIGOS_RAZON_EJECUCION-0.12.16.md.


## Validación posterior de la extensión de razones — 0.12.16

El runner 0.3.0 y la extensión retrocompatible de reasonCodes pasaron ambos workflows en el commit `12be7fe5d4124b027843cc86c21738963dc82035`:

- [Área 2→3 #46365886940](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46365886940): typecheck/build, Área 2 483/483, Área 3 868/868, integración 13/13.
- [Global #46365886964](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46365886964): typecheck/build, Área 1 506/506, Área 2 483/483, Área 3 868/868, integración 19/19.

Se corrigió antes de la validación una exportación faltante del runner detectada por TS2724 en la ejecución inicial.
