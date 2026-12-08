# DATA-188 — consumidor de pares externos y entrenamiento de perfiles auxiliares

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** consumidor implementado; adquisición y entrenamiento privado Aya/OASST1 completados con reportes agregados en artefactos CI. HeQ se documenta por separado y aún espera su CI.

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
  --input .private-training-corpus/aya-dataset/476abc28e9c61b77c600bd5239a3d007c583887d/prepared-instruction-pairs.jsonl \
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

## Entrenamiento real verificado — CI

Ambos workflows terminaron **SUCCESS** y publicaron únicamente el reporte agregado. Los pares y los perfiles temporales se eliminaron después de la subida.

| Fuente | Pares aceptados | Entrenamiento | Holdout | Idiomas entrenados | Idiomas con volumen bajo | Top-1 holdout |
|---|---:|---:|---:|---:|---:|---:|
| Aya (#47956504266) | 79.918 | 71.813 | 8.088 | 26 | 0 | 97,3294 % |
| OASST1 (#47956504264) | 49.176 | 44.189 | 4.974 | 15 | 4 | 92,2705 % |

- Aya: macro-average top-1 98,0838 %, 7.872 aciertos de 8.088 muestras holdout.
- OASST1: macro-average top-1 91,9334 %, 4.584 aciertos de 4.968 muestras evaluadas; cs, id, ko y tr quedaron bajo el umbral de volumen.
- El entrenador deduplicó además 17 textos en Aya y 13 en OASST1.
- Artefactos agregados: Aya [16119439607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47956504266), OASST1 [16121333791](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47956504264).
- Informe agregado versionado: [data184-data186-profile-training-2026-12-08.json](../reports/data184-data186-profile-training-2026-12-08.json).

**Interpretación obligatoria:** estas métricas evalúan identificación de idioma por perfiles de n-gramas de caracteres sobre holdout determinista; no miden exactitud de respuestas, comprensión semántica, razonamiento ni seguimiento de instrucciones. No son resultados de un modelo neuronal.

## CI y privacidad

- .github/workflows/area2-external-corpus-intake.yml y .github/workflows/area2-oasst1-private-intake.yml adquieren, validan, entrenan, publican solo training-report.json y eliminan JSONL, atribuciones y perfiles.
- Pruebas aya-dataset-intake.test.mjs y oasst1-dataset-intake.test.mjs revalidan el contrato en la frontera de entrenamiento.
- Los primeros intentos detectaron una ruta de artefacto que conservaba literalmente $GITHUB_RUN_ID; se corrigió usando la expresión de GitHub Actions y los dos jobs posteriores terminaron SUCCESS.
- Se optimizó la evaluación holdout para construir cada mapa de n-gramas una sola vez por idioma, evitando recrear mapas grandes por cada muestra.

## Próximos pasos

1. Comparar los perfiles por idioma y auditar solapamiento entre Aya y OASST1 antes de cualquier entrenamiento combinado.
2. Diseñar un consumidor supervisado neuronal propio separado, con datos Apache aislados y evaluación por pares; no reutilizar ni etiquetar el perfil n-grama como red neuronal.
3. Terminar el intake HeQ para hebreo y adquirir pares autorizados para no y ro; la cobertura medida Aya+OASST1 sigue en 27/30 hasta que HeQ supere CI.
4. No inferir cobertura de las 97 variantes a partir de idiomas base.
