# Corte integrado de cobertura de corpus externos — 2026-12-02

## Resumen verificable

| Evidencia | Resultado | Qué significa |
|---|---:|---|
| Tatoeba, consulta real CC0, límite 1 registro por idioma | 20 de 30 idiomas con una muestra | Se descargó una oración de muestra por idioma respondido; no es corpus completo ni entrenamiento |
| Common Voice Scripted Speech 27.0 | 14 de 30 locales base exactos | API pública: 170 elementos leídos; archivos todavía no descargados |
| Common Voice, variantes regionales adicionales | 3 (zh-CN, zh-HK, zh-TW) | Variantes del idioma chino; pendientes de revisión regional |
| Señales de fuente combinadas | 23 de 30 | Unión de 20 idiomas con muestra Tatoeba y 14 idiomas con ficha Common Voice exacta; no equivale a datos persistidos ni corpus completo |
| Archivos Common Voice descargados/importados | 0 / 0 | El descubrimiento consultó metadatos, no los archivos |
| Entrenamientos de modelo ejecutados | 0 | El trabajo implementó preparación y lectura de datos, no el entrenamiento de parámetros |

## Resultado real de Tatoeba

El smoke test de CI se ejecutó con --languages=all --max-per-language=1 --cc0-only. Obtuvo 20 registros temporales en 20 idiomas:

en, zh, es, fr, de, ru, ja, pt, it, ar, nl, hi, bn, pl, sv, he, uk, cs, da, no.

Diez códigos no devolvieron registro en esa pasada: ko, ur, tr, fa, id, vi, el, ro, th, ta. Se registró un error de adquisición HTTP 400 para el código de fuente persa fas; debe investigarse el mapeo de ese idioma por separado. No convertir automáticamente fas a pes o prs sin fijar el perfil lingüístico que se quiere representar.

La auditoría de las 20 muestras temporales devolvió pass-with-coverage-gaps y cero problemas de integridad. Esto demuestra que los registros recibidos pasaron las comprobaciones de procedencia, licencia, idioma y hash; no demuestra calidad humana, representatividad ni suficiencia de corpus.

**Retención:** los 20 registros y sus manifiestos se escribieron solo en almacenamiento temporal del runner de GitHub Actions. El workflow registró storedInRepository: false, uploadedAsArtifact: false y runnerTempOnly: true. No se subió texto de Tatoeba a Git ni se retuvo al terminar el runner.

## Resultado de Common Voice Scripted Speech 27.0

La consulta pública en vivo reportó y leyó 170 elementos, identificó 14 locales base exactos y dejó 3 variantes regionales separadas.

Locales exactos:

ar, bn, cs, da, de, el, en, es, hi, ko, nl, ro, ru, uk.

Variantes regionales pendientes:

- zh-CN: chino mandarín de China continental.
- zh-HK: locale de Hong Kong; requiere confirmar variedad lingüística y no asumir que es mandarín.
- zh-TW: mandarín taiwanés/chino tradicional.

Las tres variantes se mantienen en un registro separado y no suman como coincidencias exactas del locale base zh. Los identificadores y enlaces están en data/external-corpus/common-voice-v27-availability.json.

**Descargas:** downloadedPackageCount: 0. La consulta del catálogo no descargó paquetes Common Voice. El importador local solo admite train.tsv o train.tsv.gz, requiere confirmación explícita de release, licencia CC0-1.0 y locale y descarta identificadores de hablantes, rutas, audio y metadatos demográficos.

## Siete objetivos sin señal positiva en este corte

La unión de las 20 muestras Tatoeba y los 14 paquetes Common Voice exactos deja siete códigos sin señal positiva de estas dos fuentes:

fa, id, ta, th, tr, ur, vi.

No significa que no existan corpus adecuados en otros releases o fuentes. El descubrimiento Common Voice también mostró tres variantes chinas que requieren una decisión lingüística aparte.

## Siguiente trabajo prioritario

1. Resolver el HTTP 400 de fas sin adivinar una variante persa; revisar el código de idioma que admite Tatoeba y la definición del objetivo fa.
2. Buscar fuentes autorizadas para fa, id, ta, th, tr, ur, vi.
3. Descargar Common Voice solo desde la cuenta autorizada y en almacenamiento privado; verificar paquete, locale, release y CC0-1.0.
4. Ejecutar importación y auditoría real de los TSV; el catálogo no se debe contar como transcripciones adquiridas.
5. Conectar los manifiestos de entrenamiento al futuro entrenador. Aún faltan tokenizer, arquitectura, objetivo de aprendizaje, optimizador, checkpoints y evaluación del modelo.

## Reglas de conteo

- Catálogo/listado no equivale a descarga.
- Una muestra real no equivale a corpus suficiente.
- Corpus importado no equivale a entrenamiento ejecutado.
- Corpus externo CC0 no equivale a datos originales propios ni a revisión lingüística humana.
- No publicar en Git el corpus, audio, TSV, JSONL de entrenamiento, manifiestos privados, claves ni pesos resultantes.
