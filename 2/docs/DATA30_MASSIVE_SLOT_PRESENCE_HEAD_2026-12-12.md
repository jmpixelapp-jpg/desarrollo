# DATA-30 — cabeza neuronal auxiliar de presencia de slots MASSIVE

**Fecha:** 2026-12-12  
**Ámbito:** exclusivamente `2/`  
**Estado del código:** implementado; compilación, suite de Área 2 e integración cruzada aprobadas.  
**Estado del aprendizaje:** entrenamiento completo de esta cabeza pendiente de ejecución en GitHub Actions; todavía no hay métricas que permitan afirmar mejora.

## Cambio implementado

Se añade `scripts/train-massive-slot-presence-neural-head.mjs` y se integra en `scripts/train-massive-intent-neural-head.mjs`. La ejecución produce una segunda cabeza neuronal auxiliar, independiente del clasificador de intención, para predecir qué tipos de slot aparecen en cada enunciado.

La salida es multietiqueta: cada tipo de slot tiene una probabilidad independiente. **No** predice los límites o posiciones del fragmento de texto que materializa el slot; por tanto, no se presenta como etiquetador de spans ni como comprensión narrativa.

## Uso de datos y límites contra fugas

- La lista de tipos de slot entrenables y sus pesos se deriva únicamente de la partición `train`.
- Los gradientes usan ponderación positiva por soporte de tipo de slot y por locale; los ejemplos de menor soporte reciben mayor contribución, con límites explícitos.
- El checkpoint se selecciona con `validation`; el umbral de decisión se calibra únicamente en `validation`.
- `test` se evalúa después de seleccionar checkpoint y umbral. No participa en entrenamiento, selección de época ni calibración.
- Se informan métricas micro/macro y desglose por los locales e idiomas base disponibles, junto con soporte por tipo de slot.
- El bundle mantiene compatibilidad con el clasificador de intención ya existente e incorpora la cabeza de slots bajo `slotTypePresence`. Se conservan el SHA-256 de la adquisición, versión, licencia y atribución del dataset.

## Privacidad y licencia

La fuente sigue siendo MASSIVE 1.1, con licencia declarada CC BY 4.0 y atribución de Amazon / FitzGerald et al. El texto de los enunciados y los identificadores de trabajadores no se serializan en el modelo; se conservan solo parámetros, etiquetas y métricas agregadas en el workspace privado efímero del runner. La importación mantiene train/validation/test separados.

## Validación disponible a esta fecha

- Commit de implementación: `dbe614d6234a1f3892ecfcffca230371eff45aad`.
- Commit de integración con el entrenador: `eedc5dc83ca515fc7b0098059fbfa66b32ac25a4`.
- Commit de pruebas: `d06902769ac5bee48029f7e3c3ebd33f09b14cd5`.
- La ejecución [Area 2-3 narrative integration #48968613125](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48968613125) terminó SUCCESS. La compilación independiente de `2/`, la suite de tests de `2/`, la suite de `3/` y las pruebas de integración `2/ → 3/` pasaron.
- La ejecución [MASSIVE 1.1 #48968613144](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48968613144) fue creada por el push, pero seguía en estado pendiente sin job asignado al redactar este informe. Por ello, aún no se declara que el nuevo modelo haya sido entrenado ni se publican métricas de slots.
- La última adquisición y entrenamiento MASSIVE ya confirmados, [#48952795900](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48952795900), procesaron 479.109 registros (333.906 train, 58.957 validation y 86.246 test), 29 tags exactos y 28 idiomas base. Esa ejecución entrenó la cabeza de intención anterior; **no** demuestra el entrenamiento de la nueva cabeza de presencia de slots.

## Alcance lingüístico y siguiente criterio de aceptación

MASSIVE proporciona 29 tags exactos de 28 idiomas base; no cubre checo ni ucraniano y no acredita por sí mismo 97 variantes. Tampoco es corpus literario ni supervisión para las ocho tareas narrativas.

La cabeza solo se considerará entrenada cuando el workflow publique un recibo verificable con muestras reales consumidas, métricas de `validation` y `test`, soporte y resultados por tipo de slot/locale, referencia al hash de adquisición y confirmación de que `testSetUsedForOptimization` es `false`. Una métrica baja o una falta de mejora se registrará tal cual; no se interpretará el mero éxito de compilación como mejora de capacidad.
