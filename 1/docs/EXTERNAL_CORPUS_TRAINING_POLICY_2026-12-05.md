> **DOCUMENTO HISTÓRICO — 2026-12-06:** describe el alcance estadístico que existía el 5 de diciembre. Desde el 6 de diciembre, el propietario también autoriza entrenamiento neuronal privado de un modelo propio con las mismas 30 fuentes exactas. No utilizar este documento para negar ese permiso ampliado. Ver [autorización neuronal vigente](RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md) y [política operativa actual](EXTERNAL_CORPUS_TRAINING_POLICY.md).

# RUNTIME-30 — entrenamiento con literatura autorizada

**Política:** `OWNER-CC0-PD-TRAINING-2026-12-05`  
**Fuentes:** 30 exactas, una por idioma base, definidas en `data/external-corpus/authorized-literature-sources-v1.json`.

## Alcance de la primera ejecución

El pipeline descarga únicamente las fuentes registradas, valida título/autor/idioma/licencia y derechos con los comprobantes fijados, y utiliza una muestra de 4.000 puntos de código por idioma en la primera ejecución (ajustable con límite inicial de 6.000). Texto y OCR permanecen en memoria o temporales privados y se descartan. No se guardan frases, archivos fuente ni n-gramas literales.

La muestra se divide de forma no solapada: 75% inicial para entrenamiento y 25% final para holdout interno de cada fuente. El holdout se puntúa contra los 30 perfiles, pero nunca se incorpora a los conteos de entrenamiento. Sus métricas se etiquetan expresamente como evaluación interna de la misma obra, no como validación independiente ni gold.

El entregable es un perfil estadístico privado `hashed-unicode-character-ngram-frequency-profile` con órdenes 1, 2 y 3. Cada secuencia de caracteres se sustituye por SHA-256; el perfil conserva conteos, no cadenas fuente. El formato es compatible con `characterNgramProfileJson` y `characterNgramProfileSha256` de `processLanguageDocument`.

## Qué demuestra y qué no

Demuestra que se ejecutó un entrenamiento estadístico con textos reales de los 30 idiomas y que el perfil resultante puede validarse/cargarse en el runtime. No es un modelo neuronal/LLM y no enseña por sí solo morfología, sintaxis, significado contextual, relaciones semánticas ni pragmática. El holdout interno solo mide separación dentro de la misma obra por idioma; no mide generalización a otra obra, dialecto, periodo o género y no equivale a evaluación gold independiente.

El texto indonesio procede de OCR no revisado. La cobertura es de una obra por idioma, con sesgo de época y género. No se declara aceptación lingüística de ningún idioma o variante a partir de este perfil.

## Evidencia y privacidad

El informe separado registra fuente/autor/locale, licencia y jurisdicción, URLs de derechos, hashes SHA-256, bytes/puntos de código procesados, partición 75/25, métricas de holdout, SHA-256 del perfil y verificación del runtime. Ningún texto fuente debe aparecer en informes, logs, artefactos o Git.

El repositorio GitHub `jmpixelapp-jpg/desarrollo` es público. Por seguridad no se sube el perfil ni el informe como artefacto CI: ambos permanecen únicamente en el runner temporal, se valida que el runtime consuma el perfil para 30/30 idiomas y después se eliminan junto con los temporales OCR. Los logs públicos solo muestran conteos, estados y hashes, nunca el perfil ni texto fuente. No se crea una copia persistente para el propietario en esta ejecución.
