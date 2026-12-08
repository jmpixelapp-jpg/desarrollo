# DATA-188 — consumidor de pares externos y entrenamiento de perfiles auxiliares

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** consumidor implementado y workflows actualizados; ejecución CI de entrenamiento pendiente.

## Objetivo

Cerrar el salto entre la adquisición real de pares Aya/OASST1 y un primer entrenamiento reproducible en Área 2. El consumidor no integra los datos al inventario DATA-30 ni al producto; genera un perfil estadístico auxiliar privado por dataset.

## Entradas admitidas

- Aya Dataset: revisión 476abc28e9c61b77c600bd5239a3d007c583887d, train Parquet fijado, Apache-2.0.
- OpenAssistant OASST1: revisión fdf72ae0827c1cda404aff25b6603abec9e3399b, train Parquet fijado, Apache-2.0.

Cada ejecución admite exactamente un dataset. Los registros se vuelven a validar en la frontera de entrenamiento: revisión y versión exactas, Apache-2.0, atribución completa, prompt/completion no vacíos y concatenación exacta con separador. OASST1 requiere además estado de revisión positivo, pareja prompter→assistant, review_count y rank coherentes. Se rechazan identificadores personales, IDs de mensajes/parent, labels y metadatos demográficos persistidos.

## Entrenador

Comando:

```sh
npm run train:external-language-profiles --prefix 2 -- \
  --input 2/.private-training-corpus/aya-dataset/476abc28e9c61b77c600bd5239a3d007c583887d/prepared-instruction-pairs.jsonl \
  --run-id aya-profile-<RUN_ID>
```

Para OASST1 se utiliza el JSONL privado correspondiente y un identificador oasst1-profile-<RUN_ID>.

El modelo resultante es AREA2-EXTERNAL-CHARACTER-NGRAM-PROFILES: perfiles de frecuencia de n-gramas de caracteres (2–4), con deduplicación por idioma y texto normalizado y holdout determinista. Se entrena sobre la superficie combinada de cada par (prompt + separador + completion). El reporte registra idiomas, documentos, puntos de código, volumen de holdout y métricas de puntuación.

## Límites explícitos

- Esto es **entrenamiento estadístico real de perfiles**, no entrenamiento neuronal ni fine-tuning de un LLM.
- No aprende una función semántica de pregunta a respuesta, no optimiza una pérdida generativa y no demuestra comprensión.
- No se integra en RUNTIME-30: su autorización específica solo admite CC0-1.0 o dominio público verificable por obra. Apache-2.0 queda aislado en el entorno auxiliar DATA-30.
- No se promueve al runtime del producto ni altera G-DATA-30/G-EXTRACT-30.
- El workflow conserva solo un reporte agregado sin texto fuente ni n-gramas. JSONL, atribuciones y perfil generado se eliminan al finalizar el job. No hay retención persistente de checkpoints de este prototipo.

## CI y evidencia esperada

- .github/workflows/area2-external-corpus-intake.yml: descarga/verifica Aya, entrena perfil privado, publica solo training-report.json como artefacto agregado y elimina staging/modelo.
- .github/workflows/area2-oasst1-private-intake.yml: misma secuencia para OASST1.
- Pruebas: aya-dataset-intake.test.mjs y oasst1-dataset-intake.test.mjs vuelven a validar el contrato en la frontera de entrenamiento.
- La ejecución debe registrar para cada fuente el número de pares de entrenamiento/holdout, idiomas con volumen suficiente, licencias, deduplicación y métricas. No se declara entrenamiento completado hasta que esos jobs terminen SUCCESS y el artefacto agregado esté disponible.

## Próximos pasos

1. Cerrar CI de ambos entrenadores y corregir cualquier fallo sin relajar guardas de licencia o privacidad.
2. Comparar los perfiles por idioma y auditar solapamiento entre Aya y OASST1 antes de cualquier entrenamiento combinado.
3. Diseñar un consumidor supervisado neuronal propio separado, con datos Apache aislados y evaluación por pares; no reutilizar ni etiquetar el perfil n-grama como red neuronal.
4. Conseguir pares autorizados para he/no/ro en las fuentes auxiliares; la cobertura medida conjunta previa era 27/30 y no certificaba las 97 variantes.
