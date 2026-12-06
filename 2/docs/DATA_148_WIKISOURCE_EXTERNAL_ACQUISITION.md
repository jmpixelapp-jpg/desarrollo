> **ADENDA VIGENTE — 2026-12-06:** la adquisición externa en DATA-30 se rige por DATA-159 y PROJECT_PERMISSIONS.md; no por una allowlist global cerrada. La evaluación lingüística de cada tag la realiza el asistente de IA según DATA-189. La antigua exigencia de human-native-language-review para tags regionales queda sustituida como requisito lingüístico. La revisión de derechos por obra/jurisdicción y la comprobación de licencia de transcripción siguen siendo obligatorias. **El importador documentado en esta ficha todavía exige campos/atestaciones humanas de variante; por tanto, no debe declararse compatible con la nueva política hasta adaptar y probar ese contrato.** No falsear una revisión humana ni eludir el guard existente.

# DATA-148 — importación privada de escritos Wikisource con revisión por obra

 > **ESTADO HISTÓRICO — 2026-12-05, sustituido por DATA-189 (2026-12-06):** la política OWNER-LICENSED-EXTERNAL-DATA-2026-12-04 autoriza la adquisición/uso externo cuando la licencia cubre la operación exacta. El adaptador Wikisource está permitido solo porque el registro contiene una entrada específica `wikimedia-wikisource` aprobada con revisión por obra/jurisdicción. El importador mantiene archivos externos en staging privado y declara `data30InventoryEffect=none` y `productRuntimeIntake=false`. Cada página requiere su propio expediente de derechos. La evaluación lingüística de tags regionales corresponde ahora al asistente de IA; el contrato del importador aún necesita migración. Los registros de revisión son atestaciones del operador y no se autentican automáticamente. Esta habilitación no permite usar el importador genérico sin control de licencia.


**Fecha:** 3 de diciembre de 2026 (America/Sao_Paulo)  
**Área:** 2 — DATA-30, adquisición externa auxiliar y trazabilidad  
**Estado del código:** adaptador fuente-específico implementado y probado con fixtures; el entrypoint npm está bloqueado actualmente por el guard compartido de Área 1. No hay adquisición ejecutable habilitada desde el comando documentado.  
**Naturaleza:** fuente externa para entrenamiento auxiliar; nunca corpus original propio

## Autorización específica y puerta de ejecución

El comando `npm --prefix 2 run prepare:wikisource-training-corpus` **no ejecuta actualmente** el adaptador: `2/package.json` lo enruta a `1/scripts/external-corpus-policy-block.mjs`, que termina con código 9 antes de consultar el manifiesto o la red. El adaptador `2/scripts/prepare-wikisource-training-corpus.mjs` y sus pruebas describen una implementación fuente-específica, pero no constituyen una vía operativa habilitada mientras ese wrapper siga bloqueado. El registro `2/data/external-training-sources/registry.json` y la revisión por obra/jurisdicción siguen siendo controles necesarios para una futura migración; no sustituyen la migración del guard ni autorizan a eludirlo.

La puerta de la fuente no sustituye el expediente de cada página. Se requiere que el operador/humano complete una revisión de derechos real y verificable para cada obra/jurisdicción; el software valida presencia/estructura, no identidad o competencia jurídica.

## Qué incorpora

- `scripts/prepare-wikisource-training-corpus.mjs` consulta la API REST de cada edición Wikisource indicada en un manifiesto explícito: obtiene metadatos `/page/{title}/bare` y después descarga el HTML de la revisión exacta mediante `/revision/{revisionId}/html`. No usa la vista HTML de la página más reciente, evitando desajustes entre texto y `revisionId`.
- Conserva el identificador de página, revisión más reciente, timestamp, modelo de contenido y cualquier licencia técnica que exponga la API. El identificador de revisión permite reconstruir qué versión de la página se procesó.
- Extrae texto de HTML, elimina elementos de navegación/edición/scripts, conserva párrafos, decodifica entidades Unicode y calcula SHA-256 del texto resultante.
- Procesa páginas secuencialmente (1 segundo entre páginas por defecto), limita tamaños, tiempo de petición y páginas por manifiesto, no sigue redirecciones y exige `text/html`/XHTML desde el mismo host de la edición.
- Solo admite tags base exactos del catálogo. Una edición \`en\` no se registra como \`en-US\` y no se inventa cobertura regional.
- Rechaza una obra que no incluya licencia declarada, evidencia HTTPS específica de esa obra, revisor humano de referencia, jurisdicción, fecha y referencia de evidencia.

## Licencias y revisión de derechos

El importador conserva **dos licencias separadas**. `workLicense` describe los derechos de la obra subyacente y solo admite `public-domain` o `cc0-1.0`, con evidencia y revisión humana por obra/jurisdicción. La licencia de transcripción se deriva de `license.title`/`license.url` de la API MediaWiki; se admiten CC0 1.0, CC BY 3.0/4.0 y CC BY-SA 3.0/4.0 reconocibles por URL canónica. Si no se devuelve una licencia compatible, la importación se bloquea. CC BY/CC BY-SA requieren atribución completa; se preserva la atribución correspondiente.

No se deduce que una obra sea de dominio público por estar alojada en Wikisource ni por la licencia de contribuciones de la plataforma. La situación jurídica puede variar por país y por obra. El revisor debe acreditar la base legal en la jurisdicción objetivo y guardar un enlace/referencia de evidencia. El manifiesto registra una declaración del operador; el software no autentica la identidad del revisor, no verifica su competencia jurídica ni sustituye asesoramiento legal.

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

Los identificadores de revisor y evidencia deben referirse a expedientes reales conservados por el proyecto. No se deben inventar para satisfacer el esquema. El manifiesto también fija el `expectedPageId`, `expectedRevisionId` y `expectedTranscriptionLicenseId` comprobados durante esa revisión. El extractor compara los tres valores con los metadatos actuales de la API y se detiene antes de descargar HTML si alguno cambió. Para usar otra revisión o licencia, hay que actualizar el expediente y volver a revisar la fuente; no se adopta automáticamente la revisión más reciente.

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

**Límite operativo vigente al 6 de diciembre de 2026:** no se ha acreditado una descarga real de Wikisource en este corte. El wrapper npm sigue bloqueado; el contrato de `variantReview` del adaptador aún contiene campos heredados de revisión humana y no está migrado a DATA-189. Para habilitarlo se requiere una modificación explícita y probada del wrapper/guard, del manifiesto y del auditor; la revisión de derechos por obra/jurisdicción permanece separada. No inventar atestaciones ni eludir el guard.
