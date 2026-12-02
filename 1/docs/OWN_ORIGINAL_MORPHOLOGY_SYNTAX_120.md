# Borrador original de morfología y sintaxis — 30 idiomas

**Lote:** `OWN-MORPH-SYNTAX-120-2026-12-01` · **Versión:** 0.1.0 · **Fecha:** 2026-12-01  
**Archivo:** `data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl`

## Entrega material

Se incorporaron **120 registros nuevos**, exactamente cuatro por cada uno de los 30 idiomas base:

| Familia | Clases | Registros |
|---|---|---:|
| Morfología | paradigma flexivo o estrategia analítica de número; derivación o composición | 60 |
| Sintaxis | cláusula declarativa simple; relación subordinada-principal | 60 |
| **Total** | **4 clases × 30 idiomas** | **120** |

Los registros contienen formas y ejemplos escritos directamente en el idioma objetivo. Los datos morfológicos contemplan estrategias analíticas cuando la lengua no marca número mediante flexión obligatoria (por ejemplo, vietnamita y tailandés); no se inventa un paradigma flexivo para esas lenguas. Los análisis de derivación, composición, constituyentes y subordinación son candidatos, no reglas aprobadas.

## Cobertura por idioma

| Código | Idioma | Registros |
|---|---|---:|
| `en` | Inglés | 4 |
| `zh` | Chino mandarín | 4 |
| `es` | Español | 4 |
| `fr` | Francés | 4 |
| `de` | Alemán | 4 |
| `ru` | Ruso | 4 |
| `ja` | Japonés | 4 |
| `pt` | Portugués | 4 |
| `it` | Italiano | 4 |
| `ar` | Árabe | 4 |
| `ko` | Coreano | 4 |
| `nl` | Neerlandés | 4 |
| `hi` | Hindi | 4 |
| `bn` | Bengalí | 4 |
| `ur` | Urdu | 4 |
| `tr` | Turco | 4 |
| `pl` | Polaco | 4 |
| `sv` | Sueco | 4 |
| `fa` | Persa | 4 |
| `id` | Indonesio | 4 |
| `vi` | Vietnamita | 4 |
| `el` | Griego | 4 |
| `he` | Hebreo | 4 |
| `uk` | Ucraniano | 4 |
| `ro` | Rumano | 4 |
| `cs` | Checo | 4 |
| `th` | Tailandés | 4 |
| `da` | Danés | 4 |
| `no` | Noruego | 4 |
| `ta` | Tamil | 4 |

## Trazabilidad

Cada fila identifica `entryId`, lote, idioma/tag/variante base, escritura, dirección, familia y clase. Los paradigmas registran lema, categoría, formas, rasgos y ejemplos; la derivación registra base, forma derivada, proceso y ejemplo. Las muestras sintácticas guardan la oración y constituyentes/cláusulas con offsets UTF-16 calculados sobre la cadena exacta.

Todos los registros declaran `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage: true`, `translatedFrom: null`, `externalTextCopied: false`, `sourcePolicy: no-third-party-dataset-used`, revisión nativa/derechos/privacidad pendientes, `not-gold`, `not-empirical-corpus` y `packageIntegration: false`.

## Integridad verificada tras la publicación

- Recuperación desde la rama `main` y análisis JSONL: **PASS**.
- 120 filas, 30 códigos, cuatro filas por código y 120 IDs únicos: **PASS**.
- Cuatro clases por idioma (dos morfológicas y dos sintácticas): **PASS**.
- Spans y conectores sintácticos comprobados mediante offsets UTF-16 contra el texto literal: **PASS**.
- Tamaño exacto UTF-8: **149,031 bytes**.
- SHA-256 del archivo: `67e95ca682514d5edd7c9d1507f7642c01a650073693c0d3d6e9fe7f5fbde7ba`.

La integridad estructural no certifica la corrección lingüística. No se afirma precisión, corpus humano, gold, derechos aprobados ni paquete funcional.

## Límites pendientes

1. Revisión por hablantes competentes de los 30 idiomas y corrección de formas, ejemplos y etiquetas gramaticales.
2. Doble revisión y adjudicación si se destinan datos a evaluación gold.
3. Evidencia documental de derechos y privacidad antes de cualquier promoción.
4. Ampliar paradigmas, alomorfía, concordancia, orden de constituyentes, subordinación no temporal y variación regional.
5. Los idiomas base no representan automáticamente las 67 variantes adicionales.

## Siguiente trabajo

Crear contenido específico para variantes regionales y ampliar las familias morfológica/sintáctica. Mantener los borradores fuera de `manifest.resources`; no elevar DATA-30, G-DATA-30, corpus empírico ni gold por esta entrega.
