# DATA-189 — entrenamiento neuronal privado con Common Voice v27.0 CC0

**Fecha:** 2026-12-07  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Estado:** implementación incorporada a rama; CI pendiente.  
**Fuente:** Mozilla Common Voice Scripted Speech v27.0; solo texto validado CC0.

## Implementación

`scripts/train-neural-external-corpus.mjs` entrena un modelo neuronal pequeño por tag exacto a partir del JSONL privado producido por el importador de Common Voice ya aprobado. La preparación de datos exige el paquete oficial descargado por el operador y un manifiesto de licencia CC0 por locale.

Comandos:

```bash
cd 2
npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./.private-downloads/cv27 --license-manifest ./data/external-training-sources/common-voice-v27-cc0-manifest.json
npm run train:neural-common-voice -- --input ./.private-training-corpus/mozilla-common-voice/v27.0-multi/prepared-training.jsonl --run-id cv27-neural-01
```

La primera orden solo extrae el campo `sentence` de `validated_sentences.tsv` cuando `is_used=true` y `clips_count>=1`. Se excluyen audio, identificadores de hablante y demografía. La segunda vuelve a verificar el registro, versión, CC0, URL oficial, hash, tags exactos y exclusión de audio/metadatos.

## Entrenamiento

- Un modelo independiente por tag exacto validado, no inferido.
- Deduplicación por superficie NFC/minúsculas dentro del tag.
- Holdout determinista aproximado 80/20, sin IDs compartidos con train.
- Hasta 300 documentos y 3.000 puntos de código por tag.
- Embedding 8, vocabulario de caracteres máximo 256, una época inicial; tokenizer BPE independiente con hasta 512 subwords entrenadas solo sobre train.
- SGD y entropía cruzada sobre embeddings y softmax.
- Pesos, tokenizadores BPE y métricas almacenados solo en `2/.private-training-corpus/models/`.

## Fuente y restricciones

Common Voice v27.0 declara CC0-1.0 por dataset, pero cada locale necesita su página oficial y su manifiesto exacto. El proyecto prohíbe intentar identificar hablantes y re-alojar o redistribuir el dataset. Por ello este pipeline usa solo texto y no publica el corpus ni los pesos. Los idiomas/tags sin paquete y atestación no se contabilizan.

## Límites

Este pipeline ejecuta entrenamiento neuronal real de parámetros en dos niveles: baseline de bigramas de caracteres y RNN recurrente con BPTT sobre subwords. No demuestra comprensión semántica, razonamiento, traducción ni generación de calidad. La evaluación procede del mismo release, no de gold humano independiente. Los datos Common Voice son frases de habla leída, no sustituyen corpus literarios ni escritos originales DATA-30.

## Próximos pasos paralelos

1. Ampliar el manifiesto CC0 con las páginas oficiales verificadas de todos los locales objetivo disponibles.
2. Preparar un muestreo equilibrado por idioma/tag y géneros con corpus literarios PD/CC0.
3. Conectar los IDs del tokenizer BPE a una arquitectura Transformer causal con atención y contexto largo.
4. Incorporar checkpoints, reanudación, validación cruzada y perfiles de rendimiento.
5. Ejecutar evaluación nativa independiente por idioma y variante.
