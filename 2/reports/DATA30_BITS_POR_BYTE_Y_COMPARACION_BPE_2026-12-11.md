# DATA-30 — métricas UTF-8 por byte y comparación de candidatos BPE (2026-12-11)

**Ámbito:** exclusivamente `2/`  
**Smoke DATA-30:** [run 48732185291](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48732185291), conclusión `success`, commit probado `210c3f3a1ec01dbe26a753ef9169e713e9ea1784`.  
**Propósito:** medir la pérdida de candidatos BPE por byte UTF-8 objetivo además de las métricas por token, sin hacer comparaciones inválidas entre muestras distintas.

## Implementación

En `scripts/neural-subword-language-model.mjs`:

- Cada objetivo subléxico registra sus bytes UTF-8 reales.
- Un token directo o una fusión BPE usa los bytes de su texto decodificado.
- Cada token de respaldo `b:xx` aporta exactamente un byte.
- EOS aporta cero bytes.
- MLP y Transformer reportan `targetUtf8Bytes` y `bitsPerByte` en la evaluación global y por idioma/variante.
- Los agregados macro exponen media de bits/byte por grupo y bits/byte agregados ponderados por bytes.

La fórmula usada es:

`bitsPerByte = suma(crossEntropyNats) / (ln(2) * targetUtf8Bytes)`

El entrenador falla si alguna evaluación BPE/Transformer de idioma o variante carece de bytes positivos o produce bits/byte no finitos. Se mantiene la pérdida y perplejidad por token para la selección interna entre modelos que comparten tokenizador y muestras.

## Resultado comprobado en GitHub Actions

El smoke fue **DATA-77-only**: empleó 457 documentos originales del proyecto, sin Tatoeba ni Wikisource. Los dos candidatos compartieron el mismo presupuesto de 2.724 muestras de entrenamiento y la comparación verificó las 97 parejas exactas de idioma/variante. La evaluación retenida contabilizó 5.000 objetivos y 8.865 bytes UTF-8 en cada candidato.

| Métrica de evaluación retenida | BPE-MLP | Transformer BPE |
|---|---:|---:|
| Cross-entropy por token | 5,9721 | 5,7284 |
| Perplejidad por token | 392,31 | 307,48 |
| Exactitud siguiente token | 12,24 % | 13,06 % |
| Bytes UTF-8 evaluados | 8.865 | 8.865 |
| Bits por byte UTF-8 | 4,8595 | 4,6612 |

### Selección del Transformer BPE

La decisión se hizo con calibración, nunca con test:

- Macro cross-entropy por idioma: BPE-MLP 5,7197; Transformer 5,4628.
- Macro cross-entropy por variante: BPE-MLP 5,5629; Transformer 5,3018.
- Regresiones superiores a 0,02: 6/97 variantes (6,19 %).
- Regresión máxima: 0,2320, por debajo del umbral 0,25.
- Media de la peor decila: Transformer 6,9797; BPE-MLP 7,0733.

La compuerta de robustez hizo elegible al Transformer y el selector eligió `bpe-transformer`. Es una selección **solo entre BPE-MLP y Transformer BPE**. Ambos recibieron el mismo tokenizador y las mismas muestras, por lo que esta comparación interna es válida para esa configuración.

**No se promovió a producción:** `selectedForProduction=false`. Esta ejecución no demuestra que BPE supere al modelo de caracteres ni demuestra comprensión documental.

## Límites de comparación

Bits/byte normaliza el coste por cantidad de texto representado, pero no basta por sí solo para comparar modelos que predicen puntos de texto diferentes. Una comparación carácter-vs-BPE solo será aceptable cuando coincidan los documentos, splits, bytes objetivo, ventanas/contextos y selección de posiciones evaluadas. Los resultados de esta sección no cumplen todavía ese contrato de comparación cruzada; por ello se presentan como diagnósticos y no como una clasificación entre tokenizadores.

## Entrenamiento con corpus externos autorizados

La ejecución de este informe **no** usó corpus externos. La participación previa del candidato BPE en entrenamiento externo está documentada por la ejecución [48464778005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464778005), con 2.364 muestras BPE: 1.440 del corpus original, 335 de Tatoeba CC0-1.0 y 589 de Wikisource revisado. Esa evidencia es anterior al muestreador con reasignación de cuotas y no se atribuye a este smoke.

Se añadió además una compuerta en `train-neural-character-language-model.mjs`: si se admiten fuentes externas, cada una debe aportar al menos una muestra al entrenamiento BPE. La evidencia publica IDs de fuente y conteos agregados; los textos privados no se escriben en el reporte. El Transformer debe conservar exactamente la distribución de muestras del MLP.

El workflow externo `COMPRENSIÓN-30 Wikisource rights gate and neural training` opera sobre `main` mediante push o ejecución manual. La PR #690 permanece abierta y sin fusionar; por tanto, **no se afirma todavía una nueva ejecución externa de la versión con esta corrección**. Repetir la adquisición y entrenamiento externo con la versión actual es un paso pendiente después de la integración autorizada.

## Estado de validación

- [x] Conteo exacto de bytes para tokens directos, fusiones, respaldo byte y EOS.
- [x] Prueba de regresión en japonés/chino, emoji y carácter acentuado para ambos candidatos.
- [x] Smoke DATA-30 de entrenamiento BPE/Transformer: success en run 48732185291.
- [x] Cobertura de calibración por 30 idiomas y 97 variantes en la selección BPE.
- [x] Compuerta de calidad por idioma/variante: Transformer BPE elegido solo dentro de la familia BPE.
- [ ] Repetir entrenamiento con Tatoeba CC0 y Wikisource usando el nuevo muestreador y la compuerta de contribución externa.
- [ ] Comparación carácter-vs-BPE con bytes objetivo y ventanas idénticas.
- [ ] Decisión de promoción: bloqueada hasta que un candidato demuestre mejora robusta y no regresión en las 97 variantes.

## Seguridad y alcance

No se modifican el modelo de referencia, las particiones de test ni los criterios de selección por test. Los checkpoints y textos permanecen en staging privado del workflow. Los cambios de código y pruebas pertenecen exclusivamente a `2/`.


## Revalidación de la versión actual de la rama — 11 de diciembre de 2026

La ejecución [DATA-30 smoke run 48732312199](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48732312199) terminó con **success** sobre el commit de código `699d3f025e94c9a3f673c5fa38bc752a2b056d59`. El workflow compiló, entrenó ambos candidatos, evaluó calibración/test y verificó generación en 30 idiomas.

- BPE-MLP: 5.000 objetivos, CE 5,9721, PPL 392,31, precisión 12,24 %, 8.865 bytes objetivo y 4,8595 bits/byte.
- Transformer BPE: 5.000 objetivos, CE 5,7284, PPL 307,48, precisión 13,06 %, 8.865 bytes objetivo y 4,6612 bits/byte.
- Se conservaron 30 idiomas y 97 variantes de entrenamiento/evaluación.
- El selector de calibración mantuvo `bpe-transformer`, con `selectedForProduction=false`.
- Esta ejecución fue DATA-77-only: `admittedExternalSourceIds=[]` y `externalSamplesBySource={}`. La nueva compuerta de uso de fuentes quedó probada sin corpus externo en este smoke, pero **no prueba aún el reentrenamiento externo de esta versión**.

La suite de carpeta 2 pasó en [integración Área 2–3 run 48732312118](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48732312118): **1.447 pruebas, 1.447 aprobadas, cero fallos, cero omitidas**. En esa misma ejecución completaron correctamente la suite de carpeta 3 y la integración real carpeta 2 → carpeta 3.

La integración contractual transversal [run 48732312293](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48732312293) seguía en curso en la última lectura. No se atribuye éxito global hasta que GitHub cierre esa ejecución.


## Compuerta automática de contribución de fuentes externas — 2026-12-11

La función exportada `assertSubwordExternalSourcesUsed` centraliza la comprobación de procedencia a la entrada del entrenamiento BPE. El entrenador reúne los `sourceId` de todos los documentos Tatoeba y Wikisource admitidos, compara esa lista con `subwordModel.training.samplesBySource` y detiene la ejecución si alguna fuente admitida aporta cero muestras. El recibo publica solo IDs de fuente y conteos agregados; no incluye texto de entrenamiento.

Tres pruebas unitarias cubren: fuentes múltiples con aporte real; bloqueo de una fuente admitida sin muestras; y ejecución DATA-77-only explícitamente vacía en fuentes externas.

Validación de rama: [Área 2–3 run 48733085530](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48733085530), suite de carpeta 2 completada con **1.450/1.450 pruebas aprobadas, 0 fallos, 0 omitidas**. Las pruebas nuevas aparecen como 772–774. El build de carpeta 2 y las auditorías previas del job terminaron correctamente. La suite de carpeta 3 y la integración final se encontraban todavía en ejecución al registrar esta actualización.

El smoke [48733085562](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48733085562) terminó `success`. Es original-only: el recibo declaró `admittedExternalSourceIds=[]`, `externalSamplesBySource={}`, y `allAdmittedExternalSourcesUsed=true`. No se presenta como nuevo entrenamiento externo.


### Cierre de integración Área 2–3 — 11 de diciembre de 2026

La ejecución [48733085530](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48733085530) terminó con **success**. Confirmó build independiente de carpetas 2 y 3, auditoría de corpus y solapamiento, suite de carpeta 2 (**1.450/1.450 pruebas, 0 fallos**), suite de carpeta 3 y pruebas reales de integración Folder 2 → Folder 3. Esta conclusión sustituye la nota provisional anterior que indicaba que las tareas posteriores seguían en ejecución.

La ejecución transversal [48733085694](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48733085694) fue cancelada al entrar una actualización de rama posterior; no se cuenta como validación global de las tres áreas.
