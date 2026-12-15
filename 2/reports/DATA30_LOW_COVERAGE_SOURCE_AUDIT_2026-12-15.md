# DATA-30 — auditoría de fuentes para idiomas con menor cobertura

**Fecha de revisión:** 2026-12-15  
**Alcance:** solo `2/`; investigación de fuentes, no incorporación ni entrenamiento.

## Hallazgo principal: HPLT v3.0

La publicación oficial HPLT v3.0 ofrece mapas de descarga por idioma, shards Zstandard JSONL y manifiesto agregado. La ficha declara CC0 para el empaquetado del dataset, pero también aclara que HPLT no es titular del texto subyacente y que el usuario debe respetar el marco legal aplicable. Por tanto, **la licencia CC0 del empaquetado no se interpreta como licencia CC0 de cada documento**.

El manifiesto público registra:

| Código HPLT | Idioma | Documentos | Tokens | Shards | Bytes comprimidos |
|---|---|---:|---:|---:|---:|
| `ces_Latn` | Checo | 107,802,248 | 126,248,065,449 | 11 | 182,916,484,191 |
| `ukr_Cyrl` | Ucraniano | 80,026,949 | 81,215,575,658 | 8 | 137,162,019,051 |

Estos volúmenes son estadísticas de la colección, **no documentos descargados, aceptados, preparados ni consumidos por DATA-30**.

- Catálogo oficial: https://hplt-project.org/datasets/v3.0
- Manifiesto: https://data.hplt-project.org/three/sorted/manifest.json
- Mapas: https://data.hplt-project.org/three/sorted/ces_Latn.map y https://data.hplt-project.org/three/sorted/ukr_Cyrl.map
- Formato documentado: JSONL comprimido con Zstandard, metadatos de URL, identificación lingüística, texto y señales de PII.

### Decisión de admisión

**No admitir HPLT v3.0 como corpus de entrenamiento por ahora.** La atribución CC0 de su empaquetado no despeja los derechos de los textos web subyacentes. Un futuro adaptador solo podrá conservar candidatos para revisión de procedencia y derechos por documento; no podrá convertir automáticamente todo el shard en datos autorizados ni asignar variantes regionales a partir de la etiqueta de idioma.

## Candidatos adicionales

### BYOB Public-Domain Book Corpus

La ficha pública de Hugging Face declara una curación de dominio público, con fuentes de Project Gutenberg, Standard Ebooks, Internet Archive y Wikisource; declara CC0-1.0 y ofrece manifiestos por nivel. La ficha también advierte que parte del aparato editorial de Wikisource puede estar bajo CC-BY-SA y que se debe verificar el dominio público en la jurisdicción propia.

- Ficha: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus
- Declara incluir literatura checa y ucraniana, entre otros idiomas.
- Declara 83.1 millones de filas en la configuración 2xlarge y 10.18 mil millones de caracteres en el nivel 4xlarge.

**Estado:** candidato prioritario para inspeccionar manifiestos por obra/autor y recuperar procedencia exacta. No importado. No usar la configuración pretokenizada como si fuera corpus documentado: el flujo DATA-30 debe reconstruir registros desde textos fuente con identificadores, licencia, URL de origen y hashes verificables.

### OPUS SUMMA v1 — apoyo ucraniano paralelo

La ficha OPUS declara CC0 y publica un corpus inglés–ucraniano con 1,879,570 segmentos y 88,229 tokens ucranianos.

- Ficha: https://opus.nlpl.eu/datasets/SUMMA
- Estado: candidato auxiliar para tareas paralelas y evaluación; no sustituye escritos monolingües ni demuestra cobertura de variantes regionales.

## Próximas acciones técnicas

1. Inspeccionar manifiestos y muestras de BYOB para confirmar que cada texto checo/ucraniano conserva una fuente y evidencia de dominio público por obra; descartar registros sin trazabilidad.
2. Si esa evidencia es suficiente, implementar un importador privado de muestras acotadas, sin credenciales, con hash de origen, licencia, jurisdicción, idioma, deduplicación y separación train/validation/test por obra.
3. Para OPUS SUMMA, comprobar archivos descargables, licencia de la versión exacta, separación de documentos paralelos y contaminación entre particiones antes de preparar una muestra privada.
4. Mantener HPLT como fuente de candidatos/metadatos hasta que los derechos del texto subyacente puedan verificarse; no contar sus millones de documentos como cobertura utilizable.
5. Tras cada importación válida, medir por separado documentos recibidos, aceptados, rechazados, preparados, elegibles y efectivamente consumidos por el optimizador; nunca sumar presencia de catálogo como datos entrenados.

## Estado verificable

- HPLT: catálogo y manifiesto consultados; **cero documentos adquiridos por esta revisión**.
- BYOB: ficha consultada; **cero documentos adquiridos por esta revisión**.
- OPUS SUMMA: ficha consultada; **cero documentos adquiridos por esta revisión**.
- DATA-30 owned corpus, motor, checkpoints y pruebas no se modifican en este informe.
- No se declara aumento de cobertura entrenable, aprendizaje ni mejora de calidad a partir de estos hallazgos.
