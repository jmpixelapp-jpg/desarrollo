# Auditoría de continuidad técnica y permisos — 2026-12-04

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama inspeccionada:** `main`  
**Propósito:** conservar la auditoría técnica y de permisos realizada el 2026-12-04. Este documento es histórico respecto del alcance de corpus externos; no describe la autorización reafirmada el 2026-12-06.

> **Nota de vigencia (2026-12-06):** la interpretación reference-only de este informe quedó sustituida para COMPRENSIÓN-30 por la autorización del propietario y por 3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md. La autorización de Área 3 no modifica automáticamente las políticas ni workflows de Área 1 o Área 2. Las observaciones técnicas de este informe sobre jobs deshabilitados siguen siendo históricas y deben verificarse antes de cualquier cambio.

## 1. Autoridad y permiso vigente

Se inspeccionaron `PROJECT_PERMISSIONS.md`, `AGENTS.md`, `README.md` y el registro maestro `3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md`.

**Estado al corte de 2026-12-04:** la documentación de aquel momento reflejaba una política reference-only. Para COMPRENSIÓN-30, esa interpretación fue corregida y la autorización del propietario fue reafirmada el 2026-12-06. El alcance actual se encuentra en PROJECT_PERMISSIONS.md y 3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md. Las reglas de Área 1/2 no se modifican por esta autorización de Área 3.

**Nota histórica:** no utilizar esta frase como restricción operativa vigente para COMPRENSIÓN-30; aplicar la política específica actual y verificar por separado los derechos de cada fuente.

## 2. Comprobación técnica de bloqueos

Se inspeccionaron los siguientes archivos de la rama `main`:

| Componente | SHA de blob observado | Resultado |
|---|---|---|
| `1/scripts/external-corpus-policy.mjs` | `3aaf1423a1bf4fbcfca14d28d88ec7ef61f9758b` | assertion central lanza `EXTERNAL_CORPUS_OPERATION_DISABLED` |
| `1/scripts/external-corpus-policy-block.mjs` | `6f8eefbbf982332e81253aed3477a91665c3fcd7` | salida de bloqueo y código de salida 9 |
| `1/tests/external-corpus-policy-hard-stop.test.mjs` | `d055df434d836712d5c9f29b346839c5b2219871` | comprueba scripts, workflows, launchers y límites |
| `.github/workflows/area-1-authorized-corpus-training.yml` | `049a23affb1aa17f5b960f6b369b5079c8a9e7df` | job de adquisición/entrenamiento con `if: false` |
| `.github/workflows/area-1-cc0-test-corpus.yml` | `6e2c292c09bc506f21d40d538765e933a1517f13` | workflow de regresión sintética y guardas; no descarga corpus |
| `.github/workflows/area-1-common-voice-batch.yml` | `f0446741b3aee46b66984645d721908bbc919ee4` | solo build, sintaxis y pruebas de política |
| `.github/workflows/area2-external-corpus-intake.yml` | `7ff877137a249c0e47d942d36eccf7317a23a445` | job de adquisición deshabilitado con `if: false` |
| `.github/workflows/area-1-runtime-and-corpus.yml` | `ade252e4202d7dde7aff2a572caace13828925c0` | pasos de adquisición/importación/entrenamiento deshabilitados; queda una consulta de metadatos de catálogo sin descarga |

La prueba de política verifica además que los comandos heredados de Área 1 y Área 2 llaman al bloqueo central, que los launchers Windows terminan antes de ejecutar npm/node, y que los tests heredados de ingesta de corpus externo quedan excluidos del test global.

## 3. Estado de producto que no debe confundirse

El README de la rama inspeccionada declara:
- CI técnica e integración transversal aprobadas en el commit y workflows que allí se citan.
- Aceptación lingüística integral todavía en **0/30 idiomas y 0/97 variantes**.
- DATA-30 y COMPRENSIÓN-30 en **0/30** de aceptación.
- Gold humano aceptado: **0**.
- Los borradores y las muestras sintéticas no cuentan como escritos humanos ni gold.

El registro maestro mantiene como requisitos de recepción humana: 194 revisiones ciegas (dos por variante), 97 adjudicaciones y 291 documentos originales mínimos (tres por variante). Esos números son objetivos/espacios de revisión, no trabajo completado.

## 4. Hallazgos de continuidad

1. La política está reflejada en los documentos principales y respaldada por guardas de código y pruebas.
2. Los workflows históricos de adquisición/entrenamiento revisados están deshabilitados. No ejecutar sus scripts ni reactivar esos jobs.
3. La consulta de metadatos de catálogo sin descargar archivos puede mantenerse como investigación de referencia, respetando términos, cuotas y privacidad; no cuenta como evidencia humana.
4. El inventario de archivos históricos en cuarentena no se debe abrir, analizar ni reutilizar. La trazabilidad de su existencia no constituye permiso de procesamiento.
5. Un workflow verde acredita únicamente los checks que ejecutó; no acredita aceptación lingüística nativa ni recepción humana.

## 5. Próximos frentes paralelos

- **Runtime (Área 1):** cerrar brechas reales por idioma/variante, empezando por los idiomas con léxicos propios aprobados pendientes y pruebas integradas en el pipeline principal. No promover perfiles sintéticos a cobertura lingüística.
- **Escritos (Área 2):** desarrollar el flujo de recepción de obras originales aportadas directamente por autores/propietario, con consentimiento, permisos, privacidad, seudonimización y cadena de custodia. Los corpus externos no sustituyen esos originales ni el gold humano; su uso separado como datos para componentes propios de Área 3 se rige por la política reafirmada el 2026-12-06 y por los derechos de cada fuente/release.
- **Comprensión (Área 3):** continuar analizadores y contratos con fixtures originales/sintéticos; mantener resultados como candidatos hasta evaluación competente.
- **Validación humana:** preparar convocatoria y revisión doble ciega para las 97 variantes; no crear identidades, respuestas ni revisiones ficticias.
- **CI y política:** mantener los hard stops y ejecutar regresiones de código propio; verificar cada workflow por commit antes de afirmar que la integración completa está aprobada.

## 6. Criterio de cierre

No declarar terminado el Motor Literario por tener código, catálogos, pruebas sintéticas, workflows verdes o documentación. El cierre requiere puertas verificables separadas para RUNTIME-30, DATA-30 y COMPRENSIÓN-30, más revisión humana y gold donde corresponda.

**Este documento registra una auditoría de continuidad; no declara que los pendientes anteriores estén resueltos ni que se haya ejecutado una nueva suite de CI en esta sesión.**
