# Corte integrado de cobertura de corpus externos — 2026-12-02

## Resumen verificable

| Evidencia | Resultado | Qué significa |
|---|---:|---|
| Tatoeba, consulta real CC0, límite 1 registro por idioma | 20 de 30 idiomas con una muestra | Evidencia de al menos una frase en esa consulta, no corpus completo ni entrenamiento |
| Common Voice Scripted Speech 27.0 | 14 de 30 locales base exactos | API pública: 170 elementos leídos; paquetes aún no descargados |
| Common Voice, variantes regionales adicionales | 3 (`zh-CN`, `zh-HK`, `zh-TW`) | Variantes chinas; separadas del locale base `zh` |
| Señales de fuente combinadas (Tatoeba con muestra o Common Voice con paquete exacto) | 23 de 30 | Unión de 20 muestras Tatoeba y 14 locales exactos Common Voice; los idiomas repetidos se cuentan una sola vez. No equivale a descarga completa ni entrenamiento |
| Archivos Common Voice descargados/importados | 0 / 0 | La consulta de metadatos no descargó paquetes |
| Entrenamientos ejecutados con estos resultados | 0 | La revisión no ejecutó un entrenamiento de modelo |

## Resultado real de Tatoeba

El smoke test de CI se ejecutó con `--languages=all --max-per-language=1 --cc0-only`. Encontró 20 registros en 20 idiomas. Diez códigos no devolvieron registro en esa pasada: `ko`, `ur`, `tr`, `fa`, `id`, `vi`, `el`, `ro`, `th`, `ta`. La auditoría de los registros temporales devolvió `pass-with-coverage-gaps` y 0 problemas de integridad. El proceso registró 1 error de adquisición; por eso el estado global fue parcial.

Los 20 idiomas con muestra positiva, deducidos del conjunto objetivo de 30 menos esos diez, son: `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `nl`, `hi`, `bn`, `pl`, `sv`, `he`, `uk`, `cs`, `da`, `no`.

**Retención:** los 20 registros y sus manifiestos se escribieron solo en el directorio temporal del runner. El workflow confirmó `storedInRepository: false`, `uploadedAsArtifact: false` y `runnerTempOnly: true`. No se subió ningún texto de Tatoeba a Git.

Un idioma sin muestra en esta ejecución no se clasifica como inexistente ni como definitivamente sin licencia: puede requerir otra consulta, otra licencia autorizada, un alias de locale o una fuente diferente. El único error de adquisición debe analizarse por separado de los diez resultados sin registro.

## Resultado de Common Voice Scripted Speech 27.0

Los 15 locales exactos identificados son: `ar`, `cs`, `el`, `en`, `fa`, `he`, `it`, `ja`, `nl`, `pl`, `pt`, `ru`, `ta`, `th`, `ur`. El catálogo tiene `downloadedPackageCount: 0`; no hay archivos de Common Voice incorporados.

También se documentó una variante regional candidata: `zh-TW`, descrita en su ficha como mandarín taiwanés (`cmn-TW`) y chino tradicional. No suma como coincidencia exacta de `zh`. La ficha prohíbe intentar identificar hablantes y volver a alojar o compartir el dataset; el uso previsto para el proyecto se limita a transcripciones de entrenamiento, descartando audio, rutas, identificadores y demografía.

## Siete objetivos todavía sin señal positiva en este corte

Tras unir las muestras Tatoeba y los locales exactos Common Voice, los códigos sin señal positiva de fuente en esta revisión son: `fa`, `id`, `ta`, `th`, `tr`, `ur`, `vi`. Las variantes chinas no se cuentan como coincidencias exactas de `zh`, aunque `zh` sí tuvo muestra Tatoeba.

Esto es una lista de trabajo para buscar fuentes/variantes adicionales, **no una afirmación de que no existan corpus adecuados**. En Tatoeba, la consulta persa `fas` produjo HTTP 400; no se debe convertir automáticamente a `pes` o `prs` sin aclarar el perfil lingüístico del objetivo `fa`.

## Siguiente trabajo prioritario

1. Inspeccionar y clasificar el error de la consulta Tatoeba sin mezclarlo con idiomas sin resultados; repetir únicamente la consulta afectada.
2. Ejecutar el descubridor paginado de Common Voice y guardar el resumen de metadatos, sin descargar archivos ni guardar secretos en Git.
3. Priorizar fuentes CC0/licencia compatible para `ko`, `tr`, `id`, `vi`, `ro`; separar locale base, escritura y variante regional.
4. Descargar paquetes solo desde la cuenta autorizada y en almacenamiento privado; calcular SHA-256 y verificar el manifiesto.
5. Importar solo particiones `train`, auditar registros y después ejecutar entrenamiento; mantener aparte validación humana y evaluación gold.

## Reglas de conteo

- Catálogo/listado no equivale a descarga.
- Muestra real de una frase no equivale a corpus suficiente.
- Corpus importado no equivale a entrenamiento ejecutado.
- Contenido CC0 externo no equivale a validación lingüística nativa ni a datos originales propios.
- No publicar en Git archivos de corpus, audio, TSV, JSONL de entrenamiento, claves API o modelos resultantes.
