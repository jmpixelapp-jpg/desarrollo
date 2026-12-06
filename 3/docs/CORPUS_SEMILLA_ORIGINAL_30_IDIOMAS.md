# Corpus semilla original — 30 idiomas

**Creación:** 2026-11-30  
**Estado:** ORIGINAL_AUTHORED_UNREVIEWED — textos sintéticos/originales redactados por el asistente; no son contribuciones humanas, no son gold independiente y no acreditan aceptación lingüística.  
**Regla de procedencia:** contenido redactado expresamente para este proyecto; no se incorporó material de terceros.

## Entrega

- Datos: `data/corpus-original-seed-30/corpus.jsonl`
- Manifiesto: `data/corpus-original-seed-30/manifest.json`
- Prueba de integridad/cobertura: `tests/original-seed-corpus-30.test.mjs`
- Idiomas: 30 registros, uno por cada código base objetivo.
- Género: microficción original; los textos de cada idioma se compusieron por separado, no se tradujeron desde un texto maestro.
- Formato: JSONL UTF-8, un documento por línea.
- SHA-256 del archivo exacto: `798ccdda0e7348f5cdc7564c7763d5d47134f5486a044025259ee5f8f8b6297e`.

## Declaración de originalidad y límites

Los 30 textos fueron redactados por el asistente específicamente para este proyecto. No se usaron corpus, textos, diccionarios, traducciones, modelos externos ni fuentes de terceros como contenido del conjunto.

Esta entrega es un **corpus semilla de textos originales redactados**, no un conjunto de observaciones recopiladas del mundo real. No debe presentarse como evidencia empírica ni como corpus lingüístico validado por hablantes nativos. La autoría asistida, la titularidad humana/proyecto y la revisión lingüística independiente permanecen pendientes de confirmación. No se inventan revisores ni aprobaciones.

Por estas razones:
- No cuenta para el umbral de adquisición real ni para la puerta de readiness.
- No acredita ninguna de las 97 variantes regionales.
- No constituye gold ni datos de test.
- No permite publicar métricas de precisión/recall lingüístico.
- No se eleva el estado de ningún idioma a adquirido o validado.

## Próxima ampliación interna

Continuar creando material original directamente para el proyecto, con piezas independientes por variante y género, y registrar por separado la autoría, el estado de revisión y la integridad. Las anotaciones gold solo se crearán como candidatas y no se considerarán adjudicadas sin revisiones independientes reales. Mantener separados los datos redactados por el proyecto de cualquier afirmación de corpus empírico.

## Reproducción

Desde `3/`:

```sh
npm test
```

La prueba comprueba 30 códigos, IDs únicos, ausencia declarada de fuentes de terceros y traducción entre semillas, estado no validado y SHA-256 fijado. El resultado de CI no reemplaza la revisión lingüística.
```


## Ampliación 1 — 60 textos adicionales

**Fecha:** 2026-11-30. Se añadió `data/corpus-original-seed-30/expansion-60.jsonl` con dos textos nuevos por cada uno de los 30 idiomas base (60 documentos). Los géneros se distribuyen entre misterio y escenas de vida cotidiana. Cada pieza fue compuesta de forma independiente en su idioma; no es traducción de las semillas anteriores.

- Total acumulado: **90 textos originales redactados** (30 iniciales + 60 de ampliación).
- Cobertura: **3 documentos por cada uno de los 30 códigos base**.
- Variantes regionales: **30/97 etiquetas base cubiertas**; las 67 variantes regionales restantes no están cubiertas por esta ampliación.
- Revisión lingüística independiente: pendiente.
- Corpus empírico del mundo real acreditado por estos archivos: **0**.
- Readiness de adquisición: **0/97**.

Los 60 registros repiten las salvaguardas de procedencia: autoría asistida, revisión/titularidad humana pendientes, sin fuentes de terceros, sin traducción desde otra semilla y excluidos expresamente de los contadores de corpus empírico. La prueba automatizada comprueba cantidad, unicidad, distribución por idioma y esos estados. El éxito técnico de la prueba no constituye validación lingüística.

## Ampliación regional 1 — 20 variantes

Se añadieron 20 textos redactados independientemente y etiquetados para las variantes `en-US`, `en-GB`, `en-CA`, `en-AU`, `zh-Hans`, `zh-Hant`, `zh-Hant-TW`, `zh-Hant-HK`, `es-ES`, `es-MX`, `es-AR`, `es-419`, `fr-FR`, `fr-CA`, `fr-BE`, `de-DE`, `de-AT`, `de-CH`, `ru-RU` y `ru-UA`.

- Datos: `data/corpus-original-seed-30/regional-expansion-20.jsonl`.
- Manifiesto: `data/corpus-original-seed-30/regional-expansion-20.manifest.json`.
- Prueba: `tests/original-seed-corpus-30.test.mjs`.
- Cobertura etiquetada acumulada: **50/97** (30 códigos base + 20 variantes regionales).
- Variantes aún sin pieza regional específica: **47/97**.
- Corpus empírico acreditado: **0**; readiness: **0/97**.

Las etiquetas regionales expresan el perfil de redacción pretendido, no una certificación dialectal. Cada pieza requiere revisión independiente antes de considerarse representativa de su comunidad lingüística.


## Ampliación regional 2 — 47 variantes restantes

Se añadieron 47 piezas originales para las etiquetas que faltaban: `zh-Hans-CN`, `zh-CN`, `zh-TW`, `zh-HK`, `ja-JP`, `pt-BR`, `pt-PT`, `it-IT`, `it-CH`, `ar-EG`, `ar-SA`, `ar-MA`, `ar-AE`, `ko-KR`, `ko-KP`, `nl-NL`, `nl-BE`, `hi-IN`, `bn-BD`, `bn-IN`, `ur-PK`, `ur-IN`, `tr-TR`, `pl-PL`, `sv-SE`, `sv-FI`, `fa-IR`, `fa-AF`, `id-ID`, `vi-VN`, `el-GR`, `el-CY`, `he-IL`, `uk-UA`, `ro-RO`, `ro-MD`, `cs-CZ`, `th-TH`, `da-DK`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO`, `ta-IN`, `ta-LK` y `ta-SG`.

- Datos: `data/corpus-original-seed-30/regional-expansion-47.jsonl`.
- Manifiesto: `data/corpus-original-seed-30/regional-expansion-47.manifest.json`.
- Prueba: `tests/original-seed-corpus-30.test.mjs`.
- Total acumulado: **157 textos originales redactados** (30 + 60 + 20 + 47).
- Cobertura de etiquetas: **97/97**; se dispone de al menos una pieza redactada por cada etiqueta objetivo.
- Corpus empírico verificado: **0**; readiness: **0/97**.

Las 47 piezas son textos originales redactados por el asistente, no observaciones recopiladas en comunidades ni validación de dialectos. Se mantienen excluidas de los umbrales de adquisición real. Las etiquetas `nb` y `nn` conservan su código de idioma propio; las etiquetas regionales indican el perfil editorial previsto, pendiente de revisión humana independiente.
