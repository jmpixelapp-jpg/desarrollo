# DATA-30 — evidencia de adquisición y entrenamiento externo (9 de diciembre de 2026)

**Área:** `2/` — DATA-30  
**Ejecución:** [workflow 48256192598](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48256192598)  
**Artefactos:** `comprension30-neural-character-language-model-report` y `comprension30-external-narrative-training-report`  
**Privacidad:** se documentan métricas agregadas; no se publican textos fuente, checkpoints ni staging privado.

## 1. Resultado real de adquisición

El flujo descargó y validó:
- **Tatoeba CC0-1.0:** 86.954 frases en 20 idiomas, versión fijada `2026-12-08`.
- **Wikisource:** textos de 30 obras y 30 idiomas base, con revisión por obra, revisión separada de licencia de transcripción, atribución y controles de privacidad. El paquete narrativo produjo 2.207 ejemplos débiles y 1.336 documentos externos únicos para el modelo generativo.

Las fuentes se aplicaron según su uso:
- Tatoeba se incorporó al entrenamiento generativo de caracteres. No se convirtió en etiquetas narrativas.
- Wikisource se incorporó al modelo generativo y al RNN narrativo como ejemplos de supervisión débil, únicamente en `train`.
- El RNN narrativo registró un proveedor externo (Wikisource), 30 obras y 2.207 ejemplos. No se mezcló Tatoeba en las etiquetas narrativas.

La aprobación del flujo usa evidencia automatizada de derechos y revisión asistida por IA; no equivale a una certificación jurídica ni a revisión humana independiente. Las licencias de obras y transcripciones se mantienen diferenciadas y se conservan las obligaciones de atribución/compartir igual cuando aplican.

## 2. Modelo generativo autoregresivo

| Métrica | Resultado |
|---|---:|
| Documentos de entrenamiento | 88.747 |
| Documentos originales del proyecto | 457 |
| Frases Tatoeba CC0-1.0 | 86.954 |
| Documentos externos Wikisource únicos | 1.336 |
| Caracteres de entrenamiento | 6.499.003 |
| Muestras / épocas | 16.000 / 2 |
| Vocabulario seleccionado | 2.048 |
| Exactitud global de siguiente carácter | 19,76 % |
| Exactitud macro por idioma | 18,59 % |
| Exactitud macro por variante | 19,94 % |

Se probaron dos configuraciones en calibración. La configuración seleccionada fue el baseline de vocabulario 2.048 y contexto 8; la configuración de vocabulario 4.096/contexto 12 tuvo peor cross-entropy macro de calibración, aunque redujo los objetivos desconocidos. No se eligió el modelo de mayor vocabulario por intuición: se conservó el candidato con mejor objetivo de calibración.

**Brecha importante:** la cobertura de puntos de código únicos en el conjunto retenido sigue baja en coreano (35,37 %) y chino (39,52 %). La exactitud de siguiente carácter también es muy baja en tailandés (2,34 %) y japonés (6,25 %). Las pruebas de generación de 30 idiomas solo prueban que el mecanismo produjo una secuencia; no demuestran fluidez, comprensión ni calidad lingüística.

## 3. RNN narrativo con datos externos

| Métrica | Resultado |
|---|---:|
| Ejemplos de entrenamiento consumidos | 3.950 |
| Ejemplos de calibración | 1.496 |
| Ejemplos de evaluación DATA-77 | 10.368 |
| Ejemplos externos Wikisource | 2.207 |
| Obras / proveedores externos | 30 / 1 |
| Cobertura externa | 30 idiomas base; 30/97 tags exactos (30,93 %) |
| Exactitud frente a etiquetas débiles | 58,13 % |
| Macro-F1 medio (8 tareas) | 41,03 % |
| Balanced accuracy macro | 48,97 % |
| Recall positivo medio | 41,28 % |

Los 2.207 ejemplos externos fueron exclusivamente `train`: cero ejemplos externos en calibración y cero en evaluación. La cobertura combinada del proyecto DATA-77 es 30/30 idiomas y 97/97 tags, pero no debe atribuirse esa cobertura a los corpus externos. Los 67 tags regionales ausentes del corpus narrativo externo siguen siendo una brecha real.

| Tarea | Recall positivo | Soporte positivo |
|---|---:|---:|
| character | 8,77 % | 57 |
| memory | 15,07 % | 73 |
| event | 32,09 % | 134 |
| dialogue | 91,57 % | 166 |
| reference | 74,74 % | 483 |
| temporal | 84,04 % | 213 |
| causal | 7,62 % | 105 |
| coherence | 16,31 % | 141 |

Los resultados de diálogo y temporal tienen recall positivo alto, pero la precisión y la otra clase muestran desequilibrios; no se debe interpretar recall aislado como rendimiento suficiente. Character y causal siguen siendo fallos críticos. La evaluación es contra etiquetas débiles, no contra gold humano.

## 4. Estado del workflow y validación

Las etapas de adquisición Tatoeba, adquisición/verificación Wikisource, preparación privada, entrenamiento y evaluación generativa, entrenamiento/evaluación RNN, publicación de ambos informes y eliminación del staging/checkpoint terminaron con `success`.

GitHub marcó el workflow completo como `cancelled` y omitió el paso posterior de limpieza de Node.js; por ello no se registra como éxito global del workflow, aunque los pasos sustantivos y la eliminación explícita de artefactos privados finalizaron correctamente. Los informes mantienen `goldEvaluation=false` y `productionEligible=false`.

## 5. Próximas acciones prioritarias en DATA-30

1. Adquirir más textos verificables para chino, coreano, japonés, tailandés, bengalí y tamil; no depender de una sola fuente.
2. Aumentar cobertura de caracteres sin perjudicar la calibración: probar vocabulario por escritura/script, tokenización Unicode por grafemas y capacidad del modelo; comparar siempre con calibración y test separados.
3. Incorporar más obras narrativas y reservar obras completas externas para un test externo futuro; no reutilizar obras de entrenamiento.
4. Añadir datos regionales con evidencia explícita de locale. No inferir un tag regional desde el idioma base.
5. Mejorar recall y precisión de character, memory, causal y coherence sin sobreajustar etiquetas débiles.
6. Mantener separación entre originales, externos, sintéticos, derivados y anotaciones débiles; conservar atribución y licencia por documento.

## 6. Límites de esta evidencia

Este flujo demuestra adquisición externa autorizada bajo las revisiones documentadas y uso real en dos entrenamientos experimentales. No demuestra comprensión multilingüe, fluidez, razonamiento general, cobertura externa 97/97 ni aptitud de producción. No se hizo evaluación externa holdout ni evaluación gold humana.


## 7. Lote ampliado de Wikisource — ejecución 48262818988

La ejecución del 9 de diciembre validó y adquirió correctamente el snapshot ampliado:
- 35 páginas fijadas y 33 obras en 30 idiomas base.
- 35 asignaciones externas en `train`; 0 en `calibration` y 0 en `test`.
- 34 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0.
- El informe de privacidad registró 0 identificadores directos detectados y 9 coincidencias de patrones telefónicos saneadas.
- El informe no incluyó texto fuente ni IDs individuales.

**No se declara entrenamiento para este lote todavía.** El workflow se detuvo inmediatamente después de crear el manifiesto porque dos aserciones de integración seguían esperando 32 registros/30 obras. La adquisición y el manifiesto sí terminaron; la construcción del paquete débil, ambos entrenamientos y sus evaluaciones quedaron omitidos. El siguiente cambio alinea esas aserciones con 35/33 y vuelve a ejecutar el flujo completo.
