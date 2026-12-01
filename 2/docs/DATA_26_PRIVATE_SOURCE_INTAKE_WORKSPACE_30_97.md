# DATA-26 — staging privado y preflight de originales literarios/dialogales (30 idiomas / 97 variantes)

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de señales de fuente  
**Paquete:** 0.12.74  
**PR:** [#82](https://github.com/jmpixelapp-jpg/desarrollo/pull/82)  
**Estado:** implementado en rama de trabajo; CI específica Área 2→3 aprobada. Integración a `main` pendiente de esta PR.

## 1. Brecha que resuelve

Área 2 ya disponía de un importador JSONL de corpus y de una ruta Ed25519, pero el importador operativo recorría recursos que Área 1 ya hubiera colocado en `manifest.resources`. Faltaba el espacio previo para recibir originales internos, organizarlos por tag, comprobarlos con el extractor real y entregar a Área 1 metadatos/bytes listos para su registro.

DATA-26 añade ese eslabón sin modificar Área 1 y sin inventar corpus.

## 2. Workspace generado

Comando:

```sh
npm --prefix 2 run prepare:original-intake
```

Workspace por defecto: `2/.private-source-intake/`.

Se crea un plan a partir de los 30 manifiestos vigentes de Área 1, con 97 tags únicos y dos familias independientes por tag: `literary-corpus` y `dialogue-corpus`.

Cobertura preparada: **30 idiomas × 97 tags × 2 familias = 194 espacios vacíos**. Cada espacio contiene un `documents.jsonl` vacío y una plantilla `resource.template.json`. La plantilla no es un recurso registrado ni una aprobación: byteLength/hash, creador, fuente, derechos, privacidad y revisión deben completarse con información verificable.

El generador no crea texto narrativo, traducciones, ejemplos ni documentos ficticios. No sobrescribe archivos existentes, preserva datos locales, rechaza un workspace con contenido y sin plan compatible, y valida que el plan siga coincidiendo con los tags actuales. El directorio privado está ignorado por Git.

## 3. Preflight con el extractor real

Comando:

```sh
npm --prefix 2 run audit:original-intake -- --project-id ID
```

Opciones: `--area1-root RUTA`, `--workspace RUTA`, `--project-id ID` (obligatorio), `--output RUTA` (informe local sin texto fuente).

El preflight recorre los 194 slots y comprueba el registro/manifiestos actuales, plan local, archivos regulares, ausencia de enlaces simbólicos, contención de rutas, UTF-8 estricto, ausencia de BOM, byteLength, SHA-256, familia, tag y ruta canónica. Después llama a `ingestSourceCorpusJsonlResource`, el importador real de Área 2, para extraer métricas por documento/variante. El informe no serializa textos, excerpts ni notas.

## 4. Estados y mínimo estructural

Cada tag/familia conserva uno de estos estados:

- `not-received`: no hay bytes originales.
- `blocked`: ruta, esquema, UTF-8, hash, idioma, variante u otra validación no supera el control.
- `partial`: hay datos, pero faltan mínimos estructurales o la extracción quedó parcial.
- `pending-human-review`: la extracción estructural es suficiente; falta revisión independiente real.
- `pending-signature-verification`: el recurso declara revisión aprobada, pero sus firmas Ed25519 aún no han sido verificadas.

Mínimo estructural por tag: tres documentos, tres fuentes, dos titulares internos, dos géneros/registros y particiones `development`, `validation`, `test`. No se compensa una variante con otra. La misma fuente no puede cruzar particiones y no se admite texto duplicado dentro del mismo tag.

Esto no mide naturalidad, corrección, cobertura dialectal, gold ni competencia del autor/revisor.

## 5. Contrato de los originales

Los documentos deben ser creados internamente en el idioma/variante real, no traducciones de terceros ni material descargado. Cada fila conserva `sourceOrigin: "original"`, `recordKind: "single-language"`, `goldBaseLanguages: [idioma base]`, `rightsBasis: "author-owned"`, `sourceAvailable: true`, referencias internas de derechos/privacidad aprobadas, `sourceId`, `sourceOwnerId`, `genre`, `partition`, escritura, dirección y texto literal. La familia dialogal añade `turnCount`. Literatura/diálogo no puede incluir gold adjudicado.

## 6. Revisión y firmas

El preflight invoca deliberadamente la ruta no autenticada del importador. Por tanto, `reviewAssurance` sigue como `caller-attested-not-authenticated`; los indicadores de autoría/derechos autenticados y de verificación de firma son `false`. Incluso `review.status = approved` queda como `pending-signature-verification`.

Después de que Área 1 registre el recurso y existan aprobaciones/referencias reales, se ejecuta la ruta Ed25519 existente:

```sh
npm --prefix 2 run ingest:own-data -- --project-id ID --area1-root ../1 --trust-store ../private/trust-store.json --attestations-dir ../private/corpus-attestations
```

Se requiere firma del creador y de cada revisor declarado, contra claves públicas inscritas por el proyecto. No se generan identidades, claves ni firmas automáticamente. Una firma acredita posesión de clave, no identidad civil ni competencia lingüística.

## 7. Informe y puertas

El informe lista los 30 idiomas, 97 tags y 194 slots, incluidos los no recibidos. Siempre declara `productIntakeEligible: false`, `gateEffect: "none"` e `interpretation: "BLOCKED"`. No actualiza manifiestos de Área 1, G-DATA-30 ni G-EXTRACT-30.

## 8. Validación CI

Workflow específico [Área 2→3 #46714559310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46714559310):
- Build/typecheck Áreas 2/3: **success**.
- Suite Área 2: **918/918**.
- Auditor del piloto QA anterior: **success**.
- Suite Área 3: **1275/1275**.
- Integración real Área 2→3: **15/15**.

Workflow cruzado [#46714559329](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46714559329):
- Builds Áreas 1/2/3: **success**.
- Suite Área 2: **918/918**.
- Auditor QA: **success**.
- Suite Área 3: **1275/1275**.
- Integración cruzada 1→2→3: **21/21**.
- Suite Área 1: **1029/1032**, fallos tests 320, 1002 y 1004 (verificación XML/UCD/hash/licencias). No corresponden a código de Área 2; Área 1 no se modificó.

La prueba de workspace enlazado y las de hash/procedencia están incluidas en los 918 tests de Área 2.

## 9. Estado real y siguiente paso

Al implementar DATA-26, el staging contiene solo plantillas vacías: **0 documentos humanos recibidos**. No se han creado manuscritos ni se ha promovido QA sintético.

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Interpretación: **BLOQUEADA**.

Siguiente paso operativo: autores internos crean originales en los tags requeridos, completan procedencia/derechos/privacidad y los revisores humanos independientes los evalúan. Después, Área 1 registra los recursos y Área 2 ejecuta la ingesta Ed25519. Si no hay original real, se mantiene `not-received`; no se rellena con texto sintético.

## DATA-27 — unicidad de fuente entre tags (paquete 0.12.75)

El preflight compara ahora en memoria los 194 slots. Detecta un `sourceId` usado en más de un tag y un texto idéntico (SHA-256) repetido entre tags, aun con IDs distintos. Bloquea todos los slots implicados y añade contadores al informe v0.2.0. No exporta los IDs ni los hashes de los textos. Ver `DATA_27_CROSS_VARIANT_SOURCE_UNIQUENESS.md`.

La comprobación no detecta paráfrasis ni traducciones encubiertas; no autentica autoría, derechos ni revisión. Los originales deben seguir siendo independientes y creados internamente.

**Validación DATA-27:** el informe de preflight ahora es v0.2.0 e incorpora conflictos entre variantes. CI específica #46717402787: Área 2 920/920, Área 3 1294/1294 e integración 2→3 15/15. CI cruzada #46717402704: builds 1/2/3, Área 2 920/920, Área 3 1294/1294 e integración 1→2→3 21/21; Área 1 tuvo cuatro fallos externos (320/870/1009/1011).
