# Permiso del propietario — textos CC0/dominio público para RUNTIME-30

**Política vigente:** `OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05`
**Ámbito:** exclusivamente RUNTIME-30 (`1/`).

## Autorización expresa

El propietario autoriza adquirir y procesar textos auténticos escritos por personas de Internet para acelerar el desarrollo de RUNTIME-30, únicamente desde la lista cerrada:

`1/data/external-corpus/authorized-literature-sources-v1.json`

La versión registrada contiene exactamente 30 idiomas/fuentes: 27 obras del repositorio `tideswellgroup/multilingual-classics-markdown` fijado a un commit y publicadas con contenido CC0 1.0, dos obras Project Gutenberg con declaración de dominio público y un escaneo original indonesio de 1918 con declaración de dominio público en Indonesia.

## Usos permitidos

- Adquirir textos de la allowlist y comprobar la procedencia, el idioma, la licencia y el hash.
- Probar ingestión UTF-8, Unicode, segmentación, offsets, reconstrucción y rendimiento del runtime.
- Probar las capas morfológica/sintáctica, contextual, gramatical/semántica y pragmático-cultural, sin fingir que una transcripción/OCR está anotada gold.
- Ejecutar evaluación estadística interna y entrenar perfiles privados propios de n-gramas de caracteres.
- Preparar lotes de casos para evaluación posterior por hablantes competentes.

## Condiciones y exclusiones

Solo se admite CC0 1.0 o dominio público verificable por obra y jurisdicción. Se prohíbe CC BY, CC BY-SA, CC BY-NC, CC BY-ND, PROBLEM, unknown, unverified y cualquier licencia dudosa. No copiar código de terceros. Una nueva fuente requiere revisión de derechos y entrada a la allowlist antes de adquisición.

Esta autorización no reabre Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA ni adaptadores históricos/genéricos. El registro Tatoeba mantiene descarga/importación/entrenamiento/evaluación en false y su adaptador suspendido.

## Privacidad

Texto bruto en memoria; PDF/imágenes de OCR solo en temporales privados borrados al finalizar. No incluir corpus bruto, frases, OCR o extractos en Git ni en artefactos CI. Se permite guardar perfiles privados con n-gramas hasheados, hashes SHA-256, métricas y procedencia. No imprimir texto fuente en logs.

## Diferencia entre entrenar y aceptar

Un perfil estadístico de caracteres no es un LLM y no demuestra comprensión morfológica, sintáctica, semántica, pragmática ni cultural. El holdout del mismo libro no es validación independiente. La aceptación por idioma exige casos gold, dos hablantes competentes independientes, especialización de variante, adjudicación separada y autenticación externa de sus credenciales. No certificar hablantes mediante referencias autodeclaradas.
