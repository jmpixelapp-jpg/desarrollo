# Instrucciones para agentes — Motor Literario

## AUTORIZACIÓN EXPLÍCITA PARA DESARROLLO LINGÜÍSTICO (vigente)

El propietario autoriza utilizar materiales lingüísticos externos reales para desarrollar nuestro propio Motor Literario en los 30 idiomas y 97 tags. El permiso incluye **textos y escritos, corpus, diccionarios, léxicos, glosarios, terminologías, gramáticas, traducciones humanas o automáticas, corpus paralelos, memorias de traducción, transcripciones, anotaciones, modelos y pesos preentrenados, recursos derivados y perfiles lingüísticos**.

**No limitar la autorización a pruebas. No volver a pedir al propietario un permiso general para usar estos materiales en el desarrollo.** Pueden apoyar investigación, adquisición, consulta, análisis, preparación, mejora de componentes, segmentación, extracción léxica, entrenamiento/ajuste, evaluación y pruebas dentro del alcance legal del recurso exacto.

### Distinción obligatoria de derechos y destino

- **Dominio público o licencia compatible:** utilizar de acuerdo con sus términos. La incorporación al producto final solo está permitida cuando la licencia/permiso cubra expresamente la modificación, uso, distribución o modalidad de servicio prevista.
- **Material protegido por derechos de autor o con términos restrictivos:** el permiso del propietario es únicamente para usarlo como **insumo confidencial de nuestro desarrollo interno propio e individual**, y solo cuando exista licencia, permiso del titular o excepción legal aplicable que cubra la actividad concreta. No asumir que “uso privado” o “interno” es por sí solo una excepción legal.
- **Material protegido:** no publicarlo, compartirlo, redistribuirlo, re-alojarlo ni incluirlo en paquetes, demos, APIs públicas o entregables externos. El mismo límite se aplica a transcripciones, traducciones, pesos, modelos ajustados, embeddings, índices, recursos derivados o perfiles lingüísticos que sigan sujetos a restricciones, permitan reconstruir el material o no tengan derechos de distribución claros.
- **Sin base legal verificable:** no descargar ni usar ese recurso; bloquear únicamente esa fuente/uso y continuar con alternativas compatibles. No eludir paywalls, DRM, controles de acceso, autenticación, cuotas ni términos del proveedor.

La autorización del propietario **no reemplaza los derechos de autores, editores, traductores, proveedores ni titulares de bases de datos**. Verificar por separado la obra, edición, traducción, transcripción, diccionario/corpus, modelo/pesos y derivados. Registrar procedencia, licencia, atribución, finalidad, transformaciones y SHA-256. Mantener todo material externo separado de escritos propios, fixtures sintéticos y gold; nunca presentarlo como autoría del proyecto.

Esta autorización cubre contenido y recursos lingüísticos, no copiar código fuente, scripts, bibliotecas, runtimes, software ni servicios de terceros sin licencia o permiso propio.

## Lectura obligatoria

Antes de trabajar con datos lingüísticos externos, leer [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md) y [DATA-159 — autorización y límites de materiales externos](2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md). PROJECT_PERMISSIONS.md es la política normativa; DATA-159 concreta el uso interno de material protegido y de modelos/derivados.

## Permiso permanente de corpus externo

El permiso alcanza el desarrollo real del programa, no solo pruebas o experimentos. Los agentes deben continuar con los materiales cuyo uso concreto sea legítimo, sin pedir otra autorización general. Los datos y recursos externos nunca deben presentarse como originales ni como propiedad exclusiva del proyecto.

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

