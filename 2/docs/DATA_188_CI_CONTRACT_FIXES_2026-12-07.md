# DATA-188 — corrección de contratos detectada por CI (2026-12-07)

**Área:** DATA-30 / RUNTIME-30  
**Estado:** correcciones aplicadas en rama; nueva CI en ejecución.  
**PR:** #486, draft y sin fusionar.

## Hallazgos de CI

La compilación independiente de las áreas 1, 2 y 3 pasó. Las suites unitarias posteriores detectaron incompatibilidades:

1. La prueba de frontera Common Voice aún invocaba `assertArea2CommonVoicePreparedRecords` sin `allowedTags`, y el registro de prueba no incluía las nuevas declaraciones obligatorias de tag explícito y lengua base.
2. El adaptador de perfiles estadísticos de RUNTIME-30 emitía `sourceKind: runtime-observation`, aunque el contrato y las pruebas identifican estos perfiles de entrenamiento autorizado como `authorized-statistical-profile`. Eso hacía que las pruebas no reconocieran la evidencia estadística y fallaran los casos de fallback base/regional y alias noruegos.

## Correcciones aplicadas

- La prueba DATA-30 carga `data/source-corpus-intake/target-registry.json` y deriva de allí la lista canónica de 97 tags; no usa una lista artificial.
- El registro Common Voice de prueba declara `languageTag`, `sourceLanguageCode`, `baseLanguage` y `languageTagWasExplicit` explícitamente.
- Todas las aserciones de rechazo (hash, versión, URL y audio) vuelven a ejecutarse con la allowlist canónica, por lo que siguen probando las defensas posteriores al nuevo preflight.
- RUNTIME-30 clasifica el resultado de perfiles estadísticos de corpus autorizado como `authorized-statistical-profile`, sin cambiar su contenido ni elevarlo a parse revisado. Sigue siendo evidencia distributiva provisional, no interpretación lingüística validada.

## Commits

- `a1f98f573d07a17f404f7aed48cc1b073f7a0093` — clasificación correcta de evidencia estadística en RUNTIME-30.
- `6b8a30221028e3677539203bba70d00f2fadbe27` — prueba DATA-30 alineada con el registro canónico 30/97.

## Validación

Los fallos observados corresponden al head previo a estas dos correcciones. La nueva ejecución de CI está en curso; no se declara PASS hasta que las suites de las tres áreas y las pruebas de integración terminen.

## Adquisición y entrenamiento externo

Esta corrección no descarga ni incorpora corpus externos. Common Voice v27.0 continúa registrado con 13 tags con evidencia de publicación, todos con `imported=false`. No hay que contar esa evidencia como adquisición ni como entrenamiento. La ingesta real debe procesar solo el texto CC0 autorizado y conservar manifiestos, hashes y particiones privadas. PleIAs permanece bloqueado para adquisición íntegra por la limitación del lector de row groups.

## Próximos pasos

1. Confirmar CI del nuevo HEAD y corregir los fallos restantes.
2. Auditar la ruta de adquisición de Common Voice y sus manifiestos por locale.
3. Habilitar preparación/entrenamiento solo sobre paquetes efectivamente disponibles y verificados.
4. Continuar en paralelo la integración DATA-30 → COMPRENSIÓN-30 y los perfiles de RUNTIME-30, distinguiendo datos reales, propios y sintéticos.
