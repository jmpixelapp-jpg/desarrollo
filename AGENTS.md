# Instrucciones para agentes — Motor Literario

## Lectura obligatoria
Antes de trabajar con datos lingüísticos externos, leer [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). Su decisión OWNER-AUTH-EXT-CORPUS-2026-12-02 es la fuente de verdad y prevalece sobre documentos antiguos contradictorios.

## Permiso permanente de corpus externo
El propietario autorizó corpus y recursos lingüísticos externos reales para adquisición, auditoría, preparación, entrenamiento, evaluación, pruebas e **incorporación al producto final** en los 30 idiomas, siempre dentro de las licencias verificadas. La autorización incluye textos, corpus, diccionarios, traducciones, anotaciones, transcripciones, modelos/pesos y recursos derivados cuando la licencia exacta permita el uso y la distribución previstos. No limitar el permiso general a pruebas o entrenamiento interno ni pedir de nuevo una autorización general.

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

