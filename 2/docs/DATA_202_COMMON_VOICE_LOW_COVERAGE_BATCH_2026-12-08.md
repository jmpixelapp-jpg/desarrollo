# DATA-202 — priorización de lotes Common Voice v27 para idiomas con menor cobertura

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Rama:** `area2/verify-autoregressive-output-and-locale-balance-20261208`  
**Fuente:** Mozilla Common Voice Scripted Speech v27.0  
**Licencia declarada por el catálogo oficial:** CC0-1.0  
**Estado:** selección y configuración implementadas; descarga autenticada pendiente de ejecución.

## Selección prioritaria

El informe de unión de corpus del 2026-12-08 identifica diez idiomas sin documentos Tatoeba aceptados y dos idiomas sin MASSIVE (checo y ucraniano). Common Voice v27 ofrece paquetes exactos para los siguientes siete idiomas, todos por debajo del límite de archivo comprimido de 2 GiB configurado en el importador:

| Tag exacto | Idioma | Tamaño de catálogo |
|---|---|---:|
| el | Griego | 810.317.154 bytes |
| id | Indonesio | 1.531.290.920 bytes |
| ko | Coreano | 218.606.550 bytes |
| ro | Rumano | 1.162.757.816 bytes |
| hi | Hindi | 573.120.742 bytes |
| vi | Vietnamita | 484.501.767 bytes |
| he | Hebreo | 150.764.700 bytes |

La lista se establece como valor predeterminado tanto en el importador privado como en el workflow manual, respetando el máximo de siete datasets por lote. Se añaden pruebas que fijan exactamente esta selección.

## Reglas de importación preservadas

- Solo la columna `sentence` de `validated_sentences.tsv`.
- Solo paquetes v27.0 con licencia CC0-1.0 verificada contra catálogo y API.
- Filtros obligatorios: `is_used=true`, `clips_count>=1`, texto no vacío.
- Se excluyen audio, identificadores de hablantes, edad, género, acentos y demás metadatos personales.
- Los archivos, manifiestos y texto permanecen en almacenamiento privado; solo se publican informes agregados y perfiles derivados.
- Los tags base no se expanden artificialmente a variantes regionales. Cada variante requiere evidencia de locale exacto.

## Limitaciones y próximos pasos

El catálogo prueba que el paquete existe, no que se haya descargado ni que contenga un número determinado de frases. La adquisición requiere el secreto `MDC_API_KEY` y ejecución manual del workflow; esta modificación no declara que los siete lotes hayan sido descargados.

Los paquetes de persa y tamil y tailandés exceden el límite actual de 2 GiB y no se incorporan a este lote. Requieren un plan de extracción/descarga por segmentos compatible con los límites de seguridad antes de cambiar el límite global. Los tags regionales que no aparecen en el catálogo v27.0 permanecen como brechas explícitas.

## Validación

La CI debe confirmar:
1. selección exacta de siete tags;
2. rechazo de tags no registrados, duplicados y lotes de más de siete;
3. manifiestos CC0 exactos;
4. suites Área 2 y contratos inter-área.

La cobertura se actualizará únicamente con recibos de importación que acrediten documentos aceptados por tag.
