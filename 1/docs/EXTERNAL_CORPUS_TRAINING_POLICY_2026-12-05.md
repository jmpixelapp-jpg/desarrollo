# RUNTIME-30 — entrenamiento con literatura autorizada

**Política:** `OWNER-CC0-PD-TRAINING-2026-12-05`  
**Fuentes:** 30 exactas, una por idioma base, definidas en `data/external-corpus/authorized-literature-sources-v1.json`.

## Alcance de la primera ejecución

El pipeline descarga únicamente las fuentes registradas, valida título/autor/idioma/licencia y derechos con los comprobantes fijados, y utiliza una muestra de 4.000 puntos de código por idioma en la primera ejecución (ajustable con límite inicial de 6.000). Texto y OCR permanecen en memoria o temporales privados y se descartan. No se guardan frases, archivos fuente ni n-gramas literales.

El entregable es un perfil estadístico privado `hashed-unicode-character-ngram-frequency-profile` con órdenes 1, 2 y 3. Cada secuencia de caracteres se sustituye por SHA-256; el perfil conserva conteos, no cadenas fuente. El formato es compatible con `characterNgramProfileJson` y `characterNgramProfileSha256` de `processLanguageDocument`.

## Qué demuestra y qué no

Demuestra que se ejecutó un entrenamiento estadístico con textos reales de los 30 idiomas y que el perfil resultante puede validarse/cargarse en el runtime. No es un modelo neuronal/LLM y no enseña por sí solo morfología, sintaxis, significado contextual, relaciones semánticas ni pragmática. No mide precisión general ni equivale a evaluación gold independiente.

El texto indonesio procede de OCR no revisado. La cobertura es de una obra por idioma, con sesgo de época y género. No se declara aceptación lingüística de ningún idioma o variante a partir de este perfil.

## Evidencia y privacidad

El informe separado registra fuente/autor/locale, licencia y jurisdicción, URLs de derechos, hashes SHA-256, bytes/puntos de código procesados, SHA-256 del perfil y verificación del runtime. Ningún texto fuente debe aparecer en informes, logs, artefactos o Git.

El repositorio GitHub `jmpixelapp-jpg/desarrollo` es público. Por seguridad no se sube el perfil ni el informe como artefacto CI: ambos permanecen únicamente en el runner temporal, se valida que el runtime consuma el perfil para 30/30 idiomas y después se eliminan junto con los temporales OCR. Los logs públicos solo muestran conteos, estados y hashes, nunca el perfil ni texto fuente. No se crea una copia persistente para el propietario en esta ejecución.
