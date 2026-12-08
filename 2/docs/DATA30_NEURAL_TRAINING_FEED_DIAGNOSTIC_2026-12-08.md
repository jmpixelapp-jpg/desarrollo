# DATA-30 ↔ motor neuronal propio: diagnóstico de alimentación y contrato de datos

**Fecha de inspección:** 8 de diciembre de 2026  
**Área modificada:** exclusivamente `2/` (DATA-30)  
**Rama inspeccionada:** `main`  
**HEAD observado antes del cambio:** `4ea23c2be366bfb6ed1cb0bcc622bb64a1cb6bb7`  
**Alcance:** diagnóstico de integración; no se modificó código ni historial de las carpetas `1/` o `3/`.

## 1. Hallazgo técnico confirmado

El repositorio ya contiene un motor neuronal propio en `3/src/narrative-neural-engine.ts` y una evolución secuencial recurrente en `3/src/narrative-neural-sequence-engine.ts`. La versión secuencial inspeccionada declara una Elman-RNN entrenable con BPTT, embeddings Unicode segmentados por locale y ocho cabezas multitarea: character, memory, event, dialogue, reference, temporal, causal y coherence.

La existencia del código no demuestra por sí sola que el motor haya aprendido capacidades útiles en 30 idiomas. La validación exige datos etiquetados independientes, entrenamiento ejecutado y métricas de evaluación fuera de muestra.

## 2. Estado real del corpus DATA-30 inspeccionado

El registro `data/original-written-corpus-30/registry.json` declara 1.940 documentos, 30 idiomas y 97 etiquetas de variante: 600 documentos base y 1.340 regionales, con 20 escritos por etiqueta. Los JSONL observados contienen texto, identificadores, idioma/variante, género, partición de desarrollo/validación y procedencia.

Estos escritos están clasificados como `assistant-generated-original-project-writing`, `humanAuthored: false` y `goldStatus: not-gold`. Son datos sintéticos originales del proyecto. No deben convertirse automáticamente en anotaciones humanas, datos gold ni ejemplos supervisados con etiquetas narrativas inventadas.

## 3. Brecha de integración identificada

El tipo `NarrativeNeuralExample` que consume el motor requiere, por registro:

- `id`, `task`, `text`, `label`, `language`, `variant`;
- procedencia con `origin`, `sourceId`, `workId`, `release`, `licenseId`, `rightsVerified`;
- finalidad y partición explícitas: `training/train`, `calibration/calibration` o `evaluation/test`;
- para corpus externos, evidencia HTTPS de derechos y validación de los paquetes de derechos aplicables;
- para continuidad secuencial, identidad de obra y orden de secuencia coherentes.

El corpus narrativo de DATA-30 inspeccionado no contiene actualmente `task`, `label` ni anotaciones adjudicadas por tarea; sus particiones `development/validation/test` no equivalen automáticamente a las particiones exigidas por el motor. Por tanto, el texto disponible puede alimentar pruebas de adquisición y preparación, pero no debe presentarse como supervisión neuronal gold ni como entrenamiento semántico validado.

## 4. Contrato de alimentación que DATA-30 debe producir

La siguiente capa de integración de Área 2 debe exportar un paquete JSONL versionado de ejemplos neuronales sin modificar los corpus fuente:

1. **Anotaciones separadas del texto:** cada etiqueta debe apuntar a evidencia/segmento y registrar tarea, valor, método, estado de revisión y revisor o referencia de adjudicación.
2. **Procedencia preservada:** copiar identificadores de fuente/obra, versión, licencia y permisos desde el manifiesto; nunca completar permisos desconocidos por inferencia.
3. **Origen explícito:** distinguir `project-original`, `external-corpus` y `synthetic-test`. Los datos sintéticos se permiten en pruebas controladas, no se presentan como evaluación humana.
4. **Partición por obra, no por fragmento:** todos los segmentos de una misma obra y continuidad permanecen en una sola partición para evitar fuga entre entrenamiento y evaluación.
5. **Separación train/calibration/test:** mapear las particiones existentes solo cuando la política y la revisión lo autoricen; no convertir mecánicamente `development` en `train` ni `validation` en `calibration` sin documentar la decisión.
6. **Cobertura exacta:** contabilizar cada par idioma-variante y cada tarea; la presencia de un tag en un registro no prueba suficiencia estadística ni dominio lingüístico.
7. **Exportación reproducible:** manifiesto con versión de esquema, SHA-256 de archivos, cantidades por origen/tarea/idioma/variante/partición y lista de exclusiones; no incluir texto sensible en informes agregados.

## 5. Prioridades de implementación en Área 2

### P0 — Bloqueante para entrenamiento supervisado fiable
- Definir esquema de anotación narrativa compatible con `NarrativeNeuralExample`.
- Crear validador que rechace etiquetas sin evidencia, particiones incompatibles, variantes no registradas y procedencia incompleta.
- Crear exportador de ejemplos y manifiesto sin alterar los JSONL de origen.
- Añadir pruebas de fuga por obra, duplicados, integridad, licencia y cobertura por idioma/variante/tarea.

### P1 — Ampliación de datos
- Priorizar fuentes externas con derechos de entrenamiento revisados y metadatos de anotación utilizables.
- Adquirir/crear anotaciones revisadas para tareas poco representadas; mantener separadas las anotaciones sintéticas.
- Aumentar cobertura donde el inventario por tarea e idioma demuestre carencias, no solo donde falten etiquetas de variante.

### P2 — Integración y evaluación
- Entregar el paquete al consumidor neuronal de Área 3 mediante el contrato existente.
- Ejecutar entrenamiento real con registro de versión, semilla, configuración, hashes de entrada y tiempo/recursos.
- Evaluar con obras no vistas y reportar macro-F1, balanced accuracy, matriz por clase, cobertura y abstención por tarea e idioma-variante.
- Comparar contra una línea base no neuronal; no aceptar el motor por accuracy de entrenamiento ni por pruebas sintéticas unitarias.

## 6. Restricciones y límites

- No duplicar ni reemplazar el motor recurrente de `3/` desde Área 2.
- No modificar archivos de otras áreas ni sus ramas.
- No entrenar con corpus externos hasta que las capas de derechos, licencia, privacidad y atribución estén aprobadas.
- No fabricar etiquetas narrativas para los escritos existentes.
- No declarar que DATA-30 cubre lingüísticamente una variante solo porque hay documentos asociados a su etiqueta.
- La ejecución de scripts y pruebas del repositorio no se realizó durante esta inspección remota; este documento registra inspección estática de archivos y contratos, no una ejecución de entrenamiento.

## 7. Próximo paso verificable

Implementar dentro de `2/src` y `2/scripts` el esquema/validador/exportador del paquete de supervisión, junto con pruebas automatizadas en `2/tests`. Antes de integrar, contrastar los campos exactos con la versión actual del tipo `NarrativeNeuralExample` y con el validador de derechos de Área 3. Mantener esta implementación aislada en Área 2.


## Resultado de ejecución 2026-12-08 — entrenamiento real completado, no producción

La ejecución PR 48002116836 entrenó las ocho cabezas de la RNN Elman/BPTT. Se usaron 3.954 ejemplos DATA-77 para train, 1.496 para calibration y 10.368 para test; además 298 anotaciones LitBank source-annotation, train-only, de una sola obra. El test DATA-77 permaneció aislado.

Aunque el informe registra 30/30 idiomas y 97/97 tags, esa cobertura se basa en weak supervision léxica/estructural. No es gold humano ni demuestra comprensión narrativa. El test obtuvo 84,28 % accuracy, pero macro-F1 promedio por tarea 48,68 % y balanced accuracy macro 50,49 %. Memory, temporal, causal y coherence no predijeron positivos; la clase negativa domina. El modelo queda explícitamente no elegible para producción.

La prioridad cambia de aumentar accuracy global a equilibrar señales positivas, ampliar anotaciones narrativas externas por obra y validar fuera de distribución. LitBank solo aporta cuatro tareas y una obra; no hay test externo LitBank. Los nuevos corpus MOT/Tatoeba son auxiliares y no deben etiquetarse como narrativa gold.

El contrato/exportador DATA-30 de carpeta 2 prepara la integración futura: anotaciones con evidencia exacta, revisión declarada del asistente, rights manifest por capa, idioma/tag exacto, continuidad y partición determinista por obra. No se modificó carpeta 3.
