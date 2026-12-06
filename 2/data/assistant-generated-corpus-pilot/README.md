> **ACLARACIÓN DATA-189 — 2026-12-06:** `humanReviewStatus: pending-native-speaker-review` es un campo legado de este paquete QA. La evaluación lingüística de los borradores la realiza el asistente de IA según DATA-189; no se exige revisión nativa humana. Hasta ejecutar y registrar esa evaluación, el estado es not-run/pending-ai-evaluation. La clasificación assistant-generated-original-draft, humanAuthored:false, not-gold y exclusión del intake productivo se conserva sin cambios.

# Paquete de QA asistido por IA — 30 idiomas / 97 variantes

> **NO ES CORPUS HUMANO. NO ES GOLD. NO ES APTO PARA EL INTAKE PRODUCTIVO.**

Este directorio contiene material original breve creado por el asistente para probar el software propio de Área 2. No contiene corpus, obras ni traducciones de terceros.

## Clasificación obligatoria

Todo el material tiene las siguientes propiedades:

- `authorshipClass: assistant-generated-original-draft`
- `creatorReference: assistant:openai-gpt-6`
- `origin: project-created-ai-assisted`
- `humanAuthored: false`
- `humanReviewStatus: pending-native-speaker-review`
- `goldStatus: not-gold`
- `empiricalStatus: non-human-empirical`
- `thirdPartyContentUsed: false`
- `productIntakeEligible: false`

No convertir estas etiquetas, declaraciones ni pruebas en evidencia de autoría humana, revisión nativa, calidad lingüística o aprobación gold.

## Archivos

- `registry.json`: 30 idiomas, 97 tags BCP 47, escritura, dirección, sistema numérico previsto, origen, alcance y digest.
- `corpus-pilot-30-97.jsonl`: 291 documentos, tres por variante declarada, en particiones `development`, `validation` y `test`.

Longitud UTF-8 actual: 265.421 bytes. SHA-256: `5860111f524a04e55a6df723b496b8fd83f75f29d80c3273225e91676490c7c9`.

## Uso permitido

El uso se limita a regresión y QA mecánico de:
- routing por idioma/variante;
- integridad JSONL, UTF-8, byteLength y SHA-256;
- escrituras declaradas y dirección aproximada;
- grafemas, puntos de código, estructura y unidades candidatas;
- spans y offsets UTF-16;
- delimitadores/candidatos de cita;
- candidatos numéricos y ocho familias de dígitos.

Ejecutar desde la raíz del repositorio:

```sh
npm --prefix 2 run audit:assistant-corpus
```

Los workflows de CI `area-2-3-integration.yml` y `areas-1-2-3-integration.yml` ejecutan este mismo comando de forma automática después de la suite de Área 2.

## Prohibiciones

No:
1. copiar estos documentos a los manifiestos de Área 1;
2. registrarlos como `literary-corpus`, `dialogue-corpus` o `gold-evaluation`;
3. cambiar la clasificación AI-assisted a human-authored;
4. atribuir a una variante neutral cobertura dialectal;
5. sumar estos datos a G-DATA-30 o G-EXTRACT-30;
6. iniciar interpretación por el mero hecho de que la auditoría técnica pase.

## Evidencia

- Ficha DATA-17: `../../docs/DATA_17_ASSISTANT_GENERATED_CORPUS_PILOT_30_97.md`
- Ficha DATA-18: `../../docs/DATA_18_DIGIT_SYSTEMS_AND_SPAN_AUDIT_30_97.md`
- Auditor: `../../scripts/audit-assistant-generated-corpus.mjs`
- Pruebas: `../../tests/assistant-generated-corpus-pilot.test.mjs`
- Reporte CI: `../../reports/assistant-generated-corpus-pilot-30-97-2026-12-01.json`

**Estado de adquisición humana:** 0 documentos recibidos. G-DATA-30 = 0/30, G-EXTRACT-30 integral = 0/30. La interpretación permanece BLOQUEADA.


## Regresión adicional DATA-18.1

El paquete 0.12.66 añade dos pruebas de borde del detector numérico: sistemas de dígitos mezclados con offset UTF-16 después de emoji, y rango parcial exacto al agotar presupuesto. Ver `../../docs/DATA_18_1_MIXED_NUMERAL_REGRESSIONS_0.1.0.md` y `../../reports/DATA-18-1-mixed-numeral-regressions-CI-2026-12-01.json`.

Última CI del código de Área 2: **893/893** pruebas, auditor de 30/97 aprobado, integración 2→3 **15/15**, integración cruzada **21/21**. Esto prueba regresiones mecánicas sobre material QA AI-assisted; no abre las puertas de corpus humano/gold.


## DATA-19 — sondas adversariales

El auditor también ejecuta una sonda sintética en memoria para cada uno de los 97 tags. Cubre combinantes, dakuten japoneses, Hangul Jamo, conjuncts índicos, ZWJ/emoji, banderas, keycap, citas, separadores de línea, controles bidi y surrogate mal formado. La batería prueba particiones exactas de offsets y conserva solo métricas; no añade documentos al JSONL ni al intake.

Último resultado CI de Área 2: build success, 893/893, auditor success, 97/97 sondas completas, cero parciales. Ficha: `../../docs/DATA_19_ADVERSARIAL_UNICODE_STRESS_30_97.md`; reporte: `../../reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`.


## DATA-20 — QA de unidades textuales por variante

El auditor ejecuta 97 sondas de segmentación de unidades: zh/ja/th con lexicón provisional y segmentos unresolved, ko como eojeol, vi como sílabas y otros idiomas como candidatos ortográficos. Resultado CI: 97 complete, 0 partial, 1.709 candidatos, 11 unresolved, 3.607 spans. Ninguna de estas salidas se considera palabra validada ni evidencia de dialecto.

Ficha: ../../docs/DATA_20_TEXT_UNIT_ACQUISITION_PROBES_97_VARIANTS.md; reporte: ../../reports/DATA-20-text-unit-probes-97-2026-12-01.json.


## DATA-21 — presupuesto limitado y preservación de cola

El auditor corre también una segunda pasada con \`maxUnits: 1\` por variante. Debe devolver un único span inicial y una cola literal exacta en \`unprocessedRange\`. Resultado CI: 97/97 partial intencionales, 9.672 unidades UTF-16 pendientes y 97 spans de prefijo comprobados. La pasada de extracción completa sigue 97/97 complete.

Ficha: \`../../docs/DATA_21_TEXT_UNIT_BUDGET_97_VARIANTS.md\`; reporte: \`../../reports/DATA-21-text-unit-budget-97-2026-12-01.json\`.


## DATA-22 — presupuesto parcial en capas de superficie

Además de unidades textuales, la CI somete grafemas (\`maxGraphemes:1\`), citas (\`maxQuoteMarks:1\`) y números (\`maxCandidates:1\`) a presupuesto mínimo en cada variante. Resultado: 97/97 cortes parciales intencionales por capa; colas literales preservadas. No se cuentan como procesadas ni se agregan al corpus.

Ficha: \`../../docs/DATA_22_LAYER_BUDGETS_97_VARIANTS.md\`; reporte: \`../../reports/DATA-22-layer-budgets-97-2026-12-01.json\`.

## DATA-24 — robustez del piloto (0.12.72)

Se añadió `../../tests/source-acquisition-boundary-regressions.test.mjs`. Recorre las 97 variantes con fixtures sintéticos originales: CRLF, selectors, ZWJ, RI, enlaces Indic, citas anidadas, números con separadores y presupuestos en textos largos. Las pruebas de Área 2, build, auditoría del piloto e integración 2→3 pasaron en CI #46707402776.

No se añadieron filas al JSONL ni recursos a manifiestos. Los fixtures no equivalen a corpus humano, gold ni cobertura dialectal. Estado humano: 0 documentos; G-DATA-30 0/30; G-EXTRACT-30 0/30; interpretación BLOQUEADA.

## DATA-25 — auditoría de signos de tres colecciones propias

El auditor de Área 2 amplía las comprobaciones mecánicas más allá del piloto de QA y verifica tres borradores de puntuación no registrados: 180 muestras base, 372 variantes compatibles y 30 Hant independientes. Total **582 muestras en 97 tags**; seis tipos por variante. Valida UTF-8, hash, bytes, JSONL, codePoints, IDs, escrituras, dirección, tags y metadatos de autoría/revisión. Ejecuta un observador tipográfico interno y no exporta el texto de las muestras.

Comando: `npm --prefix 2 run audit:own-punctuation-drafts`; tests incluyen la auditoría de integridad y una mutación negativa de bytes. CI #46711320115: Área 2 909/909, auditor success, integración 2→3 15/15.

Estas colecciones son borradores propios assistant-generated-original-sample, no corpus humano/empírico/gold. Revisión nativa y derechos pendientes; no se copian a manifests ni al intake. G-DATA-30 0/30, G-EXTRACT-30 0/30, interpretación BLOQUEADA.

## DATA-44 — conteo específico de eojeol en la auditoría de 291 documentos

La auditoría de QA registra por separado `eojeol-candidate` en la extracción de los 291 documentos y en las 97 sondas de variante. En CI del HEAD `7dfc58f08912044059f4e536f9be4a37691f8bd2`, el piloto produjo 138 candidatos eojeol en los 291 documentos; las sondas produjeron seis: dos en cada una de las tres variantes coreanas. Las otras 94 variantes registraron cero.

Estos textos son originales generados por IA para QA: no son escritura humana, gold ni corpus productivo. No cambian G-DATA-30 ni G-EXTRACT-30.
