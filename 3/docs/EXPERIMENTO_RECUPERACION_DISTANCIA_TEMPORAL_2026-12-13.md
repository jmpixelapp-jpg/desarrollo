# Experimento COMPRENSIÓN-30 — recuperación condicionada por distancia temporal

**Fecha:** 2026-12-13  
**Área:** 3 / COMPRENSIÓN-30  
**Estado:** implementación funcional; validación de software parcial/completa por CI; evaluación narrativa gold pendiente.  
**Decisión provisional:** conservar para investigación, sin promover a checkpoint de producto.

## 1. Problema observado

La cabeza de recuperación 0.9.0 usa un score bilineal entre el estado de consulta y el estado de cada hecho candidato. Valida que los hechos sean anteriores a la pregunta y ofrece métricas por distancia de evidencia, pero no incluye la distancia en el cálculo del score. Con vectores ocultos iguales, los candidatos reciente y remoto reciben la misma puntuación.

## 2. Hipótesis

Una representación de distancia aprendible y condicionada por el estado de la consulta permitirá aprender diferentes preferencias temporales según el contenido de la pregunta, sin imponer una penalización fija a los recuerdos antiguos.

\[
s(q,f,d)=\frac{q^T W f + q^T E_{b(d)}}{\sqrt{h}}
\]

donde b(d) es uno de nueve buckets logarítmicos y h es el tamaño oculto.

## 3. Cambio implementado

- Añade nueve embeddings vectoriales de distancia condicionados por consulta.
- Inicializa todos los embeddings a cero, preservando el score anterior antes de entrenar.
- Aprende los embeddings mediante gradientes exactos de entropía cruzada.
- Propaga la contribución temporal al gradiente del estado de consulta para que BPTT conjunto pueda actualizar el encoder.
- Comparte logits entre entrenamiento, calibración, inferencia y evaluación.
- Valida la forma y el rango de los embeddings en los artefactos.
- Versiona la cabeza como 1.0.0 / arquitectura v10; los artefactos 0.9.0 son incompatibles deliberadamente.

## 4. Buckets y unidades

| Bucket | Gap de sequenceIndex |
|---|---:|
| 0 | 1 |
| 1 | 2 |
| 2 | 3–4 |
| 3 | 5–8 |
| 4 | 9–16 |
| 5 | 17–32 |
| 6 | 33–64 |
| 7 | 65–128 |
| 8 | 129+ |

La distancia se expresa en unidades de secuencia suministradas por el llamador. No equivale a tokens, palabras, capítulos ni tiempo narrativo transcurrido.

## 5. Archivos modificados

- 3/src/narrative-neural-memory-retrieval.ts
- 3/tests/narrative-neural-memory-retrieval.test.mjs
- 3/docs/NARRATIVE_NEURAL_QUERY_CONDITIONED_MEMORY_RETRIEVAL.md

## 6. Datos, particiones y configuración

No se consumió corpus ni se entrenó un checkpoint de producto. La prueba nueva utiliza exclusivamente fixtures sintéticos de software, no admisibles como gold ni como evidencia de comprensión.

Configuración reproducible de la prueba nueva:
- hiddenSize=4
- epochs=160
- learningRate=0.08
- seed=7781
- 33 grupos de entrenamiento sintéticos, reutilizados desde el fixture de prueba existente.
- Consulta inspeccionada: segundo grupo de entrenamiento.
- La prueba no ejecuta calibración ni test gold; perturba el estado de consulta y la distancia para verificar gradientes y dependencia funcional.

## 7. Métricas y validación

**Rendimiento de comprensión anterior/posterior:** no medido. No hay valores gold humanos comparables y no se deben inventar.

**Pruebas de software añadidas:**
- Los nueve embeddings se crean con la dimensión oculta correcta.
- El entrenamiento modifica al menos un embedding.
- Cambiar la distancia con estados fijos cambia la probabilidad del candidato gold.
- El gradiente analítico de consulta, incluido el término temporal, coincide con diferencias finitas centrales (tolerancia 10^-5).
- El artefacto 1.0.0 se restaura y el artefacto 0.9.0 se rechaza.

**CI del commit de código inicial `6923169bb196e3dc81ca39d96ed6a7bfde5831cb`:**
- Área 3: SUCCESS; TypeScript `tsc --noEmit`; 3.128 tests, 3.124 PASS, 0 FAIL, 4 omitidas.
- Integración Área 2–3: SUCCESS; Área 2 1.489/1.489, Área 3 3.124/3.128, integración 19/19.
- Integración transversal: SUCCESS; Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.124/3.128, contratos compartidos 34/34.

**CI del commit final de documentación `adf5c5622160835452193f068396b76b39b15a8d`:** los tres workflows concluyeron SUCCESS: Área 3 (3.124 PASS, 0 FAIL), Área 2–3 (Área 2 1.489/1.489, Área 3 3.124/3.128, integración 19/19) e integración transversal (Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.124/3.128, contratos compartidos 34/34).

## 8. Regresiones, limitaciones y controles

- No se ha demostrado que la nueva representación mejore recuperación humana ni generalización.
- Los fixtures usan distancias cortas y patrones controlados; no representan narraciones reales ni distribución de los 30 idiomas/97 variantes.
- El embedding puede aprender preferencias temporales espurias si el conjunto real no equilibra distancia, tarea y tipo de pregunta.
- La semántica depende de que sequenceIndex sea consistente y comparable dentro de cada obra.
- No se ha probado aún el impacto en preguntas no contestables con gold independiente.
- No se han ajustado parámetros con el conjunto test.
- No se han relajado derechos, procedencia, privacidad ni controles de partición.

## 9. Próximo experimento necesario

Con un conjunto humano gold independiente y autorizado:
1. Fijar train/calibration/test por obra canónica antes de entrenar.
2. Recodificar los mismos grupos con el mismo checkpoint recurrente para ambos modelos.
3. Comparar 0.9.0 bilineal y 1.0.0 temporal con semillas, épocas y presupuesto idénticos.
4. Medir NLL, Brier, MRR, recall@1/3/5, exactitud de decisión, precisión/recall no-answer, cobertura y abstención.
5. Informar por banda de distancia, tarea, idioma y variante exacta.
6. Inspeccionar regresiones en hechos remotos, preguntas no contestables y distractores temporales cercanos.
7. Conservar la nueva versión solo si mejora la evidencia independiente sin regresiones importantes.

**Conclusión:** la cabeza ahora puede aprender una interacción entre consulta y distancia temporal. Se ha verificado el contrato algorítmico; la mejora de comprensión sigue sin demostrar.
