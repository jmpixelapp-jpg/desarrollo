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

## Integración de entrenamiento real con la allowlist

El pipeline dedicado `scripts/train-approved-literature-runtime30.mjs` entrega al entrenador neuronal propio la partición de entrenamiento (75%) de cada texto adquirido/verificado de la allowlist exacta de 30 obras. La partición final del 25% queda separada y se usa mediante `evaluateRuntime30NeuralModel` para calcular pérdida negativa media y exactitud top-1 de siguiente punto de código por variante/idioma. El entrenador produce un checkpoint JSON separado y privado, con hash SHA-256, IDs de fuentes, idiomas/variantes, hash de procedencia, semilla, hiperparámetros y pérdida por época.

Comando de ejecución controlada (la salida debe estar en una carpeta privada fuera del repositorio):

```bash
npm run train:approved-literature-runtime30 --prefix 1 -- --max-code-points=4000 --output=/ruta/privada/runtime30-profile.json
```

La ejecución genera junto al perfil el archivo `.neural-checkpoint.json` y el informe `.report.json`. El workflow público de CI los mantiene solo en el runner temporal y los elimina al terminar; por tanto, CI valida adquisición/entrenamiento/reproducibilidad, pero no conserva un checkpoint reutilizable a largo plazo. No se suben pesos ni textos a GitHub.

La evaluación holdout es interna a una única obra por idioma y mide predicción ortográfica de siguiente carácter. No acredita comprensión, generalización a otros géneros ni gold independiente.
