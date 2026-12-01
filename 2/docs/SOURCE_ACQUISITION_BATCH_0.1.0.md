# DATA-10 — Recepción y observación de lotes originales 0.1.0

**ID:** `2-DATA-10-SOURCE-ACQUISITION-BATCH-001`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — obtención real antes de interpretación  
**Módulo:** `src/source-acquisition-batch.ts`  
**API:** `observeSourceAcquisitionBatch(input, options?)`  
**Versión de paquete:** 0.12.37  
**Dependencias funcionales externas:** ninguna

## Objetivo y límite

Recibir snapshots canónicos de documentos originales después de su recepción autorizada en Área 1; ejecutar las 14 familias actuales del observador; y devolver recibos sin texto, cobertura por variante y por idioma, contadores por familia y omisiones.

Este módulo **no descarga, no contacta autores, no genera corpus y no inventa documentos**. No reemplaza la creación interna ni la revisión lingüística del proyecto. El host solo puede aportar documentos originales creados por el propio equipo del proyecto y cuya titularidad corresponda al proyecto. Se rechaza contenido encargado a autores externos, licenciado, cedido o importado de terceros. Los manuscritos internos y expedientes privados permanecen fuera del repositorio público.

## Alcance de idioma y variante

La entrada exige `targetVariantTags`: lista exacta de variantes BCP 47 tomada de los 30 manifiestos vigentes de Área 1. Debe contener al menos una variante para cada uno de los 30 idiomas y no admite duplicados. La lista admite hasta 500 variantes; el catálogo auditado actual declara 97.

Los documentos deben usar un tag incluido en esa lista y coherente con su código base. `nb` y `nn` se contabilizan bajo el idioma canónico `no`, pero permanecen separados como tags regionales. No se fusionan ni se convierten en una única variante de noruego.

Una variante declarada y no recibida aparece explícitamente como `not-received`. No se omiten filas porque no haya documentos. Un idioma puede aparecer como `partial` si se recibió una variante pero faltan otras variantes objetivo, faltan documentos o la extracción se truncó.

## Contrato de entrada

```ts
observeSourceAcquisitionBatch({
  projectId,
  targetVariantTags,
  documents: [{
    snapshot: {
      projectId, documentId, revision, language,
      title?, text, sourceFormat
    },
    languageTag,
    evidence: {
      sourceResourceId, sourceSha256, sourceByteLength,
      canonicalTextSha256, canonicalTextByteLength,
      origin, creatorReference, sourceReference, genreId, partition,
      rightsGrantReference, rightsReviewReference, rightsReviewStatus,
      privacyReviewReference, privacyReviewStatus,
      originalityDeclarationReference, originalityStatus,
      humanAuthorshipDeclarationReference, humanAuthorshipStatus,
      linguisticReviewReference, linguisticReviewStatus,
      reviewerReferences, reviewedAt, scriptTag, direction
    }
  }]
}, options?)
```

Formatos admitidos para el snapshot: txt, md, epub, pdf, docx, html o unknown. Cada documento requiere su ID, revisión y tag exacto. El texto no puede estar vacío y se limita a 2.000.000 unidades UTF-16 por documento.

## Evidencia obligatoria

- Origen único: `project-created`. `project-commissioned` y cualquier origen externo se rechazan.
- Identificador de recurso, hash SHA-256 y byteLength del archivo original.
- Hash y longitud UTF-8 del texto canónico.
- Referencias de creador, fuente/obra, género, concesión de derechos, revisión de derechos, privacidad, originalidad, autoría humana y revisión lingüística.
- Estados aprobados: derechos, privacidad, revisión lingüística y autoría humana; originalidad declarada como propia.
- Dos referencias distintas de revisores como mínimo; el creador no puede figurar como revisor de su propio documento.
- Fecha UTC, escritura ISO 15924 y dirección ltr/rtl.
- Partición independiente `development`, `validation` o `test`.

El estado `human-authored` exige una declaración humana explícita de un autor interno del proyecto; un texto generado por IA no se puede presentar como trabajo humano ni como corpus empírico humano. Las referencias y estados humanos son **caller-attested**: Área 2 verifica que los campos estén presentes y tengan forma válida, pero no autentica personas, contratos, titularidad, competencia profesional ni firmas. No se debe cambiar un estado a aprobado para sortear una revisión real pendiente.

## Comprobación criptográfica

Se añadió `src/sha256-utf8.ts`, implementación SHA-256 propia sin `crypto`, `TextEncoder`, paquetes ni servicios. Codifica escalares Unicode, sustituye surrogates aislados por U+FFFD, calcula la longitud exacta en bytes y recalcula el SHA-256 del texto UTF-8 recibido. El digest debe coincidir con `canonicalTextSha256`.

`sourceSha256` y `sourceByteLength` describen los bytes originales antes de extracción. Área 2 no recibe esos bytes y, por tanto, **no puede recalcular ese hash**: su verificación física corresponde al staging/auditor de Área 1. Área 2 comprueba el formato del digest recibido y deja explícita esa frontera de confianza.

## Reglas estructurales por variante

Una variante solo puede figurar como `readyForGoldAnnotation: true` cuando los documentos recibidos cumplen simultáneamente:
- 3 documentos completos como mínimo;
- 3 referencias de fuente independientes como mínimo;
- 2 creadores distintos como mínimo;
- 2 géneros/registros como mínimo;
- las tres particiones development, validation y test;
- extracción completa en todos los documentos.

Una misma `sourceReference` no puede cruzar particiones. Los mínimos se aplican **dentro de cada tag BCP 47** y no se compensa una variante con otra. Cumplirlos solo permite pasar a anotación gold; no acredita que esa anotación exista, esté adjudicada o haya sido medida.

## Ejecución y salida

El observador ejecuta las 14 familias disponibles: Unicode scalar, escritura, grafemas, líneas, párrafos, candidatos de oración, saltos de línea, líneas vacías, espacios, unidades textuales, spans de cita, aperturas de cita, delimitadores y secuencias numéricas.

El informe entrega:
- 30 filas de idioma;
- una fila por cada tag de `targetVariantTags`, incluidas las variantes sin recepción;
- documentos, fuentes, creadores, géneros, particiones, scripts y direcciones observados;
- estado por familia `not-evaluated`, `complete` o `partial`, con contadores;
- recibo por documento con ID, revisión, hashes, partición, estado, unidades procesadas, contadores y omisiones.

El informe no contiene manuscrito, excerpts, títulos ni cuerpos de documentos. Los límites configurables por lote son 1.000 documentos y 25 millones de unidades UTF-16 por defecto; máximos 5.000 documentos y 100 millones de unidades. Los límites por extractor siguen vigentes y un presupuesto agotado conserva el estado parcial.

## Semántica de estados

- `not-received`: no se aportó documento para ese tag objetivo.
- `partial`: existe recepción, pero no se cumplen mínimos estructurales o una extracción está truncada.
- `observed`: se recibieron documentos, extracción completa y mínimos estructurales cubiertos para ese tag.
- `readyForGoldAnnotation`: apto para iniciar anotación; no equivale a gold aceptado.
- `complete` del lote: todas las variantes objetivo cumplen mínimos y todas las extracciones se completaron. No significa precisión lingüística ni 30/30 validado.

El resultado siempre lleva `gateEffect: "none"`. La API no abre G-DATA-30 ni G-EXTRACT-30.

## Pruebas

Se añaden 17 escenarios de lote: vacío 30 idiomas/variantes, recepción parcial, separación de variantes, mínimos de corpus, particiones, idiomas/tags, aprobaciones, autoría humana, revisión independiente, longitud/hash UTF-8, duplicados, presupuestos, aislamiento del texto y objetos hostiles.

Se añaden 5 escenarios de SHA-256: vectores estándar para cadena vacía y `abc`, comparación independiente con UTF-8 multibyte, pares suplementarios, marcas combinantes, sustitutos aislados y entrada inválida. Son fixtures sintéticas de software; no son datos lingüísticos reales.

## Integración pendiente y estado honesto

Esta API directa de Área 2 todavía no es un handler del DAG ni modifica `EngineLanguage` compartido (`es|pt|en|und`). La integración canónica 30 idiomas requiere una propuesta coordinada entre Áreas 1/2/3 y no debe hacerse unilateralmente.

La revisión actual de los manifiestos muestra `resources: []` en los 30 paquetes y 0/97 variantes con originales aceptados en el tablero operativo. Por eso, la implementación hace posible procesar una recepción auténtica futura, pero no crea ni acredita datos reales inexistentes.

**G-DATA-30: 0/30. G-EXTRACT-30: 0/30 integral validado. Fase 2: BLOQUEADA.**
