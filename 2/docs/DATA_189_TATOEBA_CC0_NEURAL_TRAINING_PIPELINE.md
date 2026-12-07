# DATA-189 — adquisición Tatoeba CC0 y entrenamiento neuronal privado

**Fecha:** 2026-12-07  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Estado:** implementación incorporada a rama; CI pendiente.  
**Fuente:** export oficial Tatoeba CC0, separado del export CC BY general.

## Implementación

`scripts/train-neural-external-corpus.mjs` orquesta una adquisición real del archivo CC0 oficial mediante el importador existente y entrena un modelo neuronal pequeño por idioma base. No modifica los importadores existentes ni desactiva guardas. Utiliza el control de autorización específico DATA-30 para `tatoeba-cc0`.

La tubería:
1. Descarga el export CC0 oficial por HTTPS y valida host, tamaño, UTF-8, versión y hash mediante el importador ya existente.
2. Lee solo JSONL preparado en `2/.private-training-corpus`.
3. Revalida por registro dataset, versión, licencia CC0, URL oficial, idioma base, hash del texto y exclusión de audio/metadatos de hablante.
4. Deduplica texto NFC/minúsculas por idioma y separa train/holdout determinísticamente por superficie normalizada.
5. Limita documentos, puntos de código, vocabulario y dimensiones para evitar crecimiento descontrolado.
6. Entrena embeddings + softmax con SGD/entropía cruzada por idioma base.
7. Escribe pesos y métricas solo en staging privado; no sube texto, pesos ni identificadores a Git.

## Ejecución

```bash
npm --prefix 2 run build
cd 2
node scripts/train-neural-external-corpus.mjs --dataset-version 2026-12-07
```

También se registra el comando `npm --prefix 2 run train:neural-tatoeba -- --dataset-version 2026-12-07`.

## Parámetros iniciales

- Hasta 300 documentos por idioma.
- Hasta 3.000 puntos de código por idioma.
- Embedding 8.
- Vocabulario máximo 256 símbolos por modelo.
- Una época.
- Partición determinista 80/20 aproximada, con holdout separado por texto.
- 30 idiomas posibles; Tatoeba solo cubre los idiomas que realmente aparezcan en el export y pasen filtros. No implica 30/30 ni 97/97.

## Alcance y límites

Este es entrenamiento neuronal real de parámetros con texto externo CC0, pero sigue siendo un baseline de bigramas de caracteres. No prueba comprensión semántica, razonamiento, traducción ni generación de calidad. El holdout procede del mismo proveedor y no es gold humano independiente. Tatoeba no demuestra cobertura regional: cada registro se mantiene en idioma base, sin inferir variantes.

El corpus bruto, el JSONL preparado, los checkpoints y los informes completos permanecen fuera de Git en el workspace privado. Solo se versiona este código y su documentación. Los resultados no aumentan el inventario de originales DATA-30 ni habilitan producto/runtime.

## Próximos pasos paralelos

1. Integrar Common Voice Scripted Speech v27.0 CC0 por locale con su manifiesto oficial, solo texto `validated_sentences.tsv` y sin audio/demografía.
2. Añadir fuentes literarias PD/CC0 con revisión por obra, edición y jurisdicción.
3. Reemplazar el baseline por tokenizer subword y arquitectura causal con atención/contexto largo.
4. Comparar modelos por idioma con holdout independiente y pruebas humanas nativas; no confundir la pérdida con comprensión.
5. Añadir checkpoints versionados, reanudación y controles de memoria.
6. Expandir el muestreo y entrenamiento por idioma según volumen, evitando afirmar cobertura de tags regionales sin evidencia.
