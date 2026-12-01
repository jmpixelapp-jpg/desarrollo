# LNG-011B.24 — Léxico base candidato para 67 variantes regionales

**Área:** 1 — Ingesta  
**Rama:** main  
**Familia candidata:** `lexicon`  
**Ubicación:** `data/own-language-packs/drafts/lexicon-regional-67-v0.1.0/`  
**Autoría:** borrador original asistido por IA  
**Política:** no se importan datasets ni contenido lingüístico de terceros  
**Estado:** no registrado en los manifiestos funcionales; revisión humana pendiente.

## 1. Qué se añadió

Se prepara una base de 16 conceptos léxicos para cada una de las 67 etiquetas BCP 47 no-base de los 30 paquetes. Se reutiliza únicamente el léxico base original interno de cada idioma (`own-core-lexicon-0.1.0.jsonl`), con nuevos IDs y etiqueta de variante exacta. El resultado esperado es 67 × 16 = 1.072 registros JSONL.

No se introducen nuevas formas dialectales por conjetura ni se afirma que un lema sea propio de una región. La finalidad es mantener una base común de conceptos para que la revisión posterior pueda confirmar, corregir o sustituir las formas de cada locale.

## 2. Clasificación obligatoria

Cada fila conserva:
- `authorship=assistant-generated-original-draft`;
- `sourcePolicy=no-third-party-dataset-used`;
- `reviewStatus=pending-native-speaker-review`.

Cada variante se registra como `shared-base-language-baseline`, con `regionalFormDifferenceClaimed=false`, `empiricalStatus=not-empirical-corpus` y `packageIntegration=false`.

Esta colección es contenido original candidato; no es evidencia de uso regional, no constituye corpus humano, no es gold y no debe promoverse a los manifiestos activos sin revisión real. No aumenta los contadores aprobados de G-DATA-30.

## 3. Generación reproducible

- Generador: `scripts/create-own-regional-lexicon-draft.mjs`.
- Pruebas: `tests/own-regional-lexicon-draft.test.mjs`.
- Crear los archivos: `npm --prefix 1 run draft:regional-lexicon`.
- Verificar contrato y cobertura: `npm --prefix 1 run verify:regional-lexicon-drafts`.

El generador lee el registro maestro, los 30 manifiestos y el recurso léxico base de 16 entradas de cada paquete. Rechaza idiomas incompletos, variantes duplicadas o bases léxicas que no cumplan el contrato. Produce dos partes JSONL y un registro con recuentos, byteLength y SHA-256. La salida se crea sin sobrescribir archivos existentes.

## 4. Criterios comprobables

- 30 códigos base consultados desde el registro maestro.
- 67 variantes adicionales, derivadas de manifiestos.
- 16 conceptos por variante; 1.072 filas en total.
- IDs únicos por etiqueta y concepto.
- No se copian recursos de terceros ni se traducen documentos.
- Revisión nativa/regional y revisión de derechos pendientes.
- Ningún cambio en `manifest.resources` ni en G-DATA-30.

## 5. Límite y siguiente paso

La base común no debe confundirse con una lexicografía dialectal. La siguiente etapa para este material es revisión competente variante por variante; las diferencias se incorporan solo cuando una persona revisora aporte evidencia y el cambio quede trazado. El objetivo inmediato sigue siendo obtener y completar recursos propios verificables para las 97 variantes, no iniciar interpretación lingüística de producto.

**Estado de cierre de esta entrega:** borrador regional candidato; no acreditado como dato lingüístico real revisado.


## Publicación e integridad remota — 2026-12-01

Se publicó el lote en dos archivos JSONL y un registro:

| Archivo | Variantes | Filas | Bytes UTF-8 | SHA-256 |
|---|---:|---:|---:|---|
| `entries-part-01.jsonl` | 42 | 672 | 269.391 | `051e89383aaed3e2e1bdc3e569a89ef042024b29762dfcf7ab5bacf4e793da0b` |
| `entries-part-02.jsonl` | 25 | 400 | 160.365 | `368f5f4d3bdf75c56a0a1b951b19df3b4c070bf673005dad721fc8157874fd97` |

Total: **67 variantes / 1.072 registros / 429.756 bytes**. El registro incluye 30 idiomas base, las variantes, los 16 conceptos por variante, las fuentes internas de cada léxico base, y las etiquetas de autoría/revisión/aptitud empírica. Los hashes se calcularon sobre bytes UTF-8 exactos. La prueba de CI compara el contenido publicado con la generación reproducible y verifica ambas huellas.

El contenido se origina exclusivamente en los 16 conceptos de los recursos propios `own-core-lexicon-0.1.0.jsonl` ya presentes. La derivación hacia las variantes está registrada como baseline compartido; no supone que las formas sean distintivas de una región. Los datos siguen en `drafts/`, sin manifiestos activos ni efecto sobre G-DATA-30. Revisión nativa, derechos y aptitud empírica continúan pendientes.
