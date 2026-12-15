# DATA-30 — corrección de checkpoint de primera época y telemetría neuronal

**Fecha:** 2026-12-15  
**Ámbito:** exclusivamente `2/`  
**Commit de implementación:** `43526ab54fbc2dddb7ac8a7869040b1c212505f6`

## Incidente reproducido

La ejecución [DATA-30 fresh Tatoeba CC0 neural training #49490945931](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49490945931) completó la adquisición y preparación de Tatoeba CC0, la adquisición de páginas Wikisource fijadas y la conversión al contrato neuronal train-only. Falló al comenzar el entrenamiento BPE-MLP:

```
Error: El progreso de entrenamiento requiere un checkpoint de época válido.
    at reportTrainingEpoch (...)
```

La inspección del commit ejecutado (`9b1ad6232fc3e8b08963674c370988b00d7ea7dc`) identificó una condición off-by-one: el checkpoint válido de la primera época usa `nextEpoch: 1`, pero el reporter exigía `epoch >= 2`. La función confundía el número de la siguiente época reanudable con un contador de épocas ya completadas.

## Corrección aplicada

1. Se añadió `scripts/neural-training-progress.mjs` con un constructor de eventos de progreso que acepta `nextEpoch >= 1`, valida el identificador de fase/checkpoint y emite `completedEpoch` y `nextEpoch` sin ambigüedad.
2. Se restauró el reporte estructurado inmediatamente después de guardar cada checkpoint, para BPE-MLP, BPE Transformer, candidatos de caracteres y ablación IndicCorpV2.
3. La telemetría no recibe ni publica documentos, fragmentos de corpus, títulos, URLs de fuentes ni texto original.
4. Se añadió `tests/neural-training-progress.test.mjs` para primera época, épocas posteriores, valores inválidos y rechazo de identificadores inseguros.
5. No se alteraron los datos, sus licencias, los límites de muestreo, las particiones train/calibration/held-out ni los criterios de consumo efectivo.

## Validación automática disparada

El commit de implementación generó estas ejecuciones:

- [DATA-30 autoregressive neural LM smoke training #49513176095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176095): pendiente al registrar este informe.
- [DATA-30 fresh Tatoeba CC0 neural training #49513176182](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176182): en cola al registrar este informe.
- [Area 2-3 narrative integration #49513176207](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176207): pendiente.
- [Cross-area contract integration #49513176115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176115): en cola.

La suite de Área 2 descubre automáticamente los nuevos archivos `.test.mjs`; la validación final requiere que las ejecuciones terminen y que el smoke y el entrenamiento externo publiquen sus recibos.

## Criterio de cierre de esta corrección

No declarar resuelto el incidente solo por el commit o por el inicio de Actions. Se requiere:

- prueba de telemetría aprobada para `nextEpoch: 1`;
- suite completa de Área 2 aprobada;
- smoke autoregresivo completado;
- entrenamiento externo completado sin fallar en el primer checkpoint;
- recibos de muestras realmente consumidas por Tatoeba, Wikisource e IndicCorpV2 en cada optimizador;
- evaluación held-out comparable y cobertura reportada por idioma y variante exacta.

La corrección elimina el rechazo incorrecto del primer checkpoint; no afirma por sí sola que DATA-30 esté terminado ni que el modelo haya mejorado.


## Verificación posterior — 2026-12-15 10:00 UTC

- [Area 2-3 narrative integration #49513237914](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513237914), commit `9dff79c9b325099de207d727c8e1aec25c613fb3`: **success**. El job completó type-check/build, auditorías de corpus, la suite unitaria de Folder 2 y pruebas de integración 2→3. La suite incluye `neural-training-progress.test.mjs` y las pruebas de checkpoint del modelo de caracteres y de ambos modelos BPE.
- [Cross-area contract integration #49513237969](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513237969): seguía en ejecución; no se declara aprobada.
- [DATA-30 fresh Tatoeba CC0 neural training #49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300), commit `b43080f7776cf8fcc4e463c0d57ec4c1cabf3b80`: **pendiente/en cola**, sin job iniciado al consultar. Por ello, aún no existe una ejecución posterior que demuestre que Tatoeba + Wikisource + IndicCorpV2 completan el entrenamiento después de la corrección.
- [DATA-30 autoregressive neural LM smoke #49513176095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176095): continuaba ejecutando el baseline DATA-77; no es evidencia de consumo de las fuentes externas DATA-30.

### Interpretación

La corrección y la suite de Folder 2 están verificadas por CI. El cierre del incidente de entrenamiento externo sigue **pendiente de una ejecución completa** con recibos de consumo por fuente y métricas held-out. La cobertura del corpus sigue sin acreditar 97 variantes regionales ni comprensión semántica.

## Estado actualizado — 2026-12-15 10:08 UTC

Las verificaciones de integración iniciadas desde el commit de documentación a59cbcb17a1a8381341c6d4b45d7574e5fa95eb9 terminaron:

- [Area 2-3 narrative integration #49514044409](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49514044409): **success**.
- [Cross-area contract integration #49514044282](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49514044282): **success**.

El entrenamiento sigue sin cerrar:

- [DATA-30 fresh Tatoeba CC0 neural training #49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300): permanece **pending**, sin jobs asignados al consultar la API de Actions.
- [DATA-30 autoregressive neural LM smoke #49513176095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176095): permanece **in_progress** en el paso de entrenamiento de candidatos DATA-77-only; la verificación held-out todavía no comenzó.

### Diagnóstico de cobertura que no debe confundirse con entrenamiento

El informe agregado externo fechado 2026-12-08 registra una unión de presencia de corpus para los 30 idiomas base, pero no prueba cobertura de 97 variantes ni corpus narrativo equilibrado. En ese snapshot, MASSIVE aporta 479.109 ejemplos de clasificación de intención para 28 idiomas base (no cs/uk); Tatoeba registra 86.954 documentos en 20 idiomas, con 15 de bajo volumen y 10 ausentes. Esos números son evidencia histórica del recibo del 8 de diciembre, no una medición nueva ni prueba de que esos documentos se consumieron en el entrenamiento autoregresivo actual.

**Conclusión operativa:** integración técnica aprobada; adquisición multifuente y consumo por optimizadores aún sin recibo final. No se declara completado DATA-30, cobertura 30/97, comprensión ni mejora del modelo hasta obtener el artefacto de entrenamiento y sus métricas held-out.

## Resultado final del smoke autoregresivo — 2026-12-15 10:09 UTC

La ejecución [DATA-30 autoregressive neural LM smoke training #49513176095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176095) terminó con **success**. El job completó entrenamiento, verificación de calibración/evaluación held-out y generación, y eliminó los artefactos temporales privados al finalizar.

Recibo resumido impreso por el propio job:

- Modelo experimental: `0.3.0`; 15.129 documentos de entrenamiento y 191 de calibración.
- Dos candidatos comparados con calibración; el seleccionado obtuvo macro cross-entropy **3,3234**, macro unknown-target rate **0,293 %** y exactitud del siguiente carácter **22,15 %** en calibración.
- Held-out: 5.000 muestras, cross-entropy **3,4687**, perplexity **32,0957**, exactitud del siguiente carácter **19,82 %**, 40 objetivos desconocidos y **3,0085 bits/byte**.
- El job verificó 30 idiomas base y 97 pares idioma-variante tanto para calibración como para evaluación; comprobó generación en los 30 idiomas.
- En el recibo de este smoke, la única fuente externa adicional de entrenamiento fue `ai4bharat-indiccorp-v2-5k`, declarada train-only. DATA-77 aporta desarrollo/calibración/held-out según la partición documentada. No es una ejecución del corpus Tatoeba + Wikisource completo.
- `humanGold=false`, `productionEligible=false`, `rawTextPublished=false`. La generación corta por idioma y el score de siguiente carácter no demuestran comprensión semántica, calidad humana ni preparación para producción.

El job no publicó artefactos persistentes: los resultados se conservaron en los logs y los temporales se eliminaron explícitamente. La ejecución independiente [DATA-30 fresh Tatoeba CC0 neural training #49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300) seguía **pending** y sin job asignado al consultar; por tanto, no se afirma aún que los optimizadores BPE/Transformer hayan consumido Tatoeba y Wikisource con éxito.

**Lectura:** el smoke prueba que el pipeline experimental autoregresivo puede entrenar, seleccionar hiperparámetros con calibración separada, evaluar held-out y producir texto de prueba para los 30 idiomas. Es una comprobación técnica acotada, no la finalización de DATA-30.
