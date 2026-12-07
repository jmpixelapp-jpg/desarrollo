# RUNTIME-30 — auditoría de arquitectura y plan simultáneo de desarrollo

Fecha: 2026-12-07
Rama de trabajo de documentación: `work/data30-cc0-tatoeba-reactivation-20261206`

## Estado operativo comprobado

- El flujo de adquisición Tatoeba CC0 terminó correctamente: 86.954 registros aceptados en 20 idiomas base. Su resultado es un perfil estadístico auxiliar de n-gramas, no el checkpoint neuronal principal.
- Los workflows de integración entre las áreas 1→2→3 y 2→3 terminaron con éxito en el commit `71643eebf5f208f90bb43e171da60b852110e1d3`.
- En `main`, el workflow `47733994670` está ejecutando el pipeline real que adquiere las obras autorizadas y entrena los motores estadístico, neuronal y especializado. Build y verificación de la allowlist/permisos terminaron correctamente; la adquisición y entrenamiento aún están en curso al escribir esta nota.
- La política de corpus permite solo obras verificadas individualmente CC0/dominio público para el entrenamiento privado del motor. No se habilita el corpus Tatoeba CC-BY general ni otras colecciones por una suposición de licencia.
- No se fusionó el PR #422; se mantiene aislado para revisión y no se sobrescribe trabajo concurrente en `main`.

## Auditoría de lo que el motor neuronal implementa hoy

Archivo principal: `1/src/runtime30-neural-engine.ts`.

La rutina actual es un predictor neuronal de siguiente punto de código Unicode:
- Entrada: ventana contextual de puntos de código normalizados y una representación de idioma.
- Parámetros: embeddings de punto de código, idioma y posición; dimensión de embedding por defecto 24; ventana contextual fija.
- Capa oculta: combinación de embeddings con `tanh`.
- Salida: logits sobre el vocabulario y distribución `softmax`.
- Objetivo: predecir el siguiente punto de código.
- Optimización: descenso de gradiente estocástico por ejemplo, orden de documentos barajado con semilla reproducible.
- Checkpoint: vocabulario, etiquetas de idioma, pesos, embeddings, semilla, épocas, número acumulado de ejemplos y pérdida por época.

**Descripción precisa:** es un modelo neuronal pequeño de contexto acotado para predicción de siguiente carácter/punto de código. No es un Transformer, no es una red recurrente y no demuestra por sí solo comprensión semántica, razonamiento general ni generación narrativa coherente. La generación de texto requiere un bucle de decodificación y evaluación de secuencias, controles de repetición y pruebas humanas; la predicción del siguiente carácter no basta.

## Auditoría del preentrenamiento especializado

Archivo principal: `1/src/runtime30-specialist-corpus-training.ts`.

El preentrenamiento distribucional extrae señales para nueve capas:
1. morfología;
2. sintaxis;
3. relaciones gramaticales;
4. semántica;
5. relaciones semánticas;
6. pragmática;
7. pragmática cultural;
8. modismos;
9. ambigüedad.

Las claves de características se serializan con SHA-256 y el texto original no se conserva en el checkpoint. El propio contrato advierte que son hipótesis distribucionales, no anotaciones lingüísticas revisadas. No deben convertirse automáticamente en análisis correctos sin evaluación.

## Plan de trabajo paralelo y criterios de salida

### A. Adquisición y cobertura de datos
- Continuar incorporando solo fuentes con licencia y procedencia por obra verificables.
- Mantener fuentes narrativas largas separadas de frases sueltas, voz/transcripciones y corpus de evaluación.
- Registrar conteos por idioma base y etiqueta regional exacta, longitud, duplicación, calidad, exclusiones y hash.
- No asignar variantes regionales por inferencia a partir de un código de idioma base.
- Criterio de salida: los 30 idiomas tienen corpus real con volumen y calidad mínimos definidos; las 97 variantes se reportan por evidencia, no por fallback.

### B. Tokenización y Unicode
- Auditar normalización canónica, segmentación de grafemas, segmentación de palabras y oraciones por script.
- Añadir pruebas de equivalencia Unicode, diacríticos, escrituras complejas, emoji/puntuación y límites entre scripts.
- Comparar carácter, subpalabra y palabra por idioma, evitando que la tokenización latina domine alfabetos no latinos.
- Criterio de salida: cobertura medida y regresiones para cada familia de escritura.

### C. Motor neuronal
- Mantener la predicción de siguiente carácter como baseline reproducible.
- Diseñar una tarea de preentrenamiento de secuencia más rica y modular, con batching, máscaras, checkpoints privados, reanudación y métricas por idioma.
- Evaluar una arquitectura recurrente o Transformer compacta antes de reemplazar el baseline; no aumentar complejidad sin benchmark.
- Separar train/validation/test por obra/documento y evitar fuga entre segmentos del mismo texto.
- Criterio de salida: pérdida de validación y métricas de generación estables por idioma, no solo pérdida de entrenamiento.

### D. Comprensión lingüística y narrativa
- Construir datasets de evaluación separados para morfología, sintaxis, correferencia, entidades, temporalidad, causalidad, intención, discurso indirecto, ambigüedad y estructura narrativa.
- Mantener las nueve capas especializadas como señales de apoyo, con etiquetas de confianza y trazabilidad.
- Añadir contrastes mínimos y casos adversariales por idioma; revisión humana donde la corrección no pueda verificarse automáticamente.
- Criterio de salida: resultados por tarea, idioma y tipo de fenómeno, con baseline y errores auditables.

### E. Razonamiento y memoria
- Separar memoria de contexto, memoria documental y estado de sesión.
- Registrar origen, tiempo, confianza y contradicciones; no convertir coincidencias estadísticas en hechos.
- Diseñar pruebas de consistencia temporal, causal, referencial y multi-documento.
- Criterio de salida: respuestas justificables con evidencia de entrada y pruebas de recuperación/olvido de contexto.

### F. Generación multilingüe
- Implementar decodificación autoregresiva sobre el modelo entrenado, con límites de longitud, muestreo configurable y controles de degeneración.
- Evaluar fluidez, coherencia, fidelidad, gramática y adecuación cultural por idioma.
- No usar traducción automática como sustituto de generación nativa ni usar el corpus de evaluación como entrenamiento.
- Criterio de salida: conjunto de pruebas humanas/curadas en 30 idiomas y reporte independiente de 97 variantes.

### G. Integración y calidad de producto
- Mantener contratos estables entre adquisición, motor estadístico, predictor neuronal, especialistas y orquestador.
- Ejecutar tests de integración 1→2→3, pruebas de privacidad, rendimiento prolongado, recuperación de checkpoints y compatibilidad.
- Publicar solo métricas agregadas y checkpoints derivados privados; no subir textos fuente ni checkpoints privados a repositorios/artifacts públicos.

## Próximos pasos inmediatos

1. Esperar y auditar el resultado final del workflow `47733994670`; registrar recuentos, cobertura por idioma, épocas, ejemplos, pérdidas, holdout y hash del checkpoint sin exponer datos fuente.
2. Determinar si la nueva fuente Tatoeba debe permanecer como perfil auxiliar o si una tarea específica de preentrenamiento de secuencia puede admitirla sin contaminar la supervisión narrativa. No mezclarla hasta superar las pruebas de licencia, formato, separación documental y balance lingüístico.
3. Definir mínimos de volumen y calidad por idioma antes de afirmar que DATA-30 está completo.
4. Implementar la siguiente mejora neuronal sobre una rama separada y medirla contra el predictor actual.
5. Mantener la documentación de cada adquisición, ejecución, decisión, prueba fallida y corrección.

## Estado honesto

Hay adquisición CC0 real, perfiles auxiliares entrenados, integración entre áreas validada y un ciclo privado de entrenamiento neuronal/estadístico/especializado en ejecución. La cobertura de Tatoeba es 20/30 idiomas y muy desigual; el entrenamiento principal de este ciclo aún no ha terminado. La comprensión general, el razonamiento y la generación narrativa de calidad en 30 idiomas/97 variantes todavía requieren desarrollo y validación específicos.

## Inventario autorizado del entrenamiento principal (snapshot revisado)

El manifiesto `1/data/external-corpus/authorized-literature-sources-v1.json` declara **136 obras/recursos individualmente registrados**, con cobertura de **30/30 idiomas base**:
- 31 colecciones/archivos de frases de Common Voice con CC0-1.0;
- 102 archivos de obras con dominio público en Estados Unidos y colección CC0-1.0;
- 1 escaneo de dominio público en Indonesia;
- 2 obras de Project Gutenberg con dominio público en Estados Unidos.

Distribución por idioma (número de entradas del manifiesto, no volumen de tokens): en 15; zh 9; es 7; fr 6; de 7; ru 4; ja 6; pt 7; it 4; ar 4; ko 5; nl 3; hi 4; bn 4; ur 4; tr 2; pl 4; sv 3; fa 4; id 2; vi 4; el 2; he 4; uk 4; ro 2; cs 3; th 4; da 2; no 3; ta 4.

Esta cobertura documental del manifiesto no prueba equilibrio de tamaño, calidad o cobertura de 97 variantes. El pipeline debe validar texto útil, volumen y distribución real por idioma antes de declarar el objetivo completo.
