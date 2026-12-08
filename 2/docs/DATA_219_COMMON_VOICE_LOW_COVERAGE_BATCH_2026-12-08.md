# DATA-219 — lote Common Voice v27.0 de bajo tamaño y cobertura prioritaria

**Fecha:** 2026-12-08  
**Estado:** selección por defecto optimizada; no se afirma adquisición ni entrenamiento ejecutados.

## Selección propuesta

El catálogo público v27.0 CC0 confirmó estos siete tags exactos, todos dentro del límite de 2 GiB por archivo del importador:

| Tag exacto | Idioma base | Tamaño publicado aproximado |
|---|---|---:|
| nn-NO | no | 0,04 GB |
| nb-NO | no | 0,05 GB |
| he | he | 0,15 GB |
| ko | ko | 0,22 GB |
| da | da | 0,34 GB |
| vi | vi | 0,48 GB |
| hi | hi | 0,57 GB |

La suma publicada aproximada es 1,85 GB. Son tamaños del paquete, no conteos de frases. Los dos tags noruegos se conservan como variantes exactas y no se colapsan en una etiqueta base.

## Implementación

- El valor predeterminado del importador y el workflow se amplió de cinco a siete datasets.
- La selección conserva el límite operativo máximo de siete por lote.
- La suite incorpora una prueba que verifica el orden y la admisión exacta de los siete tags.
- El importador sigue validando el ID, nombre, locale, release, licencia CC0, tamaño y SHA-256 actuales de cada paquete antes de extraer exclusivamente `validated_sentences.tsv`.
- El archivo de origen, el TSV preparado y el perfil permanecen en staging privado; solo se publican informes derivados sin texto.

## Validación del catálogo público

El workflow de descubrimiento público `48109722771` terminó correctamente: 5 pruebas aprobadas y 0 fallidas. Solo consultó metadatos del catálogo; no descargó transcripciones ni audio y no ejecutó entrenamiento. Por tanto, el contador de frases Common Voice adquiridas sigue en cero.

## Requisito de ejecución

La adquisición necesita `MDC_API_KEY` como secreto configurado en GitHub Actions y debe lanzarse mediante el workflow manual:

`.github/workflows/area2-common-voice-v27-private-acquisition.yml`

La modificación no ejecuta por sí sola el workflow ni prueba que el secreto exista. Hasta una ejecución exitosa, el contador de paquetes, frases y ejemplos entrenados aportados por este lote permanece en cero.

## Evidencia de catálogo

Los IDs y tamaños se tomaron del snapshot de catálogo Common Voice v27.0 CC0 registrado en `2/data/external-training-sources/registry.json`, verificado el 2026-12-08. La selección no incorpora audio, clips, IDs de hablante, demografía ni metadatos de participantes.
