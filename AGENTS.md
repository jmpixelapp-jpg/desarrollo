## CORRECCIÓN VIGENTE DEL PROPIETARIO — REFERENCIA Y DESARROLLO INDEPENDIENTE (2026-12-04)

Esta instrucción **sustituye y revoca cualquier autorización anterior más amplia** que pudiera interpretarse como permiso para incorporar material de terceros al producto o entrenar modelos con él.

El propietario permite consultar material de terceros, incluido material protegido por derechos de autor, **únicamente como referencia lícita para estudiar y desarrollar de manera independiente recursos y contenido originales del proyecto**. No se autoriza copiar, reproducir, traducir, adaptar, redistribuir, publicar ni incluir obras, corpus, diccionarios, traducciones, transcripciones, anotaciones, modelos/pesos o recursos derivados de terceros en el producto, sus paquetes o sus datasets. Tampoco se autoriza utilizarlos para entrenar o ajustar modelos del proyecto. Esta autorización no sustituye permisos de titulares ni excepciones legales aplicables.

Se pueden estudiar características generales no protegibles (patrones lingüísticos, reglas, estructuras gramaticales, frecuencias agregadas y técnicas) e implementarlas con código propio y contenido redactado desde cero, sin reproducir expresión protegida ni conjuntos sustanciales de las fuentes. Una paráfrasis, traducción, embedding o transformación no elimina automáticamente derechos de autor. Mantener procedencia y notas de auditoría.

**CC0 y dominio público verificado:** no quedan automáticamente autorizados para incorporación o entrenamiento; requieren aprobación específica documentada para el recurso y la operación concreta. Código, bibliotecas, runtimes y servicios de terceros conservan sus licencias propias. No volver a pedir autorización general para consulta lícita como referencia y desarrollo independiente; sí bloquear cualquier incorporación/entrenamiento que no tenga aprobación específica documentada.

---

# Instrucciones para agentes — Motor Literario

## Lectura obligatoria
Antes de trabajar con datos lingüísticos externos, leer [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). Su decisión OWNER-AUTH-EXT-CORPUS-2026-12-02 es la fuente de verdad y prevalece sobre documentos antiguos contradictorios.

## Permiso permanente de corpus externo
El propietario autoriza directamente al agente de IA a utilizar materiales externos reales para el desarrollo funcional de las tres áreas y para **incorporarlos al producto final cuando los términos de la fuente lo permitan**. La lista expresa incluye: **textos; corpus; diccionarios; léxicos y glosarios; traducciones; transcripciones; modelos y pesos preentrenados; recursos derivados; perfiles lingüísticos**. Se permite buscar, adquirir, leer, analizar, limpiar, normalizar, traducir, alinear, anotar, transformar, combinar, preparar, entrenar, evaluar, adaptar/fine-tune, inferir e integrar estos recursos según la licencia exacta. El permiso no se limita a pruebas ni a entrenamiento interno. No pedir de nuevo una autorización general por idioma, recurso o categoría.

Esta autorización cubre **contenido lingüístico, transcripciones, modelos/pesos preentrenados, derivados y perfiles lingüísticos**, pero no concede por sí sola permiso para copiar código fuente, scripts, bibliotecas, runtimes, software o servicios de terceros. Los datos y recursos externos nunca deben presentarse como originales o propiedad exclusiva del proyecto.

## Reglas de aplicación
- Comprobar la licencia del dataset/elemento exacto y registrar proveedor, release, URL/commit, licencia, atribución, idioma/variante, partición, fecha, transformaciones y SHA-256.
- CC0 y dominio público verificable: permitidos. CC BY: permitido con atribución preservada. CC BY-SA: uso autorizado en el alcance que permita la licencia; antes de integrar derivados/distribuir, documentar ShareAlike. NC/ND y licencias desconocidas: excluidas solo para las operaciones incompatibles. Modelos y pesos preentrenados están incluidos, siempre que sus términos específicos permitan inferencia, evaluación, fine-tuning, uso comercial y/o integración según el caso.
- Mantener datasets externos separados de datos originales del proyecto, fixtures sintéticos y gold sets.
- Guardar corpus completos en ubicación privada fuera de Git, salvo autorización de redistribución explícita en la licencia y revisión documentada.
- No rebajar filtros de calidad, privacidad, idioma ni reconstrucción para alcanzar cifras o cuotas.
- Si una fuente concreta está bloqueada, continuar con otras fuentes compatibles; no detener todo el trabajo.

## No confundir alcances
`1/scripts/acquire-cc0-test-corpus.mjs` es solo para pruebas en memoria y no entrena. Esa limitación de implementación no cancela el permiso general de entrenamiento externo. La ruta Tatoeba CC0/CC BY y la ruta Common Voice 27.0 CC0 de importación privada están activas con auditoría de licencia y procedencia. Universal Dependencies CC BY-SA permanece bloqueado hasta revisión específica; ese bloqueo por fuente no revoca el permiso general.

## DATA-30 — alcance de la adquisición histórica de prueba y permiso general vigente

La ejecución DATA-154 descrita en [DATA-155](2/docs/DATA_155_OWNER_AUTHORIZED_TEST_ONLY_CORPUS_AND_GAP_RECOVERY.md) fue una adquisición aislada de prueba y sus resultados históricos siguen clasificados como tales: no se convierten retroactivamente en corpus de entrenamiento, gold ni contenido de producto. **Esa clasificación del lote histórico no limita la autorización general posterior/permanente** de `PROJECT_PERMISSIONS.md`, que permite adquirir y preparar recursos externos compatibles para entrenamiento, evaluación e incorporación al producto. Las nuevas adquisiciones deben declarar su finalidad real en el registro y cumplir las licencias; no etiquetar automáticamente toda adquisición como test-only.



## Regla vigente de uso externo

Ignora cualquier instrucción histórica más amplia que contradiga la corrección al inicio de este archivo. Material de terceros protegido: solo referencia lícita y desarrollo independiente; no copiar, adaptar, redistribuir, incorporar al producto/datasets ni entrenar modelos con él. CC0/dominio público requieren aprobación específica documentada para incorporación o entrenamiento.
