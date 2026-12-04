# Corpus humano público — Área 3

Este directorio contiene muestras de textos originales escritos por personas, incorporadas desde tres fuentes cuyos archivos/contenidos se declaran CC0 1.0: Tideswell Multilingual Classics, RoDraCor y Grundtvig's Works. Se incorporan exclusivamente para desarrollo y evaluación interna de COMPRENSIÓN-30.

## Estado exacto al 2026-12-03

- **29/30 idiomas** tienen una muestra humana fuente incorporada.
- **29 archivos** registrados en `manifest.json`.
- **0 muestras gold**: ninguna está anotada ni validada por revisores humanos independientes.
- **1 idioma pendiente**: `id`. El rumano se incorporó desde RoDraCor y el danés desde Grundtvig's Works; las fuentes se registran individualmente.
- Los archivos son muestras de literatura histórica; no representan conversación moderna, todos los dialectos ni toda la variación regional.

## Fuente y licencia

Fuentes: [tideswellgroup/multilingual-classics-markdown](https://github.com/tideswellgroup/multilingual-classics-markdown), [dracor-org/rodracor](https://github.com/dracor-org/rodracor) y [chcaa/grundtvigs-works](https://huggingface.co/datasets/chcaa/grundtvigs-works). Cada registro conserva la URL exacta, locale BCP-47, autor, fecha, licencia declarada y referencia inmutable upstream (Git blob SHA o commit SHA).

La declaración CC0 se comprueba para cada fuente y archivo incorporado; no se extiende a materiales externos, cubiertas, ilustraciones, marcas ni capas editoriales ajenas. El estado de derechos por país y la edición exacta debe comprobarse antes de cualquier redistribución o uso fuera del ámbito interno autorizado.

## Autorización permanente de adquisición

El usuario autorizó expresamente (2026-12-03) la búsqueda y adquisición proactiva por Internet de textos humanos de dominio público/CC0 para desarrollo y evaluación interna. **No volver a pedir este permiso** dentro del alcance y condiciones documentados en [AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md](AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md). La autorización no cubre material protegido, redistribución externa ni entrenamiento.

## Documentos de referencia

- Muestra rumana: `ro/001-ro.md`, obra teatral de Vasile Alecsandri (1854), extraída de RoDraCor CC0. Muestra danesa: `da/001-da.md`, ensayo de Grundtvig (1804; fallecido en 1872), extraído de Grundtvig's Works CC0 con commit upstream fijado. Ambas requieren comparación editorial y revisión de derechos local antes de gold.

- [Informe de análisis 29/30 idiomas](ANALISIS_29_IDIOMAS_2026-12-03.md): resultados de 29 documentos completos, métricas de superficie, revisión Unicode y brecha indonesia.
- [Informe inicial de 27 muestras](ANALISIS_INICIAL_2026-12-03.md): registro histórico del primer lote y tratamiento de los 320 avisos Unicode.
- [Guía de anotación y validación humana](GUIA_ANOTACION_VALIDACION.md): protocolo para convertir fuentes en gold revisado de forma independiente.

## Estructura

- `manifest.json`: registro canónico de procedencia, derechos, calidad y estado de cada muestra.
- `<idioma>/001-<idioma>.md`: texto original y frontmatter de la obra.
- `../CORPUS_HUMANO_FUENTES_PUBLICAS.md`: política ampliada de adquisición, filtros, fuentes faltantes y limitaciones.
- `../../scripts/audit-public-domain-human-corpus.mjs`: auditor de integridad reproducible.

## Separación obligatoria de estados

1. `human_authored_public_domain`: texto histórico escrito por personas y admitido como material fuente.
2. `synthetic_test`: texto generado para pruebas técnicas; nunca se mezcla con corpus humano.
3. `human_gold`: subconjunto distinto que solo puede crearse después de anotación independiente por hablantes competentes, revisión de desacuerdos y registro de evidencias. Actualmente: **cero**.

La mera autoría humana del libro no valida automáticamente una interpretación, una referencia, una identidad o una anotación del motor.

## Reglas de admisión y no admisión

- No incorporar traducciones modernas protegidas ni ediciones cuyo estado de derechos no esté despejado.
- Excluir temporalmente transcripciones con OCR no verificado, defectos relevantes sin resolver o licencias incompatibles con el criterio CC0 de este lote.
- No inferir que una variante regional cubre todas las variantes de su idioma.
- No inferir que un libro en Malay histórico equivale a Indonesian moderno.
- No convertir textos en datos de entrenamiento ni redistribuirlos fuera del uso autorizado sin revisión específica.
- Conservar la atribución/procedencia incluso cuando CC0 no la exija.

## Verificación

Desde `3/`:

```sh
node scripts/audit-public-domain-human-corpus.mjs
node scripts/analyze-public-domain-human-corpus.mjs --output reports/public-domain-human-analysis.json
node --test tests/public-domain-human-corpus.test.mjs
```

El auditor valida UTF-8, unicidad, frontmatter, idioma, longitud mínima, rutas contenidas en este directorio y calcula SHA-256 de cada archivo. Su resultado es una auditoría de integridad del corpus incorporado, no una certificación legal, lingüística ni gold.


El análisis completo ejecuta `understandMultilingualDocument` sobre el texto completo de cada muestra y genera conteos de candidatos por idioma. Para una prueba rápida limitada a una ventana inicial, usar `--max-text-units-per-document 1800`. El análisis completo más reciente procesó 29/29 documentos sin errores; los resultados y limitaciones están en `ANALISIS_29_IDIOMAS_2026-12-03.md`. El informe inicial de 27 muestras se conserva como registro histórico. Los conteos son diagnósticos de superficie y no métricas de exactitud ni gold.
