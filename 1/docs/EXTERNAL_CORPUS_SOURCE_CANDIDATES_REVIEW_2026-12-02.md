# Revisión de candidatos externos — 2026-12-02

> **HISTÓRICO / SUPLANTADO — CONSULTA DE REFERENCIA SOLAMENTE:** este informe enumera datasets y metadatos externos revisados bajo instrucciones anteriores. La prohibición general `reference-only` de aquel corte quedó supersedida por [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) el 2026-12-06. Los candidatos no quedan admitidos automáticamente: revisar los derechos y términos de cada obra, edición, transcripción y release para la finalidad concreta antes de utilizarlos. No convertir el listado en allowlist ni ejecutar los candidatos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Estado general:** metadatos localizados; no se han descargado ni importado estos candidatos.

## Resultado operativo

Se identificaron cinco grandes perfiles HPLT v2 para cubrir coreano, turco, indonesio, vietnamita y rumano, además de una opción persa en `pes-Arab`. También se encontró una opción turca de tamaño menor (MaCoCu-Genre) y un pequeño recurso rumano específico de TTS (Mihai 1.0).

**Ninguno de los candidatos HPLT queda autorizado automáticamente por el rótulo CC0 de su paquete.** HPLT declara que no posee los textos de origen y que CC0 licencia el empaquetado. La página deja al usuario la responsabilidad de cumplir el marco jurídico aplicable y mantiene un proceso de notificación y retirada. Por tanto, se necesita una lista de procedencia y derechos por documento antes de entrenar con textos extraídos de la web. <https://hplt-project.org/datasets/v2.0>

## HPLT v2.0

| Objetivo | Locale HPLT | Tamaño limpio | Documentos limpios | Palabras limpias |
|---|---|---:|---:|---:|
| Coreano (`ko`) | `kor-Hang` | 201.89 GB | 38.87 M | 19.69 B |
| Turco (`tr`) | `tur-Latn` | 426.16 GB | 116.57 M | 51.67 B |
| Indonesio (`id`) | `ind-Latn` | 386.04 GB | 98.14 M | 54.62 B |
| Vietnamita (`vi`) | `vie-Latn` | 494.66 GB | 100.75 M | 83.20 B |
| Rumano (`ro`) | `ron-Latn` | 259.17 GB | 65.88 M | 40.05 B |
| Persa (`fa`) | `pes-Arab` | 799.58 GB | 90.50 M | 88.55 B |

Fuente para todas las filas: HPLT v2.0, datos de Common Crawl / Internet Archive, cortes limpios por locale. Los tamaños y cantidades son metadatos publicados por el proveedor, no volumen adquirido por el proyecto.

**Decisión:** bloqueados hasta diseñar un filtro verificable de derechos por documento, procedencia URL/dominio, privacidad/PII, condiciones de rastreo y retiradas, y seleccionar un subconjunto técnicamente manejable. Los tamaños completos (201–800 GB) no son adecuados para descargar sin un presupuesto de almacenamiento y un plan incremental.

## MaCoCu-Genre — Turco

CLARIN.SI presenta MaCoCu-Genre como una colección pública de 13 lenguas y registra CC0-No Rights Reserved para el elemento. La ficha señala que el corpus turco tiene un archivo JSONL comprimido de **13.46 GB** y MD5 `abe376c21256798ded30e54770666aa0`. La colección contiene etiquetas automáticas de género, incluyendo prosa/lírico, noticias, foros, legal, instrucción y promoción. <https://www.clarin.si/repository/xmlui/handle/11356/1969>

**Decisión:** candidato preferido para revisión técnica turca por tamaño y estructura JSONL; no descargar hasta completar el chequeo de derechos en documentos web, contenido retirado, contenido personal y uso previsto. Las etiquetas de género son automáticas, no gold humano.

## Mihai 1.0 — Rumano

Mozilla Data Collective publica Mihai 1.0 bajo CC0-1.0, como recurso TTS rumano de unos 66.31 MB y aproximadamente dos horas de voz leída de una única persona. Su texto procede de scripts de ejemplo Piper/Microsoft; la ficha informa que el texto y audio no fueron validados ni postprocesados. <https://mozilladatacollective.com/datasets/cmiupa1t801hwmf07xcawi3ve>

**Decisión:** no es un corpus general de rumano ni sirve para cubrir la brecha de comprensión/escritura. Solo podría revisarse como material auxiliar TTS, separado de audio y de cualquier identificación de hablantes, después de validar los scripts y su procedencia.

## Persa y Tatoeba

La muestra Tatoeba recibió HTTP 400 para el código `fas`. No se cambia de manera automática a `pes`: la ficha HPLT usa `pes-Arab`, que requiere una decisión explícita sobre la correspondencia entre el objetivo del proyecto (`fa`) y el locale específico. Tatoeba aplica en general códigos ISO 639-3 de lenguas individuales y limita nuevas solicitudes cuando se trata de macrolenguas; debe comprobarse en su índice oficial qué código persa está aceptado antes de reintentar. <https://en.wiki.tatoeba.org/articles/show/new-language-request>

## Estados

- `candidate-metadata-only`: se verificó que existe una ficha o paquete.
- `blocked-until-source-rights-filter`: la licencia del empaquetado no resuelve los derechos de las obras subyacentes.
- `candidate-awaiting-document-rights-and-content-quality-audit`: hay metadatos de licencia y formato, pero falta revisar las páginas de origen y cada registro.
- `not-suitable-as-general-language-corpus`: la finalidad o tamaño no coincide con un corpus general.

El catálogo de candidatos queda fuera del inventario de corpus disponibles. No suma cobertura, importación, dataset entrenado ni avance de los 30 paquetes propios.
