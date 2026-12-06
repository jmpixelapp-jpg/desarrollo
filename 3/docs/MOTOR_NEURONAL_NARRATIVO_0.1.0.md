# Motor neuronal narrativo propio — COMPRENSIÓN-30

**Versión:** 0.1.0  
**Arquitectura:** `unicode-ngram-mlp-multitask-v1`  
**Implementación:** `src/narrative-neural-engine.ts`  
**Entrenador:** `scripts/train-narrative-neural-engine.mjs`

## Ocho tareas conjuntas

Una sola ejecución entrena ocho cabezas de clasificación sobre el codificador compartido y exporta un único checkpoint:

- `character`: identidad, rol y menciones de personajes.
- `memory`: hechos, estados y compromisos retenidos, recuperados, modificados u olvidados.
- `event`: acontecimientos, acciones, estados y participantes.
- `dialogue`: turnos, texto atribuido y hablante anotado.
- `reference`: correferencia, menciones y entidades referidas.
- `temporal`: orden, duración, simultaneidad y relaciones antes/después.
- `causal`: causa, consecuencia, motivación y relaciones explícitas.
- `coherence`: consistencia global y continuidad entre unidades/capítulos.

Las ocho tareas deben tener al menos dos clases en train y cobertura en holdout. Los conjuntos train/test deben separar completamente los `workId`.

## Ejecución privada

```bash
npm run neural:train -- <train.jsonl> <test.jsonl> /tmp/comprension30-checkpoint.json [epochs]
```

El entrenador valida la cobertura de tareas, clases, IDs y separación por obra; genera métricas por tarea, idioma y variante. El checkpoint y las métricas se escriben fuera del repositorio con permisos privados. No se guardan textos fuente en el checkpoint.

## Procedencia y derechos

Cada ejemplo externo debe pasar la validación de derechos/licencia/evidencia del motor y cumplir la política vigente del repositorio. La entrada de producción debe conservar los metadatos DATA-30 de obra, documento, fuente, release, idioma/variante, checksum, privacidad y permisos de entrenamiento/evaluación. Esta CLI no convierte por sí sola un paquete no autorizado en admisible.

Los fixtures sintéticos se usan exclusivamente para comprobar el pipeline y nunca se contabilizan como entrenamiento narrativo de producto.

## Límites conocidos

La arquitectura actual es un clasificador MLP sobre n-gramas Unicode; no es todavía un modelo secuencial de contexto largo. Las cabezas clasifican evidencias ya anotadas: no extraen por sí solas todas las entidades/eventos ni implementan memoria persistente, razonamiento causal composicional o comprensión integral. La cabeza `memory` no equivale a memoria persistente. No se afirma cobertura efectiva de 30 idiomas o 97 variantes sin datos y evaluación suficientes.

## Estado

El código y las pruebas del pipeline multitarea pueden estar preparados sin que exista un entrenamiento de producto. No declarar checkpoint de producción ni aprendizaje real hasta que DATA-30 entregue un paquete autorizado y validado para las ocho tareas, con holdout por `workId`, y se ejecute la CLI en el entorno privado autorizado.

## Memoria narrativa basada en evidencia

El módulo original `src/narrative-memory-store.ts` proporciona almacenamiento versionado de hechos por entidad/predicado, procedencia por documento/obra/unidad, intervalos de validez narrativa, recuperación, sustitución explícita y detección de contradicciones temporales. Los snapshots pueden exportarse y rehidratarse con validación de formato.

Esta memoria no inventa ni extrae hechos: recibe afirmaciones ya anotadas, conserva su evidencia y expone conflictos para revisión. Su existencia como componente de software no significa que la cabeza neuronal `memory` ya haya aprendido a recordar automáticamente. La integración del extractor, la memoria y el razonamiento contextual sigue siendo trabajo pendiente.
