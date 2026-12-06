# RUNTIME-30 — baseline neuronal propio v0.1.0

**Estado:** arquitectura propia implementada e integrada al pipeline dedicado de adquisición y entrenamiento con las 30 fuentes exactas autorizadas. La ejecución real depende del workflow de GitHub Actions; no se afirma éxito hasta revisar sus resultados. El checkpoint se escribe únicamente en el directorio privado temporal del runner y se elimina al finalizar CI.

## Qué se implementó

- Red neuronal de predicción de siguiente punto de código Unicode: embedding → capa oculta tanh → softmax.
- Entrenamiento con SGD, semilla fija y pérdida por época.
- Vocabulario compartido multilingüe con fallback <unk>; no presupone separación por espacios y conserva caracteres Unicode como puntos de código.
- Inferencia top-k e implementación del contrato Runtime30NeuralEngine. La salida es evidencia candidata ortográfica, nunca comprensión semántica o sintáctica.
- Serialización/deserialización de checkpoint con validación estructural. El módulo no escribe archivos: el entorno de entrenamiento debe custodiar el checkpoint fuera del repositorio.
- Bloqueo de entrenamiento para identificadores que no pertenezcan al conjunto exacto de fuentes autorizadas entregado por el cargador.

## Límites conocidos

Este baseline es un modelo neuronal de contexto de un carácter; no es un Transformer, LLM, parser, modelo de traducción ni motor semántico. Establece un primer ciclo completo y medible de entrenamiento/inferencia. Contexto de largo alcance, segmentación específica por escritura, multitarea y memoria de contexto siguen pendientes. La distribución de pesos permanece bloqueada hasta auditoría de memorización, privacidad y licencia.

## Ejecución y custodia

El llamador debe cargar únicamente documentos procedentes de data/external-corpus/authorized-literature-sources-v1.json, verificar cada obra/licencia/hash antes de entregar texto al entrenador y proporcionar el SHA-256 del manifiesto. No imprimir ni persistir el texto. Guardar la serialización únicamente en almacenamiento privado aislado; no subir checkpoint, vocabulario derivado ni corpus a Git.

## Evidencia de esta entrega

La suite tests/runtime30-neural-engine.test.mjs cubre determinismo, descenso de pérdida, bloqueo de fuente no autorizada, predicción Unicode, round-trip de checkpoint e integración contractual. Debe ejecutarse en CI antes de considerar validado el módulo. No se afirma entrenamiento sobre corpus externo en esta entrega.
