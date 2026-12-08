# DATA-148 — importación privada de escritos Wikisource con revisión por obra

> **ESTADO ACTUAL — habilitado con límites por fuente (5 de diciembre de 2026):** la política OWNER-LICENSED-EXTERNAL-DATA-2026-12-04 autoriza la adquisición/uso externo cuando la licencia cubre la operación exacta. El adaptador Wikisource está permitido solo porque el registro contiene una entrada específica `wikimedia-wikisource` aprobada con revisión por obra/jurisdicción. El importador mantiene archivos externos en staging privado y declara `data30InventoryEffect=none` y `productRuntimeIntake=false`. Cada página requiere su propio expediente de derechos. Cuando no hay revisores humanos disponibles, el asistente puede realizar una revisión por obra con evidencia y razonamiento explícitos, marcada como revisión asistida por IA y nunca como aprobación humana o dictamen jurídico. Los tags regionales requieren edición exacta y revisión de evidencia lingüística por IA o humano; no se infieren desde la base. Esta habilitación no permite usar el importador genérico sin control de licencia.


**Fecha:** 3 de diciembre de 2026 (America/Sao_Paulo)  
**Área:** 2 — DATA-30, adquisición externa auxiliar y trazabilidad  
**Estado del código:** adaptador específico habilitado mediante DATA-181; control de registro y revisión por obra añadido; ampliación DATA-151 conserva revisión separada  
**Naturaleza:** fuente externa para entrenamiento auxiliar; nunca corpus original propio

## Autorización específica y puerta de ejecución

El comando `npm --prefix 2 run prepare:wikisource-training-corpus` ejecuta `2/scripts/prepare-wikisource-training-corpus.mjs` directamente, pero no abre la vía por defecto: antes lee `2/data/external-training-sources/registry.json` y exige que `wikimedia-wikisource` figure como `approved-with-per-work-license-review`, con `rightsReviewPolicy=per-work-and-jurisdiction-not-site-wide`, licencias de obra `public-domain`/`cc0-1.0`, revisión HTTPS por obra, revisión de edición/tag y límites `data30InventoryEffect=none` / `productRuntimeIntake=false`. Si el registro retira la fuente, amplía indebidamente sus efectos o pierde esos requisitos, el adaptador se bloquea. Los importadores genéricos siguen sin habilitarse por este cambio.

La puerta de la fuente no sustituye el expediente de cada página. El asistente realiza la revisión de derechos por obra/jurisdicción cuando no hay revisor humano; el software exige evidencia HTTPS, razonamiento, fecha y confianza alta, pero no autentica una persona ni convierte el resultado en dictamen jurídico. Los casos ambiguos quedan en cuarentena.

## Qué incorpora

- `scripts/prepare-wikisource-training-corpus.mjs` consulta la API REST de cada edición Wikisource indicada en un manifiesto explícito: obtiene metadatos `/page/{title}/bare` y después descarga el HTML de la revisión exacta mediante `/revision/{revisionId}/html`. No usa la vista HTML de la página más reciente, evitando desajustes entre texto y `revisionId`.
- Conserva el identificador de página, revisión más reciente, timestamp, modelo de contenido y cualquier licencia técnica que exponga la API. El identificador de revisión permite reconstruir qué versión de la página se procesó.
- Extrae texto de HTML, elimina elementos de navegación/edición/scripts, conserva párrafos, decodifica entidades Unicode y calcula SHA-256 del texto resultante.
- Procesa páginas secuencialmente (1 segundo entre páginas por defecto), limita tamaños, tiempo de petición y páginas por manifiesto, no sigue redirecciones y exige `text/html`/XHTML desde el mismo host de la edición.
- Solo admite tags base exactos del catálogo. Una edición \`en\` no se registra como \`en-US\` y no se inventa cobertura regional.
- Rechaza una obra que no incluya licencia declarada, evidencia HTTPS específica de esa obra, revisión asistida por IA o humana, jurisdicción, fecha y referencia de evidencia.

## Licencias y revisión de derechos

El importador conserva **dos licencias separadas**. `workLicense` describe los derechos de la obra subyacente y solo admite `public-domain` o `cc0-1.0`, con evidencia y revisión por obra/jurisdicción asistida por IA o humana. La licencia de transcripción se deriva de `license.title`/`license.url` de la API MediaWiki; se admiten CC0 1.0, CC BY 3.0/4.0 y CC BY-SA 3.0/4.0 reconocibles por URL canónica. Si no se devuelve una licencia compatible, la importación se bloquea. CC BY/CC BY-SA requieren atribución completa; se preserva la atribución correspondiente.

No se deduce que una obra sea de dominio público por estar alojada en Wikisource ni por la licencia de contribuciones de la plataforma. La situación jurídica puede variar por país y por obra. El asistente contrasta autor, fechas, publicación, jurisdicción y evidencia específica. Solo marca confianza alta cuando la evidencia sostiene la conclusión; si no, mantiene la obra en cuarentena. El manifiesto identifica la revisión como assistant-ai-evidence-review, no como revisión humana ni certificación legal.

Referencias operativas que deben revisarse por edición y obra:

- Catálogo de ediciones: https://wikisource.org/wiki/Main_Page
- Política de derechos de autor: https://en.wikisource.org/wiki/Wikisource:Copyright_policy
- Política de reutilización: https://en.wikisource.org/wiki/Wikisource:Reusing_Wikisource_content
- API REST de metadatos de página y descarga HTML por ID de revisión: https://www.mediawiki.org/wiki/API:REST_API/Reference
- Documentación de acceso de Wikimedia: https://www.mediawiki.org/wiki/API:REST_API

La política global del sitio no reemplaza el examen de los derechos de la obra fuente ni las leyes locales. La ficha de la página, su historial y la evidencia específica de derechos deben archivarse junto con la revisión.

## Manifiesto requerido

Archivo local fuera del repositorio, por ejemplo \`wikisource-reviewed-pages.json\`:

\`\`\`json
{
  "schemaVersion": "1.0.0",
  "datasetId": "wikimedia-wikisource",
  "pages": [
    {
      "baseLanguage": "en",
      "languageTag": "en",
      "pageTitle": "Example_work",
      "title": "Example Work",
      "creator": "Author name",
      "workLicense": "public-domain",
      "workLicenseEvidenceUrl": "https://en.wikisource.org/wiki/Example_work",
      "expectedPageId": 12345,
      "expectedRevisionId": 67890,
      "expectedTranscriptionLicenseId": "cc-by-sa-4.0",
      "rightsReview": {
        "status": "approved",
        "jurisdiction": "United States",
        "reviewerReference": "internal-review-reference",
        "reviewedAt": "2026-12-03",
        "evidenceUrl": "https://en.wikisource.org/wiki/Example_work",
        "evidenceReference": "internal-rights-evidence-reference"
      }
    }
  ]
}
\`\`\`

Para revisión del asistente, usar reviewerReference=assistant-ai, reviewMethod=assistant-ai-evidence-review, reviewBasis con el razonamiento y confidence=high. No inventar fechas, URLs ni evidencia para satisfacer el esquema. El manifiesto también fija el `expectedPageId`, `expectedRevisionId` y `expectedTranscriptionLicenseId` comprobados durante esa revisión. El extractor compara los tres valores con los metadatos actuales de la API y se detiene antes de descargar HTML si alguno cambió. Para usar otra revisión o licencia, hay que actualizar el expediente y volver a revisar la fuente; no se adopta automáticamente la revisión más reciente.

## Ejecución

Desde la raíz del repositorio:

\`\`\`bash
npm --prefix 2 run prepare:wikisource-training-corpus -- \\
  --manifest ./wikisource-reviewed-pages.json \\
  --dataset-version 2026-12-03
npm --prefix 2 run audit:cross-source-owned-overlap
\`\`\`

El resultado queda en \`2/.private-training-corpus/wikimedia-wikisource/{datasetVersion}/prepared-training.jsonl\`, excluido de Git. El comando no sobrescribe una preparación existente. Requiere conexión HTTPS desde el equipo que lo ejecute. No publica el texto en informes.

## Contratos y límites de admisión

- `audit-cross-source-owned-overlap.mjs` admite esta fuente solo si el registro de fuentes la marca como aprobada con revisión por obra; valida licencia de transcripción, atribución, hash, tag exacto, IDs de página/revisión y revisión de derechos.
- \`cc-by-sa-4.0\` exige atribución en el registro. Common Voice y Tatoeba mantienen su restricción independiente a CC0.
- Una revisión registrada es una atestación del operador, no una verificación externa automática.
- Los textos obtenidos son obras externas; nunca se reetiquetan como originales del proyecto, humanos internos ni gold.
- No se incorporan al inventario \`original-written-*\`, no elevan G-DATA-30/G-EXTRACT-30, no sustituyen los 194 espacios de intake de autores internos y no habilitan COMPRENSIÓN-30.
- La cobertura regional solo se cuenta cuando cada registro preparado conserva `variantReview` y la auditoría privada valida página/revisión, licencia, SHA-256 y coincidencia de tag. El auditor DATA-152 agrega documentos exactos por 30 idiomas y 97 tags sin exponer texto, IDs ni hashes individuales.
- La descarga real queda pendiente hasta que exista un manifiesto válido con obras revisadas y se ejecute el comando en un entorno con red. La implementación y sus fixtures no demuestran que ya se haya importado ninguna obra.

## Validación CI e integración

- PR #308 integrada en `main` mediante commit `1e3bfa3faef39fb6851ae06e2444781292142479`.
- Área 2→3: [workflow 47250769443](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47250769443) — `success`.
- Integración transversal: [workflow 47250769454](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47250769454) — `success`.
- Extractor 0.3.0 (DATA-182): exige pin exacto de `pageId`, `revisionId` y licencia de transcripción; no descarga HTML si los metadatos observados difieren del expediente aprobado.
- `tests/wikisource-training-corpus.test.mjs` cubre extracción HTML, entidades Unicode, revisión obligatoria, tags regionales, redirecciones, deduplicación, revisión, licencia de transcripción, pin de revisión y hash.
- `tests/wikisource-training-corpus.test.mjs` forma parte de la suite estándar tras DATA-182 y cubre el importador autorizado por fuente. `tests/audit-wikisource-records.test.mjs` conserva casos del auditor de solapamiento, pero permanece fuera de la suite estándar mientras el auditor genérico conserve el hard-stop heredado de Área 1; no declarar esa auditoría como validada.

**Límite operativo al 5 de diciembre de 2026:** el adaptador y sus pruebas ya pueden ejecutar el flujo con un manifiesto; en este corte todavía no se ha descargado ninguna obra Wikisource real. El registro de fuente solo habilita el tipo de pipeline. Para preparar una página real hacen falta un manifiesto con edición/título exactos y revisiones de derechos reales por obra/jurisdicción; los tags regionales exigen revisión asistida por IA exacta para el tag y evidencia de edición; no se declara certificación de hablante nativo. No se inventarán revisores ni atestaciones para superar el esquema.


## Revisión realizada por el asistente

No se requiere disponibilidad de revisores humanos. El asistente realiza la revisión por obra y registra método, jurisdicción, evidencia, razonamiento y confianza. El resultado se marca `assistant-ai-reviewed-not-human-or-legal-certification`. La revisión se limita a los datos verificables; dudas sobre autoría, cronología, país, licencia o edición implican cuarentena. No se afirma que una revisión asistida por IA sea equivalente a una revisión humana independiente o asesoría jurídica.


## Ejecución pública inicial y corrección de CI — 2026-12-08

Se preparó un manifiesto de revisión asistida por IA para una edición española concreta de *El ingenioso hidalgo Don Quijote de la Mancha*, tomo I, impresa en 1842. El manifiesto identifica autor, edición, jurisdicción, razonamiento, confianza, URL de evidencia y los IDs exactos de página/revisión de MediaWiki. La transcripción se mantiene bajo su licencia CC BY-SA 4.0 separada de la revisión de dominio público de la obra; se conserva la atribución. La conclusión de dominio público se limita a la jurisdicción declarada y no es certificación legal.

Se añadió a `main` el workflow público `.github/workflows/area2-wikisource-public-seed.yml` y el manifiesto `data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`. El workflow no necesita API keys ni secretos; verifica la revisión exacta y licencia mediante MediaWiki, ejecuta el preparador directamente con Node y publica solo el informe agregado. El texto preparado permanece en staging privado efímero y no se sube como artefacto.

La automatización anterior en una rama separada falló por dos defectos operativos: una expresión regular mal formada en una revisión intermedia del preparador y captura de la salida informativa de npm junto al JSON. La versión actual de `main` usa la normalización de URL corregida y la nueva automatización invoca directamente el script para que el JSON sea parseable. No se modificó ni sobrescribió la rama de trabajo separada.

**Nueva ejecución en main:** [#47992578516](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992578516). En el momento de esta actualización está en curso; no se declara adquisición exitosa hasta comprobar su resultado final.

Cobertura inicial prevista por esta obra: un documento español base. No demuestra suficiencia del español, cobertura de otras lenguas ni cobertura regional. El siguiente paso es ampliar a obras verificadas en los idiomas ausentes o con menor cobertura y mantener un registro por obra.


### Resultado de adquisición verificado en main

**Run:** [47992901091](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992901091) — **SUCCESS**.  
**Artefacto agregado:** [data148-wikisource-es-cervantes-1842-aggregate](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992901091/artifacts/16137492531).

- Una página/revisión exacta adquirida y preparada para español base (`es`).
- Página MediaWiki: `130629`; revisión fijada: `1264639`; timestamp: `2022-11-06T00:48:43Z`.
- Licencia de transcripción reportada por la API: CC BY-SA 4.0; atribución preservada.
- Texto privado preparado: **46.973 bytes**. No se subió el texto, solo el informe agregado de **1.517 bytes**.
- El informe no incluye texto fuente, IDs individuales ni hashes individuales. El workspace temporal se destruye al terminar el runner.
- La cobertura añadida es una obra española base. No aumenta la cobertura regional ni demuestra suficiencia del español.

**Correcciones realizadas durante la ejecución:**
1. La descarga Node `fetch` fallaba en el runner aunque el endpoint respondía por `curl`; el workflow ahora obtiene la revisión con `curl`, verifica el pin y pasa los bytes locales al importador mediante un `fetchImpl` controlado.
2. La API devuelve la licencia con sufijo localizado `/deed.es`; el normalizador ahora elimina ese sufijo antes de comparar el identificador de licencia.
3. Se añadió regresión para URLs localizadas de Creative Commons.
4. Se mantiene la salida privada y la publicación agregada únicamente.

**Siguiente paso:** ampliar el manifiesto con otras obras de los idiomas de menor cobertura, cada una con evidencia de derechos, edición, idioma, licencia y revisión exacta; no inferir tags regionales.


## Corrección de integración de revisión IA — 2026-12-08

Se detectó una incompatibilidad entre DATA-148 y el adaptador de entrenamiento de COMPRENSIÓN-30: el manifiesto y el importador de Área 2 admitían revisión asistida por IA, pero el adaptador de Área 3 todavía exigía una revisión humana para derechos y privacidad, y además etiquetaba la revisión resultante como humana. Esto impedía alimentar el motor con las revisiones que el propietario autorizó que realizara el asistente.

El PR #544 se fusionó en main (commit 204ec9268061f7a930fd4ac0f501ccdf6c438c5d) y corrigió el contrato sin rebajar las comprobaciones:

- Derechos por obra: assistant-ai-evidence-review, revisor assistant-ai, evidencia HTTPS, jurisdicción, razonamiento extenso, confianza high y assurance explícita assistant-ai-reviewed-not-human-or-legal-certification.
- Privacidad por obra: revisión IA independiente y explícita con evidencia, razonamiento y confianza alta; se conserva además el filtro automático de correo/teléfono.
- Tags regionales: solo se admiten con assistant-ai-locale-evidence-review exacta para el tag solicitado, evidencia de edición y assurance assistant-ai-locale-reviewed-not-human-native-speaker-certification; nunca se declara certificación de hablante nativo.
- Los paquetes generados identifican correctamente la revisión como asistida por IA y no como humana.

La revisión de la edición de Cervantes se fundamenta ahora para Brasil: el Portal de Archivos Españoles del Ministerio de Cultura identifica a Miguel de Cervantes (1547–1616) y su autoría de Don Quijote; el artículo 41 de la Ley brasileña 9.610/1998 fija el plazo patrimonial en 70 años contados desde el 1 de enero siguiente al fallecimiento. La obra subyacente queda marcada como dominio público en Brasil. La transcripción concreta de Wikisource continúa separada bajo CC BY-SA 4.0, con atribución y condiciones preservadas. La revisión asistida por IA no es una certificación jurídica.

**Validación:** PR #544 superó las pruebas de Área 3 (2.998/2.998), la integración Área 2–3 (1.333/1.333 y 19/19) y la integración global entre áreas. La ejecución de entrenamiento narrativo sigue pendiente de suficientes obras y capítulos distintos para mantener particiones por obra sin fuga; no se usará un solo texto como sustituto de diversidad narrativa.

Fuentes de derechos: Ley 9.610/1998, art. 41, https://www.planalto.gov.br/ccivil_03/leis/l9610.htm; Portal de Archivos Españoles, ficha de Cervantes, https://pares.cultura.gob.es/ParesBusquedas20/catalogo/autoridad/117180.


## Segunda ejecución de adquisición real en main — 2026-12-08

- Run [47994192835](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47994192835): SUCCESS con el manifiesto de derechos actualizado para Brasil.
- Página/revisión española exacta preparada; texto en staging privado: 47.031 bytes.
- Artefacto agregado: 1.517 bytes. No incluye texto fuente ni IDs individuales; el texto permanece en staging efímero.
- La ejecución demuestra que la revisión IA de derechos y el importador funcionan juntos. Sigue siendo una sola obra en español; no prueba cobertura suficiente ni entrenamiento narrativo multilingüe.
- PR #544 corrigió el adaptador de Área 3 para aceptar revisión IA explícita de derechos, privacidad y tags regionales, sin etiquetarla como humana. La revisión de privacidad sigue siendo obligatoria para alimentar el paquete neuronal.


## Ampliación multiidioma y runner de cinco páginas — 2026-12-08

El descubrimiento metadata-only [47996038714](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47996038714) obtuvo cuatro páginas adicionales, dos en checo y dos en ucraniano. Los cuatro pins exactos reportaron CC BY-SA 4.0 y cero discrepancias de licencia. El manifiesto queda versionado como 2026-12-08-es-cs-uk-wikisource-5-pages y contiene cinco páginas en tres idiomas base: es=1, cs=2, uk=2.

Se incorpora scripts/run-wikisource-pinned-public-seed.mjs y se generaliza el workflow area2-wikisource-public-seed.yml. El runner:
- valida la revisión IA de derechos por obra, jurisdicción Brasil y evidencia;
- descarga primero /bare y comprueba título, pageId, revisionId, modelo wikitext y licencia exacta;
- solo entonces descarga el HTML de la revisión fijada;
- entrega al preparador únicamente snapshots privados en memoria y no permite URLs fuera de ese conjunto;
- prepara las cinco páginas en staging efímero y publica solo un informe agregado;
- comprueba conteos exactos por idioma y los límites de privacidad.

**Estado:** PR #547 fusionado en main. El runner multi-página terminó SUCCESS en [47997278765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47997278765): cinco páginas preparadas en tres idiomas base (es=1, cs=2, uk=2), 264.498 bytes de texto en staging privado y un informe agregado de 1.519 bytes. Las cinco transcripciones se validaron como CC BY-SA 4.0. El informe no contiene texto fuente ni IDs/hash por documento. Esto completa adquisición y preparación de estas cinco páginas, no entrenamiento narrativo. Para alimentar las ocho tareas todavía se requiere revisión de privacidad por obra y suficientes obras independientes para train/validation/test sin fuga.
