# Corpus humano público — Área 3

Este directorio contiene muestras de literatura original escrita por personas, localizadas en un corpus externo cuyo contenido bajo `books/` se declara CC0 1.0 Universal. Se incorporan exclusivamente para desarrollo y evaluación interna de COMPRENSIÓN-30.

## Estado exacto al 2026-12-03

- **28/30 idiomas** tienen una muestra humana fuente incorporada.
- **28 archivos** registrados en `manifest.json`.
- **0 muestras gold**: ninguna está anotada ni validada por revisores humanos independientes.
- **2 idiomas pendientes**: `id`, `da`. Las rutas candidatas se documentan; el idioma rumano ya se incorporó desde RoDraCor bajo CC0.
- Los archivos son muestras de literatura histórica; no representan conversación moderna, todos los dialectos ni toda la variación regional.

## Fuente y licencia

Fuente principal: [tideswellgroup/multilingual-classics-markdown](https://github.com/tideswellgroup/multilingual-classics-markdown). El proyecto declara que el contenido del directorio `books/` se publica bajo CC0 1.0 Universal y conserva metadatos por obra. Cada registro de nuestro manifiesto conserva la URL de la fuente primaria, el local BCP-47, autor, año, licencia declarada y Git blob SHA de origen.

La declaración CC0 corresponde al contenido incorporado desde ese repositorio; no debe extenderse a imágenes, cubiertas, ilustraciones, marcas ni materiales ajenos a `books/`. El estado de derechos por país y la edición exacta debe comprobarse antes de cualquier redistribución o uso fuera del ámbito interno autorizado.

## Autorización permanente de adquisición

El usuario autorizó expresamente (2026-12-03) la búsqueda y adquisición proactiva por Internet de textos humanos de dominio público/CC0 para desarrollo y evaluación interna. **No volver a pedir este permiso** dentro del alcance y condiciones documentados en [AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md](AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md). La autorización no cubre material protegido, redistribución externa ni entrenamiento.

## Documentos de referencia

- Muestra rumana incorporada: `ro/001-ro.md`, obra teatral de Vasile Alecsandri publicada en 1854, extraída de RoDraCor con licencia CC0 declarada por corpus y TEI. Comparar conversión con XML antes de gold.

- [Informe de análisis inicial por idioma](ANALISIS_INICIAL_2026-12-03.md): resultados del análisis completo de las 27 muestras y tratamiento de los 320 avisos Unicode.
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


El análisis completo ejecuta `understandMultilingualDocument` sobre el texto completo de cada muestra y genera conteos de candidatos por idioma. Para una prueba rápida limitada a una ventana inicial, usar `--max-text-units-per-document 1800`. La ejecución completa de 27/27 documentos quedó aprobada en CI; los resultados están en `ANALISIS_INICIAL_2026-12-03.md`. Los conteos son diagnósticos de superficie y no métricas de exactitud ni gold.
