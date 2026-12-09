# DATA-187 — entrenamiento autoregresivo con corpus externos autorizados

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30  
**Workflow de evidencia:** [DATA-30 autoregressive neural LM smoke training](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48267185200)  
**Commit validado:** `3a24752c7950a4227adf59898108e22595bf2165`

## Objetivo

Conectar fuentes externas autorizadas al entrenamiento real del modelo autoregresivo de caracteres Unicode de DATA-30, manteniendo particiones, licencias, procedencia y privacidad. Corregir además la selección de muestras para que una fuente no desplace silenciosamente a las demás dentro de cada idioma/variante.

## Fuentes y preparación

| Fuente | Licencia | Registros preparados | Aporte al entrenamiento |
|---|---|---:|---:|
| Corpus original del proyecto | Original propio | 457 documentos train | 14.076 muestras |
| Tatoeba CC0, snapshot 2026-12-08 | CC0-1.0 | 86.954 documentos, 20 idiomas base | 2.295 muestras |
| MASSIVE 1.1 | CC BY 4.0 | 479.109 registros; 333.906 en train | 7.629 muestras |

- Tatoeba: SHA-256 del export oficial `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`. Sus 86.954 textos aceptados aportan 20 idiomas base; el export no declara variantes regionales explícitas.
- MASSIVE 1.1: SHA-256 del archivo oficial `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`. El origen ofrece 29 locales y 28 idiomas base. No cubre checo ni ucraniano. Se excluyeron 1.407 utterances de train inferiores a cuatro puntos de código Unicode; se admitieron 332.499 documentos para el LM.
- Las particiones validation/test de MASSIVE no se incorporan al entrenamiento autoregresivo. Tatoeba se importa únicamente desde el export CC0 oficial.
- Los ficheros de texto y artefactos privados se eliminan al terminar el workflow. No se publican textos fuente, IDs de hablante, datos demográficos ni audio.

## Corrección de muestreo

Antes de DATA-187, el muestreador agrupaba por locale y conservaba el orden de entrada. Como el corpus original se añadía antes de los externos, podía consumir el presupuesto de un locale antes de llegar a Tatoeba o MASSIVE.

Ahora el muestreo hace round-robin por **locale exacto y fuente**. El informe registra `trainingSamplesBySource` y el workflow falla si Tatoeba o MASSIVE no aportan muestras efectivas. Se añadió una regresión que verifica reparto 50/50 entre dos fuentes para un mismo locale.

## Entrenamiento ejecutado

Se entrenaron y compararon tres candidatos, seleccionando únicamente con calibration/validation:

- `baseline-v0.2`
- `expanded-vocabulary-context-v0.3`
- `multilingual-balanced-long-context-v0.4` — seleccionado

Configuración seleccionada:

- Vocabulario: 4.096 puntos de código.
- Embedding: 12; capa oculta: 24; contexto: 16.
- 3 épocas; learning rate 0,025.
- 24.000 muestras de entrenamiento, repartidas así:
  - MASSIVE: 7.629.
  - Tatoeba: 2.295.
  - Corpus original del proyecto: 14.076.

## Evaluación retenida

El workflow terminó correctamente con:

- 5.000 muestras de evaluación retenida.
- Cross-entropy: **3,9530**.
- Perplexity: **52,09**.
- Exactitud de siguiente carácter: **16,66 %**.
- Targets desconocidos: **38**.
- Media macro por idioma (30): exactitud **17,55 %**, unknown-target rate **0,44 %**.
- Media macro por variante (97): exactitud **17,49 %**, unknown-target rate **0,76 %**.
- Comprobaciones de generación: **30/30 idiomas base**.

La exactitud de siguiente carácter sigue siendo baja; japonés, chino y tailandés son déficits prioritarios. El resultado acredita una ejecución experimental reproducible, no comprensión lingüística, razonamiento narrativo ni calidad de generación aceptable para producción.

## Validación y límites

- Workflow DATA-30 autoregressive, run `48267185200`: **success**.
- Workflow Area 2–3 narrative integration, run `48267185123`: **success**, incluyendo build independiente de carpeta 2, auditoría de corpus externo, suite de carpeta 2, suite de carpeta 3 e integración real 2→3.
- La prueba de muestreo falló inicialmente porque el fixture solicitaba 10 muestras y el modelo exige un mínimo de 100. Se corrigió a 200 candidatos y presupuesto de 100, con reparto 50/50; la suite de carpeta 2 volvió a pasar.
- La validación transversal de contratos entre áreas seguía ejecutándose al redactar esta ficha.

Este modelo permanece experimental: `humanGold=false`, `productionEligible=false`, `rawTextPublished=false`. Los corpus externos son train-only y no se consideran gold ni sustituyen la evaluación específica de las 97 variantes.
