# RUNTIME-30 — entrenamiento con literatura autorizada

**Política:** `OWNER-CC0-PD-TRAINING-2026-12-05`  
**Fuentes:** 30 exactas, una por idioma base, definidas en `data/external-corpus/authorized-literature-sources-v1.json`.

## Alcance de la primera ejecución

El pipeline descarga únicamente las fuentes registradas, valida título/autor/idioma/licencia y derechos con los comprobantes fijados, y utiliza una muestra de hasta 120.000 puntos de código por idioma. Texto y OCR permanecen en memoria o temporales privados y se descartan. No se guardan frases, archivos fuente ni n-gramas literales.

El entregable es un perfil estadístico privado `hashed-unicode-character-ngram-frequency-profile` con órdenes 1, 2 y 3. Cada secuencia de caracteres se sustituye por SHA-256; el perfil conserva conteos, no cadenas fuente. El formato es compatible con `characterNgramProfileJson` y `characterNgramProfileSha256` de `processLanguageDocument`.

## Qué demuestra y qué no

Demuestra que se ejecutó un entrenamiento estadístico con textos reales de los 30 idiomas y que el perfil resultante puede validarse/cargarse en el runtime. No es un modelo neuronal/LLM y no enseña por sí solo morfología, sintaxis, significado contextual, relaciones semánticas ni pragmática. No mide precisión general ni equivale a evaluación gold independiente.

El texto indonesio procede de OCR no revisado. La cobertura es de una obra por idioma, con sesgo de época y género. No se declara aceptación lingüística de ningún idioma o variante a partir de este perfil.

## Evidencia y privacidad

El informe separado registra fuente/autor/locale, licencia y jurisdicción, URLs de derechos, hashes SHA-256, bytes/puntos de código procesados, SHA-256 del perfil y verificación del runtime. Ningún texto fuente debe aparecer en informes, logs, artefactos o Git.

El workflow conserva temporalmente solo el perfil hasheado y el informe de procedencia como artefacto de acceso privado, con retención limitada; elimina la carpeta temporal de origen y OCR al finalizar.
