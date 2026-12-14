# DATA-30 — adquisición Wikipedia CC BY-SA y consumo neuronal real

**Ámbito:** exclusivamente Carpeta 2 — DATA-30.  
**Estado:** implementación, pruebas y build validados en CI; pendiente el primer recibo de adquisición Wikipedia real y consumo efectivo por los tres optimizadores con el endpoint corregido.  
**Uso:** corpus externo auxiliar, privado y `train-only`; no es corpus original del proyecto.

## Qué se incorpora

Se añadió una vía adicional de adquisición sin credenciales: la API pública de MediaWiki de las 30 Wikipedias correspondientes a los idiomas base de DATA-30. El objetivo predeterminado es de **30 extractos por idioma** (hasta 900 en total), consultados en tres lotes secuenciales de un máximo de 10 páginas por petición para respetar el límite anónimo. El importador solicita introducciones de artículos de texto, no archivos multimedia, y conserva únicamente páginas de namespace principal cuyo idioma declarado coincide exactamente con la wiki consultada.

La mayoría de las wikis debe coincidir con el código base esperado. Se conserva una única excepción de código de contenido documentada: `no.wikipedia.org` puede devolver `pagelanguage=nb`; se registra `sourceWikiLanguageCode=nb` y `sourceLanguageMapping=no-base-to-nb-wikipedia-content-language`, pero el paquete se mantiene en el idioma base `no`. No se acepta `nn` ni se afirma que `nb` sea un tag regional DATA-30. Referencias técnicas: [MediaWiki API:Info](https://www.mediawiki.org/wiki/API:Info), [API:Siteinfo](https://www.mediawiki.org/wiki/API:Siteinfo) y [Wikimedia language-code tracking](https://phabricator.wikimedia.org/T145535).

Cada documento incluye `sampleLimit=8`; el modelo autoregresivo de caracteres y los dos entrenadores BPE respetan ese tope por documento. El caché BPE valida además que el límite no cambie entre las arquitecturas emparejadas.

Cada registro privado conserva:

- código de idioma base, título y URL exacta del artículo;
- `pageId`, `revisionId`, timestamp y SHA-1 de la revisión devuelta por MediaWiki;
- licencia declarada por `siteinfo.rightsinfo`, URL de licencia y texto de la declaración del sitio;
- URL estable de revisión (`oldid`) y URL del historial de la página para atribución;
- SHA-256 del texto extraído, ID derivado del registro y partición `train`.

Solo se admiten declaraciones de sitio CC BY-SA 3.0 o 4.0. Los textos conservan atribución y enlace al historial. La licencia declarada por el sitio es una compuerta técnica de adquisición, no una certificación jurídica independiente de cada pasaje o de cualquier material de terceros que pudiera aparecer en una página. No se importan imágenes, audio, nombres de usuario ni metadatos demográficos.

## Ejecución sin claves

Tras preparar las dependencias compiladas del paquete integrado (el entrenador existente importa `3/dist`), se puede ejecutar el ciclo completo:

```bash
npm --prefix 2 run train:wikipedia-neural
```

El comando adquiere el corpus privado, valida el recibo y las filas en la frontera de entrenamiento, entrena el modelo autoregresivo de caracteres, el tokenizador BPE, BPE-MLP y BPE-Transformer, y exige evidencia de consumo real de Wikipedia por los tres modelos neuronales en los 30 idiomas base.

No requiere `MDC_API_KEY`, tokens privados ni secretos. La API pública puede aplicar límites de tráfico; el cliente respeta `Retry-After`, reintenta respuestas 429/5xx, `maxlag` y fallos temporales de red, con timeout por solicitud y presupuesto de reintentos acotado.

En GitHub Actions, el entrenador autoregresivo intenta automáticamente adquirir hasta **30 extractos por idioma base** cuando no recibe rutas de corpus preparadas (objetivo máximo 900 documentos antes de filtros, duplicados y exclusiones). Cada petición de páginas sigue limitada a **10 páginas**, por lo que el cliente realiza lotes anónimos secuenciales y pausa entre solicitudes. Se puede desactivar con `DATA30_WIKIPEDIA_AUTO_ACQUIRE=false`; ajustar el objetivo por idioma (entre 1 y 30) con `DATA30_WIKIPEDIA_AUTO_MAX_DOCUMENTS_PER_LANGUAGE` y la pausa con `DATA30_WIKIPEDIA_AUTO_DELAY_MS`. El recibo del modelo distingue `acquired-private-train-only-text` de `unavailable-not-ingested`; en el segundo caso el entrenamiento continúa con las fuentes que sí fueron admitidas y no se contabilizan documentos Wikipedia.

Parámetros opcionales:

- `DATA30_WIKIPEDIA_MAX_DOCUMENTS_PER_LANGUAGE`: entre 1 y 30, por defecto 30. Cada petición individual continúa limitada a 10 páginas.
- `DATA30_WIKIPEDIA_DELAY_MS`: pausa entre wikis, por defecto 2500 ms.
- `COMPRENSION30_PRIVATE_ARTIFACT_DIR`: directorio privado para checkpoints e informes agregados. Si se omite, se crea un directorio privado temporal de resultados.

Ejemplo de captura más pequeña para probar la conectividad, sin cambiar el límite máximo permitido:

```bash
DATA30_WIKIPEDIA_MAX_DOCUMENTS_PER_LANGUAGE=1 \
DATA30_WIKIPEDIA_DELAY_MS=2500 \
npm --prefix 2 run train:wikipedia-neural
```

El ciclo elimina el staging privado con los textos fuente al finalizar, incluso cuando el entrenamiento falla. Los checkpoints y recibos agregados permanecen en el directorio privado de artefactos, no en Git.

## Fronteras de datos y validación

- La fuente se registra como `wikimedia-wikipedia` en `data/external-training-sources/registry.json`.
- La política `external-training-source-policy.mjs` vuelve a comprobar la declaración CC BY-SA, idioma base exacto, release/fecha, revisión, URLs de atribución, integridad, privacidad y `train-only`.
- Se deduplican los textos entre sí y contra los conjuntos de entrenamiento, calibración y test propios. Cualquier coincidencia con validation/test se excluye.
- Cada idioma base debe conservar al menos un documento único después de deduplicar; si un idioma queda vacío, el ciclo falla y no declara cobertura 30/30.
- La suite comprueba que el modelo de caracteres, BPE-MLP y BPE-Transformer consuman realmente muestras Wikipedia de cada uno de los 30 idiomas.
- El recibo distingue documentos preparados, documentos admitidos y muestras efectivamente consumidas. No se usa el catálogo de wikis como prueba de entrenamiento.
- Los registros se etiquetan únicamente con su idioma base (`languageTag` igual al código base). No se infiere ninguna de las 67 variantes regionales: esta fuente no aporta evidencia 97/97.
- Los textos Wikipedia no incrementan los 194 slots originales, el corpus DATA-30 propio, los datos humanos, los ejemplos gold ni el corpus de producto. No se utilizan para calibración ni test.

## Comandos de verificación

```bash
node --test 2/tests/wikipedia-training-corpus.test.mjs
npm --prefix 2 test
```

La suite de Folder 2 valida con respuestas MediaWiki simuladas la separación de `siteinfo.rightsinfo` y consulta de páginas, licencia, metadatos/revisión, atribución, hash, privacidad, cobertura 30/30 y reintentos HTTP 429. La integración CI del 14-12-2026 pasó 1.530 pruebas de Folder 2, 3.066 de Folder 3 y 19 pruebas Folder 2→3. Estas pruebas no reemplazan una adquisición real. El primer smoke anterior a la separación de consultas registró `invalidparammix` y cero muestras Wikipedia; por eso no se contabiliza como consumo. La evidencia de entrenamiento real solo se emitirá después de ejecutar esta versión corregida y comprobar documentos admitidos en 30 idiomas más muestras `wikimedia-wikipedia` mayores que cero en el LM de caracteres, BPE-MLP y BPE-Transformer.

## Límites

Esta vía amplía datos externos reales y crea un camino ejecutable sin claves. No demuestra por sí sola una mejora de pérdida o calidad lingüística, comprensión semántica, naturalidad, traducción o razonamiento. Para afirmar una mejora causal se debe comparar el nuevo checkpoint con el baseline sobre los mismos documentos de calibración y test independientes, con igual semilla/protocolo y desglose por idioma/variante. El estado de producción permanece sin cambios.
