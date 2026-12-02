# DATA-71 — segunda narración extensa original para los 97 tags

**Fecha:** 2026-12-02  
**Área:** Carpeta 2  
**Rama:** `main`  
**Prioridad:** P0 — adquisición original en 30 idiomas

## Objetivo

Ampliar la profundidad documental del corpus mediante una segunda narración extensa, independiente y original para cada tag del catálogo: 30 códigos base y 67 variantes regionales. Cada texto se redactó directamente para su idioma/tag; no es una traducción de la primera narración ni de una plantilla compartida.

## Entrega material

- Archivo: `data/original-written-corpus-30/written-corpus-30-data71.jsonl`.
- Registros nuevos: 97; 30 base y 67 regionales.
- Géneros: `original-long-form-2` y `original-variant-long-form-2`.
- Cada registro contiene tres párrafos, document ID único y source ID único.
- Los 97 textos son distintos entre sí y no duplican textos de los ocho shards anteriores.
- El lote respeta idioma base, tag, script, dirección y partición del catálogo/registro previo.

## Composición del corpus tras DATA-71

| Medida | Total |
|---|---:|
| Idiomas base | 30 |
| Tags lingüísticos | 97 |
| Escritos totales | 1.358 |
| Escritos base | 420 |
| Escritos regionales | 938 |
| Escritos literarios | 1.067 |
| Escritos dialogales | 291 |
| Narraciones extensas | 194 |
| Narraciones extensas por tag | 2 |
| Párrafos por narración extensa | 3 |

Cada tag dispone ahora de tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una nota de campo y dos narraciones extensas.

## Integración técnica

El preparador consume nueve shards JSONL. Valida 1.358 documentos, IDs y textos únicos, catorce documentos por tag, y los dos nuevos géneros. `longFormStructure` informa 194 narraciones, mínimo/máximo/promedio de dos por tag, cobertura de 97 tags y tres párrafos por documento. Cada escrito pasa por `acquireSourceText`; el informe conserva hashes y métricas, no el texto fuente ni sus superficies.

Comandos desde la raíz:

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 test
```

## Procedencia y límites

Los 97 textos son contenido original del proyecto creado con asistencia de IA. No son autoría humana, no son gold y no están certificados por hablantes nativos. No se usa contenido, código, modelos, paquetes ni recursos de terceros. No se marca `humanAuthored`, no se eleva G-DATA-30 ni G-EXTRACT-30, no se habilita intake productivo y no se inicia interpretación.

## Validación

**CI DATA-71 confirmado:** workflow [46849705222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46849705222), código probado en HEAD `eef8847560d7e80a9da408b152c2b06443de9255`. Type-check/build independiente de Carpeta 2: success; suite de Carpeta 2: **1.031/1.031 pass, 0 fail**; auditoría de corpus QA 30 idiomas / 97 tags: success.

El resumen de adquisición registró 30 idiomas, 97 tags, 420 documentos base, 938 regionales, **1.358/1.358 documentos completos**, 0 parciales, 334.550 unidades de texto procesadas, 1.358 textos únicos, 97 segundas narraciones extensas y 0 discrepancias de escritura/dirección. La suite comprobó 194 narraciones extensas: dos por tag, tres párrafos por documento.

El mismo workflow completó correctamente las pruebas reales de integración Carpeta 2→3. La suite independiente de Carpeta 3 quedó en failure (40/2.210 pruebas; 2.170 pass); no corresponde a los resultados de Carpeta 2 y no se modificó esa carpeta. El workflow global concluyó failure por ese resultado ajeno a DATA-71.
