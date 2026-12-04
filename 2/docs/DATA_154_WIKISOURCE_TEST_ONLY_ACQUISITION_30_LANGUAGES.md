# DATA-154 — adquisición real de textos Wikisource para pruebas aisladas (30 idiomas)

**Fecha:** 4 de diciembre de 2026 (UTC)  
**Área:** 2 — adquisición, calidad y trazabilidad  
**Estado:** implementación en rama; adquisición real y CI pendientes de ejecución  
**Uso:** exclusivamente pruebas del extractor y del observador de Área 2. No es DATA-30, entrenamiento, corpus gold ni entrada del runtime.

## Por qué existe esta entrega

La descarga Wikisource DATA-148 ya tenía un importador estricto, pero esperaba un manifiesto con revisión humana de derechos por obra y, para variantes regionales, atestación lingüística nativa. La autorización del propietario para encontrar textos de dominio público destinados solo a pruebas permite avanzar con una vía separada: descargar candidatos reales en un workspace privado, ejecutar el código real de adquisición y observar el texto, sin convertir una inspección automatizada en aprobación legal o lingüística.

## Qué hace el código

- `scripts/prepare-wikisource-test-corpus.mjs` recorre el manifiesto de 30 idiomas base y consulta las ediciones exactas de Wikisource.
- Descarga primero los metadatos de la página y después el HTML de la revisión exacta indicada por `revisionId`; conserva `pageId`, `revisionId`, fecha de revisión y licencia de transcripción.
- Comprueba host HTTPS, ausencia de redirecciones externas, tipo de contenido, límites de tamaño, Unicode, extracción de texto, duplicación por hash y licencia de transcripción reconocida.
- Exige una fila por cada uno de los 30 tags base. No infiere ni fabrica ninguno de los 67 tags regionales.
- Ejecuta `observeNarrativeSourceSurface()` sobre cada texto adquirido. El informe registra estado y métricas agregadas; nunca incluye el texto fuente, IDs o hashes individuales.
- Guarda el JSONL completo solamente en `2/.private-training-corpus/wikisource-test-only/{version}/prepared-test-corpus.jsonl`. Ese directorio está excluido de Git.
- No sube textos al artefacto de Actions. El workflow publica únicamente `preparation-report.json`.

## Filtro de derechos — candidato, no certificación

El manifiesto contiene 23 obras candidatas iniciales y 7 idiomas explícitamente pendientes de mejor evidencia. Para intentar descargar una candidata, el pre-filtro exige:

1. Autor identificado y fallecido, como máximo, en 1955. Para una ejecución en 2026, esto coincide con el corte conservador de vida más 70 años de la regla general brasileña. La Ley 9.610/1998, art. 41, cuenta el plazo desde el 1 de enero del año siguiente a la muerte.
2. Primera publicación de la obra no posterior a 1930.
3. Edición fuente declarada no posterior a 1930, como filtro conservador para el entorno de pruebas de EE. UU.
4. Evidencia HTTPS para la obra y la fecha/autoría.
5. Licencia de la transcripción devuelta por la API MediaWiki reconocida como CC0, CC BY o CC BY-SA. Se preserva la atribución cuando la licencia lo exige.

Referencias legales/técnicas:
- Brasil, Ley 9.610/1998, arts. 41–45: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- Ministério da Cultura de Brasil, duración de derechos: https://www.gov.br/cultura/pt-br/assuntos/direitos-autorais/perguntas-frequentes/perguntas-frequentes
- U.S. Copyright Office, Circular 15A: https://www.copyright.gov/circs/circ15a.pdf
- MediaWiki REST API, metadatos de página y licencia: https://www.mediawiki.org/wiki/API:REST_API/Reference

**Límite crítico:** el filtro por fechas es una condición conservadora de entrada, no una determinación legal. No resuelve derechos restaurados, coautoría, traducciones, adaptaciones, ediciones críticas, notas, ilustraciones ni excepciones jurisdiccionales. La licencia de la página/transcripción es independiente de los derechos de la obra subyacente. Cada registro queda marcado `candidate-only-pending-independent-rights-review`; no se afirma que la totalidad de cada edición esté jurídicamente certificada. Las filas dudosas se mantienen `pending-source-verification` o se bloquean por fechas.

## Estado inicial del manifiesto

- 30 idiomas base y 30 tags base explícitos.
- 23 filas candidatas para adquisición automática.
- 7 filas pendientes de fuente/evidencia suficiente (`ru`, `hi`, `ur`, `tr`, `fa`, `id`, `th`).
- Algunas candidatas pueden resultar no disponibles en la API, tener HTML insuficiente o carecer de licencia de transcripción admisible. El informe las deja como no preparadas; nunca rellena el hueco con texto sintético.
- La cobertura final se mide con el resultado real de la ejecución, no con el número de filas del manifiesto.

## Ejecución

Desde la raíz del repositorio:

```bash
npm install --prefix 2 --no-package-lock --no-audit --no-fund
npm run build --prefix 2
npm run prepare:wikisource-test-corpus --prefix 2 -- --dataset-version 2026-12-04
node --test 2/tests/wikisource-test-corpus.test.mjs
```

El workflow `.github/workflows/area2-wikisource-test-acquisition.yml` realiza el mismo recorrido en GitHub Actions, ejecuta la suite de Área 2 y publica solo el informe agregado durante 30 días. El texto preparado permanece en el runner privado y no se incluye en el artefacto.

## DATA-154.2 — URL de licencia Creative Commons localizada

La ejecución real mostró que MediaWiki informa licencias con URLs de deed localizado (por ejemplo `https://creativecommons.org/licenses/by-sa/4.0/deed.en`, `deed.es` o `deed.zh`). La licencia era válida; el parser anterior solo reconocía la ruta base y la rechazaba por exceso de restricción.

Corrección aplicada:
- El normalizador elimina únicamente el sufijo terminal `/deed` o `/deed.<locale>` cuando el resto de la ruta coincide exactamente con una licencia CC0/CC BY/CC BY-SA admitida.
- El JSONL privado conserva ambos campos: `transcriptionLicenseUrl` (URL canónica) y `transcriptionLicenseDeclaredUrl` (URL exacta devuelta por MediaWiki). Se conserva también el título original.
- Se añadieron regresiones para `deed.en`, `deed.es`, `deed.zh` y `deed.pt-br`; las URL de otro dominio siguen rechazadas.
- No se admite una licencia desconocida ni se cambia la regla de derechos de la obra subyacente. La revisión independiente sigue pendiente.

El siguiente workflow debe verificar adquisición real y observador; los tests unitarios por sí solos no cuentan como páginas obtenidas.
## DATA-154.1 — diagnóstico MediaWiki y política de peticiones

La primera ejecución real de CI confirmó que el build y las pruebas pasaron, pero no admitió páginas: la validación agrupada no identificaba qué campo de los metadatos no coincidía y Wikimedia empezó a responder HTTP 429. Esta corrección añade:

- Errores de metadatos separados: objeto de página, ID, título, última revisión, timestamp y licencia de transcripción no permitida. Si falla la licencia, el diagnóstico muestra solo su URL/título (metadatos públicos), nunca el texto.
- `fetchWikisourceWithRetry()` aplica un mínimo global entre peticiones sucesivas, también entre la petición `/bare` y la descarga HTML de revisión; no solo entre páginas.
- Para HTTP 429 y 503 respeta `Retry-After` (segundos o fecha HTTP) y, cuando falta, usa backoff exponencial acotado. La política por defecto es 2.000 ms entre peticiones y hasta tres reintentos.
- La suite comprueba la normalización de licencias con barra final, el reintento ante 429 y el intervalo compartido entre endpoints.
- El workflow fija explícitamente `--request-delay-ms 2000 --max-retries 3`; una respuesta con licencia ausente/no reconocida sigue bloqueada. No se rebaja el filtro de licencias para aumentar artificialmente la cobertura.

**Interpretación de resultados:** HTTP 429 significa límite temporal del servicio, no falta de obra. Una licencia ausente o fuera de la lista significa `not-prepared` hasta que se compruebe por una vía oficial; nunca se considera dominio público por deducción.
## Criterios de aceptación DATA-154

1. Descarga real de al menos una página con pageId/revisionId y licencia de transcripción reconocida.
2. Cero redirecciones fuera del host de la edición y rechazo de HTML no válido.
3. Texto privado extraído y procesado por el observador real; offsets y métricas no sustituyen una revisión lingüística.
4. Cobertura informada por idioma base; los idiomas o páginas no resueltos aparecen como pendientes/fallidos.
5. Ningún texto, ID individual, hash individual o dato de autoría personal en el informe/artefacto público.
6. Build, tests DATA-154 y suite completa de Área 2 en verde.

## Separación obligatoria

| Destino | Efecto |
|---|---|
| Pruebas del extractor/observador | **Sí**, solo desde el workspace privado y temporal |
| DATA-30 / `original-written-*` | Ninguno |
| G-DATA-30 / G-EXTRACT-30 | Ninguno |
| Cobertura de corpus humano / 194 slots | Ninguno |
| Entrenamiento auxiliar / modelos | Ninguno |
| Runtime / producto / COMPRENSIÓN-30 | Ninguno |

La recepción de estos candidatos no completa los 194 espacios humanos, no certifica calidad nativa y no permite comenzar COMPRENSIÓN-30. La prioridad DATA-30 y el orden de fases permanecen inalterados.
