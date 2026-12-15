# DATA-30 — control de derechos y OCR del candidato ucraniano

**Fecha:** 2026-12-15  
**Carpeta:** `2/`  
**Fuente:** https://huggingface.co/datasets/PleIAs/Ukrainian-CulturalHeritage-Books

## Hallazgo que bloquea una admisión automática

La ficha narrativa declara que la colección fue limitada a publicaciones anteriores a 1884 y que el conjunto es de dominio público. Sin embargo, la vista de filas publicada por Hugging Face muestra registros con fechas 1886, 1902, 1919, 1921, 1922, 1935 y 1947, además de fechas ausentes.

Esto es una discrepancia material entre la declaración general de curación y los metadatos de filas que actualmente se muestran. No debe resolverse suponiendo que la vista previa está equivocada ni aceptando todo el dataset como dominio público.

## Esquema visible de la vista Parquet

La vista muestra columnas:
- `file_id`
- `date`
- `word_count`
- `character_count`
- `complete_text`
- `ocr_quality`
- `share_nonchar`

La muestra pública incluye varios registros con OCR de calidad variable y texto con errores de reconocimiento. DATA-30 no ha descargado ni consumido estos registros.

## Decisión DATA-30

- **No admitir el dataset completo** como fuente de entrenamiento basándose solo en la licencia/declaración general.
- Aplicar un filtro por registro: fecha anterior a 1884 como puerta inicial; fecha ausente o posterior/en el umbral se rechaza o queda en cuarentena.
- La fecha por sí sola no sustituye la verificación de autoría y plazo de derechos; conservar `file_id`, URL/identificador de Internet Archive, fecha, autor si se recupera, evidencia de derechos y SHA-256.
- Evaluar OCR antes de preparar texto: `ocr_quality` y `share_nonchar` son señales del publicador, no garantías de calidad. Validar script cirílico, proporción de letras, caracteres de sustitución, texto vacío, duplicados y estructura.
- No solicitar `complete_text` durante la fase de inspección de metadatos.
- No inferir variantes regionales a partir de la etiqueta general ucraniano.

## Estado comprobable

- Ficha y vista de filas consultadas.
- Muestra visible: existen fechas posteriores a 1884 y valores ausentes.
- **Cero documentos adquiridos por DATA-30 en esta revisión.**
- **Cero registros habilitados para entrenamiento por este informe.**
- No aumenta la cobertura entrenable ni demuestra aprendizaje.

## Evidencia pública

- Ficha y vista de filas: https://huggingface.co/datasets/PleIAs/Ukrainian-CulturalHeritage-Books
- Vista del espejo de la colección y descripción de procedencia: https://huggingface.co/datasets/JoTalbot/Ukrainian-CulturalHeritage-Books
