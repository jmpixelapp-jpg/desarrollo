# Instrucciones para agentes — Motor Literario

## AUTORIZACIÓN EXPLÍCITA PARA DESARROLLO LINGÜÍSTICO (vigente)

El propietario autoriza expresamente que el desarrollo del Motor Literario utilice **material lingüístico real externo** en los 30 idiomas y 97 tags. Está permitido buscar, consultar, adquirir, descargar, preparar, transformar y usar para el desarrollo del programa: **textos y escritos completos, corpus, diccionarios, léxicos, glosarios, terminologías, gramáticas, traducciones humanas o automáticas, corpus paralelos, memorias de traducción, transcripciones, anotaciones y otros recursos lingüísticos**. Su uso puede abarcar investigación, construcción y mejora de componentes, extracción léxica, segmentación, normalización, entrenamiento/ajuste cuando proceda, pruebas, evaluación, validación e incorporación al producto, siempre conforme a los derechos y licencia/condiciones exactas de cada recurso.

**No limitar este permiso a pruebas o experimentos. No volver a pedir al propietario una autorización general para utilizar estos tipos de materiales en el desarrollo.** Verificar la fuente y su licencia concreta; cuando una fuente particular no permita un uso previsto, bloquear solo ese uso/recurso y continuar buscando alternativas compatibles.

Este permiso comprende datos y recursos lingüísticos, no copiar código fuente, software, scripts, bibliotecas, runtimes ni servicios de terceros sin licencia o autorización propia. Una autorización del propietario del proyecto no sustituye los derechos de terceros sobre una obra, traducción, transcripción, edición, diccionario o base de datos. Mantener procedencia, atribución, condiciones, privacidad y separación entre material externo, escritos propios, fixtures sintéticos y gold.

## Lectura obligatoria
Antes de trabajar con datos lingüísticos externos, leer [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). Su decisión OWNER-AUTH-EXT-CORPUS-2026-12-02 es la fuente de verdad y prevalece sobre documentos antiguos contradictorios.

## Permiso permanente de corpus externo
El propietario autorizó corpus y recursos lingüísticos externos reales —incluidos textos, escritos, corpus, diccionarios, léxicos, traducciones, corpus paralelos, memorias de traducción, transcripciones y anotaciones— para el desarrollo integral del programa: adquisición, auditoría, preparación, mejora de componentes, entrenamiento cuando proceda, evaluación, pruebas e **incorporación al producto final** en los 30 idiomas, siempre dentro de las licencias y condiciones verificadas. La autorización incluye textos, corpus, diccionarios, traducciones, anotaciones, transcripciones, modelos/pesos y recursos derivados cuando la licencia exacta permita el uso y la distribución previstos. No limitar el permiso general a pruebas o entrenamiento interno ni pedir de nuevo una autorización general.

Esta autorización cubre **contenido y recursos lingüísticos/modelos**, no concede por sí sola permiso para copiar código fuente, scripts, bibliotecas, runtimes, software o servicios de terceros. Los datos y recursos externos nunca deben presentarse como originales o propiedad exclusiva del proyecto.

## Reglas de aplicación
- Comprobar la licencia del dataset/elemento exacto y registrar proveedor, release, URL/commit, licencia, atribución, idioma/variante, partición, fecha, transformaciones y SHA-256.
- CC0 y dominio público verificable: permitidos. CC BY: permitido con atribución preservada. CC BY-SA: incorporación bloqueada hasta revisión documentada de ShareAlike. NC/ND, modelos con restricciones incompatibles y licencias desconocidas: excluidos por defecto para usos que no permitan.
- Mantener datasets externos separados de datos originales del proyecto, fixtures sintéticos y gold sets.
- Guardar corpus completos en ubicación privada fuera de Git, salvo autorización de redistribución explícita en la licencia y revisión documentada.
- No rebajar filtros de calidad, privacidad, idioma ni reconstrucción para alcanzar cifras o cuotas.
- Si una fuente concreta está bloqueada, continuar con otras fuentes compatibles; no detener todo el trabajo.

## No confundir alcances
`1/scripts/acquire-cc0-test-corpus.mjs` es solo para pruebas en memoria y no entrena. Esa limitación de implementación no cancela el permiso general de entrenamiento externo. La ruta Tatoeba CC0/CC BY y la ruta Common Voice 27.0 CC0 de importación privada están activas con auditoría de licencia y procedencia. Universal Dependencies CC BY-SA permanece bloqueado hasta revisión específica; ese bloqueo por fuente no revoca el permiso general.

## DATA-30 — alcance de la adquisición histórica de prueba y permiso general vigente

La ejecución DATA-154 descrita en [DATA-155](2/docs/DATA_155_OWNER_AUTHORIZED_TEST_ONLY_CORPUS_AND_GAP_RECOVERY.md) fue una adquisición aislada de prueba y sus resultados históricos siguen clasificados como tales: no se convierten retroactivamente en corpus de entrenamiento, gold ni contenido de producto. **Esa clasificación del lote histórico no limita la autorización general posterior/permanente** de `PROJECT_PERMISSIONS.md`, que permite adquirir y preparar recursos externos compatibles para entrenamiento, evaluación e incorporación al producto. Las nuevas adquisiciones deben declarar su finalidad real en el registro y cumplir las licencias; no etiquetar automáticamente toda adquisición como test-only.

