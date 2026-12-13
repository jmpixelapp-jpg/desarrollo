# DATA-30 — Estado de adquisición Common Voice v27.0 (2026-12-13)

## Alcance de esta verificación

Esta nota separa la evidencia de catálogo de la adquisición real. La presencia de una página de dataset en el catálogo de Mozilla Data Collective no significa que sus archivos se hayan descargado, preparado o consumido por el optimizador.

Fuente de evidencia local: `2/data/external-training-sources/registry.json`, entrada `mozilla-common-voice`, release `v27.0`, corte declarado `2026-09` y verificación de catálogo `2026-12-08`.

## Resultado verificable

- Releases registradas: `v27.0`.
- Locales publicados en el catálogo registrado: **33**.
- Locales marcados como descargados: **0**.
- Locales marcados como importados: **0**.
- Tamaño agregado de paquetes publicado en ese inventario: **375,643,391,766 bytes** (aprox. 375.64 GB decimales).
- Licencia declarada en las 33 entradas: `CC0-1.0`.
- Campos admitidos por el importador de texto: únicamente `sentence`; audio, identificadores de hablantes y metadatos demográficos permanecen excluidos.

Los tamaños corresponden a los paquetes completos publicados en el catálogo; no son una estimación del tamaño de los TSV de texto. Por tanto, no deben interpretarse como datos ya obtenidos ni como volumen que DATA-30 haya incorporado.

## Locales catalogados

`ar`, `bn`, `cs`, `da`, `de`, `el`, `en`, `es`, `fa`, `fr`, `he`, `hi`, `id`, `it`, `ja`, `ko`, `nb-NO`, `nl`, `nn-NO`, `pl`, `pt`, `ro`, `ru`, `sv-SE`, `ta`, `th`, `tr`, `uk`, `ur`, `vi`, `zh-CN`, `zh-HK`, `zh-TW`.

## Criterio de admisión DATA-30

No contar ninguno de esos 33 locales como corpus adquirido, preparado ni entrenado hasta disponer de:

1. Evidencia de descarga de un artefacto oficial concreto, con release, locale, URL y hash verificables.
2. Extracción de texto sin audio ni identificadores personales; el TSV debe cumplir el esquema y filtros de Common Voice v27.0.
3. Manifiesto por locale que acredite la página oficial y `CC0-1.0`.
4. Recibo agregado de preparación con conteos, rechazos, integridad y privacidad, sin publicar texto ni IDs de filas.
5. Prueba de consumo efectivo en el optimizador, desglosada por fuente e idioma/tag exacto.
6. Evaluación reservada independiente; la disponibilidad del catálogo no constituye evidencia de mejora.

## Decisión operativa

No descargar los paquetes completos de 375.64 GB como paso inicial. La siguiente implementación debe investigar y validar una ruta oficial de adquisición de texto por locale que evite descargar audio innecesario. Si la fuente solo permite un paquete completo, aplicar límites explícitos y comenzar con los paquetes menores, sin declarar cobertura hasta completar los recibos y la validación del optimizador.

Este documento registra un estado de catálogo, no una nueva incorporación de datos ni una mejora de modelo.
