# DATA-30 — balance de familias en el muestreo del tokenizador BPE

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente `2/`  
**Estado:** cambio implementado y suite de Folder 2 validada; comparación de entrenamiento real en curso.

## Problema detectado

`selectBalancedTokenizerDocuments` alternaba identificadores de fuente dentro de cada variante exacta. Esa política no equilibraba familias: tres o más shards originales podían ocupar varias posiciones por cada una de una fuente externa autorizada. La desigualdad afectaba a la muestra que construye el vocabulario BPE, antes del entrenamiento de los modelos subléxicos.

## Cambio aplicado

- El selector agrupa primero por familia de procedencia (`project-original`, `licensed-external` y `unclassified`), después intercala los identificadores de fuente dentro de cada familia y finalmente conserva el recorrido round-robin de variantes exactas.
- La clasificación reutiliza `getNeuralCharacterSourceFamily`; los identificadores externos no admitidos siguen rechazándose por la política de entrenamiento. No se convierte la selección del tokenizador en una vía para autorizar datos.
- El entrenador comprueba que, para cada idioma que dispone de ambas familias, la selección del tokenizador conserva al menos una muestra de cada una.
- El recibo de entrenamiento ahora expone documentos del tokenizador por familia, cobertura disponible y cobertura seleccionada, sin publicar textos originales.

## Pruebas añadidas y corrección de fixture

Se añadió una prueba adversarial con tres fuentes originales y una fuente externa, con presupuesto limitado. Exige una distribución 12/12 entre familias y que las cuatro fuentes aparezcan en la selección.

La primera ejecución detectó una expectativa incorrecta en otra prueba: con nueve posiciones y dos identificadores externos dentro de una misma familia, el reparto correcto es 5 externas y 4 originales, no 6/3. Se corrigió la expectativa; no se relajó el equilibrio ni se alteró el código para satisfacer un resultado falso.

## Validación verificada

Commit de implementación: `f11abd6a122756ed2cb57058bb8fb0b3f1b31554`  
Commit de guardas y métricas del entrenador: `21a682344362f35f7f7bfa6d6f423b4358fce2ec`  
Commit de corrección de prueba: `752a5adb2627b02ebb94ddcb6c1147c15764d39b`

En [run 49079889084](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49079889084), sobre el árbol que incluye la corrección:

- Type-check y build de Folder 2: correctos.
- Auditoría de unión de corpus: correcta; presencia de 30 idiomas base, sin demostrar cobertura de las 97 variantes.
- Suite de Folder 2: **1.507/1.507**, 0 fallos, 0 omitidas.
- Suite de Folder 3: **3.064/3.064**, 0 fallos, 0 omitidas.
- Integración real Folder 2 → Folder 3: **19/19**, 0 fallos, 0 omitidas.
- Resultado global de integración: `success`.

## Entrenamiento y criterio de impacto

El cambio de selección ya está incluido en el entrenador DATA-30. Los runs [49079838756](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49079838756) (smoke autoregresivo DATA-77) y [49079838776](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49079838776) (Tatoeba CC0 + IndicCorpV2) fueron iniciados con la implementación del selector y la nueva guarda. En el último chequeo seguían ejecutando entrenamiento; por ello no se atribuye aún ninguna mejora de pérdida, bits/byte, cobertura o generación al nuevo muestreo.

La aceptación de impacto requiere los recibos de ambos entrenamientos, los contadores reales por familia y las métricas held-out comparables. El cambio corrige la asignación de documentos al tokenizador, pero no se considera una mejora de calidad del modelo hasta completar esa evaluación.
