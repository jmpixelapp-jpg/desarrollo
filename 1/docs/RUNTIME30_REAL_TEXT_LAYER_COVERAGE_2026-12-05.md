# RUNTIME-30 — reporte real de cobertura por capa sobre literatura autorizada

**Fecha:** 2026-12-05 (America/Sao_Paulo)  
**Rama:** `main`  
**Ámbito:** exclusivamente `1/` — RUNTIME-30  
**Permiso vigente:** `OWNER-CC0-PD-TEST-VALIDATION-2026-12-05`  
**Fuentes:** allowlist cerrada `1/data/external-corpus/authorized-literature-sources-v1.json` (30 fuentes para 30 idiomas).

## Objetivo del cambio

Corregir una deficiencia de observabilidad: la prueba de literatura real ya procesaba texto de fuentes autorizadas de forma temporal, pero su reporte solo exponía aceptación por el runtime y reconstrucción exacta. No distinguía si las cinco capas lingüísticas habían recibido recursos revisados y se habían ejecutado.

El reporte ahora separa explícitamente:
- ejecución completa;
- ejecución parcial;
- recurso no disponible;
- capa no ejecutada por falta de un paquete lingüístico revisado;
- validación humana independiente no realizada.

No se interpreta la lectura de texto como comprensión lingüística.

## Cambios implementados en `main`

- Commit `7bb07298683681742256fb82e77dc121f9a6b0bb`: `1/scripts/acquire-train-approved-literature-runtime30.mjs`. Añade `summarizeRuntime30LayerEvidence`, estados por fragmento y un agregado de cobertura por capa/idioma. El esquema del reporte pasa a `runtime30-real-text-validation-report/1.1.0`.
- Commit `7b45ee339c56c7f67958acfa2f5a75796375dda1`: `1/tests/acquire-train-approved-literature-runtime30.test.mjs`. Añade regresiones para ausencia de recursos, estados parciales, notas culturales y privacidad del reporte.
- El informe retiene hashes y metadatos ya permitidos, contadores y estados. No añade texto fuente, extractos, OCR, anotaciones, perfiles ni datasets.

## Qué mide la prueba con texto auténtico

La ruta dedicada descarga temporalmente solo las 30 obras incluidas en la allowlist; verifica sus derechos, identidad, locale y procedencia; lee UTF-8; procesa el texto mediante el runtime y comprueba reconstrucción exacta. El texto se mantiene en memoria y los temporales de PDF/OCR se eliminan al terminar.

**Límite del runner actual:** `executeRuntimeOnRealText` llama a `processLanguageDocument` sin entregar paquetes lingüísticos aprobados (`approvedMorphologyEntries`, `approvedSyntaxEntries`, `approvedSemanticContextEntries`, `approvedSemanticRelationEntries`, `approvedPragmaticsEntries`). Por tanto, el ensayo de texto auténtico verifica ingestión, locale, estructura, segmentación disponible y reconstrucción, pero no ejecuta análisis lingüístico profundo en esas cinco capas. El nuevo reporte lo deja visible en vez de ocultarlo.

## Las cinco capas y su criterio de lectura

1. **Morfología y sintaxis:** se resumen por separado los perfiles morfológicos, sintácticos y la reconciliación morfosintáctica. La ausencia de recursos devuelve `not-executed-no-reviewed-resource`; no se etiqueta como fallo ni como éxito.
2. **Significado contextual:** cuenta perfiles ejecutados y sus estados. Un resultado `complete` significa que se ejecutó el recurso revisado disponible, no que exista comprensión abierta para todo el idioma.
3. **Relaciones gramaticales y semánticas:** el reporte distingue reconciliación gramatical de asignación de roles semánticos. Los roles siguen dependiendo de dependencias sintácticas y marcos declarados; no se inventan argumentos.
4. **Ambigüedad, modismos, pragmática y matices culturales:** combina el ledger de reconciliación y la capa de expresiones/pragmática. Cuenta notas culturales presentes en candidatos de recursos revisados, sin copiar sus textos al reporte. Una nota no se convierte en regla universal sobre una comunidad.
5. **Validación independiente:** el ensayo técnico siempre marca `not-performed-in-this-runtime-test`, con cero casos gold, revisores y adjudicación. La certificación requiere conjuntos gold y dos revisores independientes competentes, adjudicación de una tercera persona y autenticación externa de credenciales.

## Estado que debe mantenerse honesto

- La suite sintética del repositorio prueba contratos y llamadas para los 30 tags base, pero no certifica corrección idiomática.
- La prueba temporal con literatura auténtica no crea datos derivados y no sustituye conjuntos gold.
- La aceptación lingüística acreditada se mantiene en **0/30 idiomas y 0/97 variantes**.
- Ningún resultado de este trabajo habilita entrenamiento, ajuste, modelos, perfiles estadísticos, n-gramas, datasets derivados ni incorporación de textos al producto/biblioteca.

## Verificación CI del cambio

Para el commit de pruebas `7b45ee339c56c7f67958acfa2f5a75796375dda1`, GitHub Actions inició:

| Workflow | Run | Estado observado al redactar |
|---|---:|---|
| Literatura CC0/dominio público — runtime real | [47498706263](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47498706263) | pendiente |
| Política y regresiones sintéticas | [47498706279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47498706279) | `success`: 2.266/2.266 pruebas, 0 fallidas; 9/9 controles PASS |
| Runtime y corpus Área 1 | [47498706265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47498706265) | cancelado tras pushes concurrentes posteriores |
| Integración de contratos entre áreas | [47498706320](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47498706320) | cancelada tras pushes concurrentes posteriores |

**No declarar PASS hasta consultar los resultados terminales.** No se ejecutó npm de forma local en esta sesión; la verificación ejecutable corresponde a esos workflows.

## Próximos pasos técnicos

1. Cerrar y registrar los cuatro workflows sin exponer transcripciones ni OCR en logs.
2. Preparar recursos propios y exactos por idioma/variante para morfología, sintaxis, sentidos, marcos semánticos y pragmática; los loaders deben seguir exigiendo manifiesto, hash, procedencia y revisión. Las obras autorizadas de internet no pueden convertirse en material de entrenamiento ni en anotaciones.
3. Ejecutar pruebas integradas sobre textos auténticos con esos recursos, registrar por idioma cada capa completa/parcial/no disponible y usar errores observados para corregir el runtime.
4. Construir la evaluación gold independiente por variante, gestionar doble revisión y adjudicación; mantener 0/30 hasta acreditar todo el proceso.

## Referencias internas

- `/AGENTS.md` y `/PROJECT_PERMISSIONS.md`: permiso y límites de las fuentes.
- `1/data/external-corpus/authorized-literature-sources-v1.json`: allowlist cerrada.
- `1/src/language-document-runtime.ts`: contrato público de ejecución por capas.
- `1/src/language-independent-validation.ts`: contrato de evaluación técnica gold.


---

## Adenda de política y entrenamiento — 2026-12-05

Este informe conserva el resultado histórico de la validación funcional que describió al redactarse. Su texto sobre la prohibición de entrenamiento queda **supersedido** por el permiso posterior y prevalente `OWNER-CC0-PD-TRAINING-2026-12-05`, registrado en `PROJECT_PERMISSIONS.md` y `AGENTS.md`.

Desde esta adenda, RUNTIME-30 puede entrenar un perfil estadístico privado de n-gramas Unicode con las **30 fuentes exactas** de `data/external-corpus/authorized-literature-sources-v1.json`. No se habilitan Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA ni otras fuentes fuera de esa lista. El perfil no es un modelo neuronal ni demuestra comprensión lingüística profunda. Texto fuente, perfil y reporte detallado permanecen fuera de GitHub y se eliminan del runner al finalizar.

El comando autorizado es `npm run train:approved-literature-runtime30 --prefix 1 -- --max-code-points=4000 --output=RUTA_PRIVADA/runtime30-profile.json`. La ejecución solo se considera realizada cuando exista un run verificable con los 30 idiomas entrenados y los 30 perfiles consumidos por runtime. Hasta entonces no se afirma adquisición ni entrenamiento completado. La aceptación humana permanece en 0/30 idiomas y 0/97 variantes.

