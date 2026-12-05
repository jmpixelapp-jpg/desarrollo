# Permiso del propietario — textos CC0/dominio público para pruebas RUNTIME-30

**Política vigente:** `OWNER-CC0-PD-TEST-VALIDATION-2026-12-05`  
**Ámbito:** exclusivamente RUNTIME-30 (`1/`).

## Autorización expresa y lista cerrada

El propietario autoriza adquirir temporalmente textos auténticos escritos por personas únicamente desde:

`1/data/external-corpus/authorized-literature-sources-v1.json`

La versión registrada contiene exactamente 30 fuentes/idiomas: 27 obras del repositorio `tideswellgroup/multilingual-classics-markdown` fijado a un commit, con contenido CC0 1.0 y evidencia individual de dominio público; dos obras Project Gutenberg con declaración de dominio público en EE. UU.; y un escaneo original indonesio de 1918 con prueba de dominio público en Indonesia.

## Usos permitidos

- Adquirir temporalmente las fuentes incluidas en esa allowlist para pruebas funcionales y validación del runtime.
- Comprobar ingestión UTF-8/Unicode, segmentación, offsets, reconstrucción exacta, ejecución de las cinco capas y rendimiento técnico.
- Registrar procedencia, derechos, SHA-256 y resultados técnicos sin almacenar frases ni extractos.
- Usar el texto no anotado como entrada de runtime; no etiquetarlo automáticamente como gold ni como validación lingüística humana.

## Usos prohibidos

- No se permite entrenar, ajustar, evaluar o crear modelos, perfiles estadísticos, n-gramas o datasets derivados a partir de los textos autorizados.
- No se permite incorporar textos, frases, extractos, OCR, anotaciones o perfiles derivados a la biblioteca o al producto.
- Publicar, versionar, adjuntar a artefactos CI o conservar fuera del proceso temporal el contenido bruto.
- Usar una fuente que no esté incluida exactamente en la allowlist o inferir que otra obra tiene los mismos derechos por pertenecer al mismo repositorio.

Solo se admite CC0 1.0 o dominio público verificable por obra y jurisdicción. Se prohíbe CC BY, CC BY-SA, CC BY-NC, CC BY-ND, PROBLEM, unknown, unverified y cualquier licencia dudosa. Una nueva fuente requiere revisión de derechos y autorización específica antes de adquirirla. No copiar código de terceros.

## Privacidad y eliminación

Texto bruto en memoria; PDF/imágenes OCR solo en temporales privados con permisos restrictivos y borrado al finalizar cada fuente. No incluir corpus bruto, frases, OCR o extractos en Git, logs ni artefactos CI. Los informes técnicos pueden conservar únicamente hashes SHA-256, metadatos de procedencia, contadores de entrada/salida, estado del runtime y métricas técnicas necesarias. No se generan perfiles ni modelos.

## Fuentes bloqueadas

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y adaptadores históricos/genéricos permanecen bloqueados. La allowlist no habilita sus APIs, repositorios o colecciones.

## Diferencia entre prueba y aceptación

La ejecución sobre literatura real prueba ingestión y comportamiento del runtime; no prueba por sí sola comprensión correcta, anotación lingüística gold, adecuación idiomática ni competencia de hablantes. La aceptación por idioma exige casos gold, dos hablantes competentes independientes, especialización de variante, adjudicación separada y autenticación externa de sus credenciales. No certificar hablantes mediante referencias autodeclaradas.
