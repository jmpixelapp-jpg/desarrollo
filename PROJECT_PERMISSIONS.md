# Permiso del propietario — corpus lingüístico externo RUNTIME-30 y DATA-30

**Política base RUNTIME-30:** OWNER-CC0-PD-TRAINING-2026-12-05  
**Extensión expresa DATA-30:** OWNER-DATA30-CC0-PD-AUXILIARY-TRAINING-2026-12-05  
**Fecha de la extensión:** 5 de diciembre de 2026.

**Ámbito de la política base:** exclusivamente RUNTIME-30 (`1/`). La extensión DATA-30 que sigue es una autorización independiente, limitada a las 30 fuentes exactas y solo para adquisición/preparación y entrenamiento auxiliar de DATA-30 (`2/`); no autoriza corpus externos para COMPRENSIÓN-30 (`3/`).

## 1. Lista cerrada de fuentes

El propietario autoriza utilizar textos auténticos únicamente desde esta lista canónica:

1/data/external-corpus/authorized-literature-sources-v1.json

Contiene exactamente 30 fuentes/idiomas: 27 obras del repositorio tideswellgroup/multilingual-classics-markdown fijado a un commit, con contenido CC0 1.0 y verificación individual de dominio público; dos obras de Project Gutenberg declaradas de dominio público en EE. UU.; y un escaneo indonesio de 1918 con evidencia de dominio público en Indonesia.

La extensión a DATA-30 concede uso de esas mismas 30 fuentes para desarrollo y entrenamiento auxiliar de adquisición, preparación Unicode, estructura de fuente y perfiles estadísticos de carácter. No añade fuentes ni amplía la lista. La autorización actual del propietario prevalece sobre la restricción histórica de referencia únicamente para este alcance exacto.

## 2. Ámbitos y usos permitidos

### RUNTIME-30 (1/)

- Adquirir los 30 textos exactos y utilizarlos para extracción de señales lingüísticas y entrenamiento estadístico de RUNTIME-30.
- Crear perfiles privados derivados de hashes/frecuencias de n-gramas Unicode y probarlos como evidencia candidata del runtime.
- Ejecutar validación funcional del runtime con esas obras.

### DATA-30 (2/)

- Adquirir y preparar los 30 textos exactos mediante el adaptador específico DATA-185.
- Ejecutar sobre las muestras transitorias los observadores propios de superficie Unicode, escritura/dirección, grafemas, párrafos, segmentos candidatos, citas, números y puntuación.
- Entrenar un perfil estadístico auxiliar de n-gramas Unicode por idioma base, usando particiones internas train/holdout de cada obra.
- Producir informes privados de integridad, calidad mecánica, duplicados, hashes, licencia, procedencia, versión y métricas agregadas.
- Mantener todos los resultados clasificados como material externo auxiliar: no se incorporan a original-written-*, al intake humano propio, a QA sintético, a gold ni a la cobertura de los 97 tags. El efecto sobre el inventario/gates DATA-30 propios es none.

## 3. Condiciones de derechos y procedencia

Toda fuente vuelve a comprobar título, autor, idioma, locale declarado, edición, URL, licencia, jurisdicción, evidencia, SHA-256 y, cuando corresponda, calidad/OCR. Solo se admiten CC0 1.0 o dominio público verificable por obra y jurisdicción. No se admiten CC BY, CC BY-SA, CC BY-NC, CC BY-ND, PROBLEM, unknown, unverified ni derechos dudosos. No copiar código de terceros.

La etiqueta regional solo se registra cuando la fuente la declara explícitamente. Una obra etiquetada con el idioma base no demuestra cobertura de una variante regional. Las 30 obras no acreditan diversidad suficiente de género, dialecto, época o registro para declarar capacidad general.

## 4. Privacidad, almacenamiento y artefactos

- Texto bruto solo en memoria. PDF/imágenes OCR solo en temporales privados con permisos restrictivos, eliminados al terminar.
- No versionar, imprimir, subir ni publicar corpus bruto, frases, extractos, páginas OCR o anotaciones derivadas.
- Los únicos derivados conservables son perfiles privados de n-gramas hasheados/frecuencias, hashes SHA-256, metadatos de procedencia/licencia y métricas agregadas; nunca contienen texto ni n-gramas literales.
- Los outputs DATA-185 permanecen en 2/.private-training-corpus/data30-approved-literature/, ignorado por Git. Un artefacto CI, si se habilita, puede contener solo esos derivados y el informe de procedencia, con retención limitada.
- No incorporar perfiles al producto ni tratarlos como modelo neuronal, semántico, gold o prueba de comprensión.

## 5. Fuentes y usos que siguen bloqueados

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, Common Corpus/PleIAs, Wikisource y cualquier recurso no incluido exactamente en la lista cerrada permanecen bloqueados para adquisición/entrenamiento DATA-30 bajo esta extensión. Los registros o autorizaciones históricos de esos recursos no habilitan su uso actual. Una fuente nueva requiere revisión de derechos y autorización específica.

Tampoco se permite activar adaptadores genéricos heredados, inferir permisos por similitud de licencia, eludir autenticación, cuotas, paywalls, límites API, condiciones del proveedor o medidas de privacidad.

## 6. Diferencia entre entrenamiento y aceptación

El perfil estadístico no es un modelo neuronal y no aprende por sí solo morfología, sintaxis, semántica, traducción, pragmática o competencia cultural. El holdout de una misma obra no constituye gold ni validación independiente. El entrenamiento no convierte estos textos en corpus anotado, escritos humanos propios ni validación humana. La aceptación por idioma/variante exige casos gold, dos revisores independientes competentes, adjudicación por una tercera persona y autenticación externa definida por los gates correspondientes.
