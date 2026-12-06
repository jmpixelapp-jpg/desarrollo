# Common Corpus — evaluación de fuente candidata para adquisición

> **CANDIDATO — NO ADMITIDO:** la autorización del propietario permite usar corpus externos en COMPRENSIÓN-30 para entrenamiento y evaluación, sujeto a derechos y términos por documento/release. Esta ficha no acredita licencia ni aprobación. Antes de adquirir o procesar, aplicar [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md).


**Fuente:** PleIAs Common Corpus  
**Referencia:** https://huggingface.co/datasets/PleIAs/common_corpus  
**Fecha de consulta:** 2026-11-30  
**Estado:** candidato para evaluación, no admitido ni descargado.

## Hallazgos de la ficha pública

La ficha describe un conjunto de 2,27 billones de tokens con documentos de libros, prensa, artículos científicos, gobierno/legal, patrimonio cultural y web. Declara metadatos por documento como identificador, colección, tipo abierto, licencia, fecha, título, creador, idioma, conteos y texto completo. Indica que los documentos son de dominio público o con licencias libres y que la licencia se registra a nivel de documento cuando está disponible. También declara que el campo de idioma es detectado automáticamente.

La ficha visible declara actualmente los códigos `en, fr, de, zh, it, es, ja, pl, la, nl, ru, ar, ko`. De ellos, **12 coinciden con nuestra lista objetivo de 30** (todos salvo latín, que no es objetivo). La ficha también afirma que hay 33 lenguas con más de mil millones de tokens, pero la lista YAML de idiomas visible en la versión consultada solo enumera 13 códigos. No extrapolar la afirmación agregada a una lista de 33 idiomas sin inventario por release.

## Adecuación y límites

**Candidato útil para:** distribución de texto por documento, ortografía/superficie, variedad de géneros, evaluación de lectura de documentos de texto y muestreo de documentos con metadatos de licencia.

**No suficiente por sí solo para:** gold de idioma/variante (el idioma está descrito como detectado automáticamente), calidad narrativa completa si el documento carece de estructura original, evaluación de formatos binarios originales o evidencia de fidelidad de OCR/decodificación.

La ficha describe que parte de la curación incluye corrección de texto digitalizado mediante modelos externos, filtrado de contenido y tratamiento de PII. Para nuestro flujo, esos textos procesados no sustituyen los originales: Área 2 gestiona la adquisición y Área 1 la lectura/extracción conforme a sus contratos; el corpus Common Corpus puede ser candidato a entrenamiento o evaluación de componentes propios solo si los derechos de los originales y las licencias por documento se pueden recuperar y auditar, y la finalidad prevista está permitida.

## Decisión de admisión

- **No descargado ni incorporado** en esta entrega.
- La ficha general no sustituye la licencia exacta de cada documento, la atribución ni la revisión de privacidad.
- No usar el idioma automático como etiqueta gold; requiere dos revisores y adjudicación.
- No asumir que el texto completo del dataset conserva layout, páginas, bloques o bytes del original.
- La compatibilidad comercial declarada por el agregador debe verificarse contra el registro de licencia del documento concreto y sus derechos subyacentes.
- No ejecutar ni integrar librerías, modelos, código o herramientas asociadas al dataset. Esta ficha se preparó inicialmente para evaluar su idoneidad; ello no impone una restricción general de uso «solo evaluación». Cualquier uso como dato de desarrollo, entrenamiento, calibración, regresión o evaluación debe aprobarse por documento/release y finalidad conforme a la política vigente.

## Relación con los 30 idiomas

Códigos objetivo que la ficha YAML visible enumera: `en, zh, es, fr, de, ru, ja, it, ar, ko, nl, pl`. Los otros 18 idiomas objetivo quedan sin evidencia en esa lista visible y requieren otras fuentes.

## Próximo paso

Solicitar inventario versionado por idioma y registros de documentos con licencia, creador, URL de origen y formato original. Elegir únicamente documentos cuyo original pueda recuperarse y cuya licencia concreta permita el uso de evaluación previsto. Pasarlos por Área 1 y completar el DTO definido en `PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`.
