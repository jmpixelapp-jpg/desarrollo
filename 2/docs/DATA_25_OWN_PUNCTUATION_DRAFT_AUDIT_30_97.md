> **ACLARACIÓN DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` de los borradores de puntuación son etiquetas heredadas, no un requisito de revisión humana. La evaluación lingüística la realiza el asistente de IA conforme a DATA-189; la auditoría técnica de puntuación no equivale a esa evaluación ni a gold. Mantener la procedencia AI-assisted y la evaluación pendiente hasta registrar evidencia.

# DATA-25 — Auditoría tipográfica de muestras propias en 30 idiomas / 97 variantes

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos de superficie  
**Paquete:** 0.12.73  
**Estado:** IMPLEMENTADO; BUILD, SUITE DE ÁREA 2, AUDITOR E INTEGRACIÓN 2→3 APROBADOS  
**Origen de los datos:** tres colecciones originales del propio proyecto, no registradas y pendientes de revisión humana.

## 1. Objetivo

Incorporar una capa de observación literal de signos tipográficos y un auditor reproducible para los borradores de puntuación creados por el proyecto. La auditoría permite medir qué signos aparecen y verificar custodia e integridad de muestras distribuidas en 30 idiomas base y 97 tags BCP 47.

No determina que una muestra sea natural, correcta, normativa, dialectal o representativa. No convierte los borradores en corpus humano ni los admite al intake productivo.

## 2. Colecciones verificadas

| Colección | Alcance | Muestras |
|---|---:|---:|
| Puntuación base | 30 idiomas × 6 tipos | 180 |
| Puntuación para variantes compatibles | 62 variantes × 6 tipos | 372 |
| Chino tradicional independiente | 5 variantes Hant × 6 tipos | 30 |
| **Total** | **97 tags** | **582** |

Los seis tipos son `statement`, `question`, `quotation`, `dialogue`, `number-date` y `ellipsis`. Las 62 muestras regionales reutilizan la línea base del idioma y declaran expresamente que no afirman diferencias léxicas/editoriales. Las cinco variantes Hant disponen de muestras propias separadas; no se copia como evidencia tradicional el lote simplificado.

## 3. Verificaciones de integridad y procedencia

El auditor `scripts/audit-own-punctuation-drafts.mjs` lee los registros y los archivos locales de Área 1 sin modificarlos. Antes de observar signos, verifica:

- ruta relativa acotada, archivo regular y no simbólico, resolución dentro de la raíz autorizada;
- UTF-8 estricto, sin BOM, representación UTF-8 canónica y salto final LF;
- `byteLength` y SHA-256 del archivo y de los lotes declarados;
- JSONL sin líneas vacías, objetos con esquema exacto y sin campos extra;
- identidad única de muestra, idioma base, tag, scripts y dirección;
- seis tipos distintos por variante y mapa `codePoints`/`codePointCount` idéntico al texto;
- autoría propia asistida por IA, ausencia de dataset externo y estados de revisión/derechos todavía pendientes;
- correspondencia exacta con los 97 tags que declaran los 30 manifiestos vigentes.

Una modificación de bytes se rechaza, aunque el JSONL alterado siga siendo sintácticamente legible. El informe no reproduce los campos `text` ni `noteEs`.

## 4. Observador tipográfico de Área 2

Nuevo módulo: `src/source-punctuation-observations.ts`.

El observador recorre el texto Unicode y emite signos candidatos con:
- superficie literal y valor de punto de código;
- inicio y final exclusivos en offsets UTF-16 del texto original;
- rol candidato: cierre de enunciado, interrogación, separador, apertura/cierre/ambigüedad de cita, apertura/cierre de paréntesis o corchetes, guion/raya, elipsis, barra y otros signos;
- recuentos por rol y por punto de código;
- estados `complete` o `partial`, presupuesto consumido y rango pendiente exacto.

Utiliza una tabla interna explícita del proyecto. No equivale a la categoría Unicode completa de puntuación ni a una norma editorial. Conserva signos tal como llegan y no los corrige, normaliza ni interpreta como diálogo, énfasis, turno o voz.

## 5. Uso

Desde la raíz del repositorio:

```sh
npm --prefix 2 run audit:own-punctuation-drafts
```

Para indicar otra raíz local de Área 1 o guardar el informe en una ruta privada:

```sh
npm --prefix 2 run audit:own-punctuation-drafts -- --area1-root ../1 --output ../private/punctuation-audit.json
```

El comando imprime métricas agregadas o guarda un informe protegido con permisos locales restringidos. No escribe en los archivos fuente ni en los manifiestos.

## 6. Validación CI

Workflow Área 2 → 3: [#46711320115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46711320115).

- Typecheck/build de Área 2: **success**.
- Suite de Área 2: **909/909**.
- Auditor anterior del paquete QA: **success**, 30 idiomas / 97 variantes.
- Suite de Área 3: **1.259/1.259**.
- Integración real Área 2→3: **15/15**.
- Nueva prueba de auditoría: **582/582 muestras verificadas**, 97 variantes, seis tipos por tag; la prueba negativa de bytes alterados fue rechazada.

El workflow cruzado [#46711320104](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46711320104) ejecutó además los tres builds, pero registró un fallo en la suite de Área 1, fuera de este cambio. El workflow específico Área 2→3 es el resultado de referencia para este paquete.

## 7. Procedencia, límites y puertas oficiales

Las 582 muestras son borradores originales asistidos por IA; no son documentos escritos por personas ni evidencia observada. Sus estados siguen siendo:
- autoría: `assistant-generated-original-sample`;
- revisión lingüística: `pending-native-speaker-review`;
- revisión de derechos: `pending-formal-human-confirmation`;
- condición empírica: no empírico;
- integración: no registrada.

Por tanto:
- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Efecto de DATA-25 sobre las puertas: `none`.
- Elegibilidad para intake productivo: `false`.
- Interpretación: **BLOQUEADA**.

La auditoría acredita integridad técnica y extracción de signos candidatos, no calidad lingüística ni titularidad jurídica. La revisión humana independiente por variante y la confirmación de derechos siguen pendientes.

## 8. Continuidad

1. Mantener el auditor en la suite de Área 2 y conservar sus verificaciones de bytes.
2. Ampliar la tabla interna solo mediante fixtures propios y documentar sus límites.
3. Aplicar el mismo contrato de integridad a nuevos originales propios cuando se incorporen, sin inventar procedencia.
4. Recibir/revisar por separado evidencia humana por idioma y variante.
5. No registrar estas colecciones en `manifest.resources`, no convertirlas en `literary-corpus`/`dialogue-corpus`/`gold-evaluation` y no desbloquear interpretación.
