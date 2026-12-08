# DATA-151 / DATA-152 — adquisición Wikisource exacta por tag y cobertura externa 30/97

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe una antigua búsqueda, descarga, preflight, importación o preparación de material de terceros. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue una restricción histórica y quedó supersedida como prohibición general por la autorización transversal de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) del 2026-12-06. Esta ficha conserva un registro de una adquisición anterior; cualquier uso actual de sus fuentes/datos exige revalidar release, derechos, manifiesto, privacidad y finalidad conforme a DATA-159. No reutilizar automáticamente archivos, transcripciones, corpus, perfiles ni recibos aquí descritos sin revalidar los derechos y controles de la fuente concreta. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** 2 — adquisición externa auxiliar, calidad y trazabilidad  
**Rama:** `area2/data151-wikisource-exact-tag-coverage`  
**Uso:** entrenamiento auxiliar exclusivamente; no es DATA-30 propio ni contenido gold.

## DATA-151 — importación por tag exacto

El importador `scripts/prepare-wikisource-training-corpus.mjs` admite los 97 tags declarados por el registro de alcance. Cada página debe declarar explícitamente:
- `baseLanguage` y `languageTag` exactos del catálogo 30/97.
- `sourceEdition`, edición concreta de Wikisource consultada; se limita a una etiqueta segura de host y debe mapear al idioma base.
- La revisión de derechos por obra y jurisdicción exigida por DATA-148.
- Para cualquier tag regional distinto del idioma base, `variantReview`: mismo `languageTag`, edición fuente exacta y método `assistant-ai-locale-evidence-review` o `human-native-language-review`, con razonamiento, confianza alta, referencia y evidencia HTTPS.

No se deriva `en-US` de `en` ni se copia una página a otro tag. Una página en una edición base puede declararse para un tag regional solo cuando la edición fuente coincide con el tag y la revisión asistida por IA encuentra evidencia lingüística específica para ese contenido; la herramienta conserva el método y no afirma validación por hablante nativo.

El JSONL privado mantiene edición fuente, tag explícito, revisión de variante, IDs y revisión exacta de MediaWiki, licencias separadas de obra/transcripción y SHA-256. Nada de eso se sube a Git ni se incorpora a DATA-30.

El resumen de preparación aporta conteo por los 30 idiomas y los 97 tags, tags representados/ausentes y total de páginas regionales atestadas. El reporte no muestra texto, IDs ni hashes individuales.

## DATA-152 — auditoría de recibos y matriz 30/97

`scripts/audit-external-training-coverage.mjs` inspecciona únicamente:
`2/.private-training-corpus/wikimedia-wikisource/<version>/prepared-training.jsonl`.

Valida:
- esquema, versión y pertenencia al catálogo de cada tag;
- fuente y edición Wikisource HTTPS, pageId, revisionId y timestamp;
- licencia de obra (solo Public Domain/CC0) separada de la licencia de transcripción;
- revisión asistida por IA o humana de derechos por obra/jurisdicción;
- para tags regionales, revisión asistida por IA o humana coincidente por tag;
- unicidad de documentos, revisiones y textos por idioma base;
- SHA-256 real de cada texto privado.

Solo después agrega las cantidades exactas por idioma/tag en `sourceCoverageMatrix`. Los informes externos no publican texto, IDs, hashes ni rutas privadas. La cobertura base de Tatoeba sigue siendo solo base; evidencia de catálogo Common Voice no equivale a descarga/importación. Wikisource suma cobertura exacta únicamente desde registros privados preparados y revisados.

## Ejecución

```bash
npm --prefix 2 run prepare:wikisource-training-corpus -- --manifest ./wikisource-reviewed-pages.json --dataset-version SNAPSHOT
npm --prefix 2 run audit:external-training-coverage
```

El manifiesto y los expedientes de derechos/variante deben ser reales y mantenerse fuera de Git. La adquisición requiere red. No se han creado páginas, autores, revisiones ni manifiestos ficticios.

## Estado y límites

El código y tests demuestran el flujo con fixtures; **eso no demuestra que se haya descargado una obra real ni que haya cobertura Wikisource 30/97**. Hasta que se suministre un manifiesto legítimo y se ejecute en el equipo conectado, el auditor debe informar 0 documentos Wikisource y 97 tags pendientes.

Wikisource permanece externo y auxiliar. No cambia `original-written-*`, DATA-30, G-DATA-30, G-EXTRACT-30 ni COMPRENSIÓN-30.

### Revisión IA (actualización 2026-12-08)

Cuando no hay revisores humanos, el asistente realiza la revisión de cada obra y tag regional con evidencia concreta. Se registra `assistant-ai-evidence-review` para derechos y `assistant-ai-locale-evidence-review` para variante. La revisión regional solo se acepta si la edición de origen es exactamente el tag objetivo; la revisión no se etiqueta como validación humana nativa. Los casos de confianza media/baja o evidencia incompleta quedan fuera del intake.
