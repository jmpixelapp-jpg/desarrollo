# DATA-151 / DATA-152 — adquisición Wikisource exacta por tag y cobertura externa 30/97

> **REGISTRO HISTÓRICO — POLÍTICA ACTUALIZADA (2026-12-06):** los datos/resultados de esta ficha se conservan como evidencia histórica. La restricción consulta-only y la exigencia de revisión lingüística humana/nativa quedan sustituidas por DATA-159, PROJECT_PERMISSIONS.md y DATA-189. La evaluación de variantes la realiza el asistente de IA; los requisitos de derechos/licencia por obra continúan. El importador histórico aún contiene contratos de revisión humana y debe adaptarse antes de usarlo bajo la política actual. No presentar el código como actualizado ni ejecutar un bypass.


**Área:** 2 — adquisición externa auxiliar, calidad y trazabilidad  
**Rama:** `area2/data151-wikisource-exact-tag-coverage`  
**Uso:** entrenamiento auxiliar exclusivamente; no es DATA-30 propio ni contenido gold.

## DATA-151 — importación por tag exacto

El adaptador `scripts/prepare-wikisource-training-corpus.mjs` contiene soporte de catálogo para los 97 tags, pero su wrapper npm está bloqueado por el guard compartido y su esquema de variante sigue siendo heredado. Esta sección describe el contrato histórico implementado, no una vía actualmente ejecutable. Cada página del contrato heredado declaraba explícitamente:
- `baseLanguage` y `languageTag` exactos del catálogo 30/97.
- `sourceEdition`, edición concreta de Wikisource consultada; se limita a una etiqueta segura de host y debe mapear al idioma base.
- La revisión de derechos por obra y jurisdicción exigida por DATA-148.
- Para cualquier tag regional distinto del idioma base, `variantReview`: mismo `languageTag`, método heredado `human-native-language-review`, referencia del revisor, fecha y evidencia HTTPS. **Este campo no satisface DATA-189 y no debe exigirse como validación lingüística vigente.**

No se deriva `en-US` de `en` ni se copia una página a otro tag. La política vigente exige evaluación lingüística por IA según DATA-189, no revisión nativa humana. El adaptador todavía no acepta el contrato nuevo: hasta migrarlo y probarlo, no se debe ejecutar ni contabilizar cobertura regional con esta ficha.

El JSONL privado mantiene edición fuente, tag explícito, revisión de variante, IDs y revisión exacta de MediaWiki, licencias separadas de obra/transcripción y SHA-256. Nada de eso se sube a Git ni se incorpora a DATA-30.

El resumen de preparación aporta conteo por los 30 idiomas y los 97 tags, tags representados/ausentes y total de páginas regionales atestadas. El reporte no muestra texto, IDs ni hashes individuales.

## DATA-152 — auditoría de recibos y matriz 30/97

`scripts/audit-external-training-coverage.mjs` inspecciona únicamente:
`2/.private-training-corpus/wikimedia-wikisource/<version>/prepared-training.jsonl`.

Valida:
- esquema, versión y pertenencia al catálogo de cada tag;
- fuente y edición Wikisource HTTPS, pageId, revisionId y timestamp;
- licencia de obra (solo Public Domain/CC0) separada de la licencia de transcripción;
- atestación de derechos por obra/jurisdicción;
- para tags regionales, atestación humana coincidente por tag (regla heredada del esquema; pendiente de sustitución por evidencia DATA-189);
- unicidad de documentos, revisiones y textos por idioma base;
- SHA-256 real de cada texto privado.

Solo después agrega las cantidades exactas por idioma/tag en `sourceCoverageMatrix`. Los informes externos no publican texto, IDs, hashes ni rutas privadas. La cobertura base de Tatoeba sigue siendo solo base; evidencia de catálogo Common Voice no equivale a descarga/importación. Wikisource suma cobertura exacta únicamente desde registros privados preparados y revisados.

## Ejecución

```bash
npm --prefix 2 run prepare:wikisource-training-corpus -- --manifest ./wikisource-reviewed-pages.json --dataset-version SNAPSHOT
npm --prefix 2 run audit:external-training-coverage
```

El manifiesto y los expedientes de derechos deben ser reales y mantenerse fuera de Git. La adquisición requiere red y migración previa del wrapper/guard y del esquema de variante a DATA-189. No se han creado páginas, autores, revisiones ni manifiestos ficticios.

## Estado y límites

El código y tests demuestran el flujo con fixtures; **eso no demuestra que se haya descargado una obra real ni que haya cobertura Wikisource 30/97**. Hasta que se suministre un manifiesto legítimo y se ejecute en el equipo conectado, el auditor debe informar 0 documentos Wikisource y 97 tags pendientes.

Wikisource permanece externo y auxiliar. No cambia `original-written-*`, DATA-30, G-DATA-30, G-EXTRACT-30 ni COMPRENSIÓN-30.