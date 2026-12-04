# DATA-148 — importación privada de escritos Wikisource con revisión por obra

**Fecha:** 3 de diciembre de 2026 (America/Sao_Paulo)  
**Área:** 2 — DATA-30, adquisición externa auxiliar y trazabilidad  
**Estado del código:** integrado en `main` mediante PR #308; CI Área 2→3 e integración transversal en `success`  
**Naturaleza:** fuente externa para entrenamiento auxiliar; nunca corpus original propio

## Qué incorpora

- \`scripts/prepare-wikisource-training-corpus.mjs\` consulta la API REST de cada edición Wikisource indicada en un manifiesto explícito: metadatos \`/page/{title}/bare\` y HTML \`/page/{title}/html\`.
- Conserva el identificador de página, revisión más reciente, timestamp, modelo de contenido y cualquier licencia técnica que exponga la API. El identificador de revisión permite reconstruir qué versión de la página se procesó.
- Extrae texto de HTML, elimina elementos de navegación/edición/scripts, conserva párrafos, decodifica entidades Unicode y calcula SHA-256 del texto resultante.
- Procesa páginas secuencialmente (1 segundo entre páginas por defecto), limita tamaños, tiempo de petición y páginas por manifiesto, no sigue redirecciones y exige `text/html`/XHTML desde el mismo host de la edición.
- Solo admite tags base exactos del catálogo. Una edición \`en\` no se registra como \`en-US\` y no se inventa cobertura regional.
- Rechaza una obra que no incluya licencia declarada, evidencia HTTPS específica de esa obra, revisor humano de referencia, jurisdicción, fecha y referencia de evidencia.

## Licencias y revisión de derechos

El registro auxiliar acepta \`public-domain\` y \`cc0-1.0\` como licencias por obra. También admite \`cc-by-sa-4.0\` únicamente con atribución completa (creador, título, página fuente y licencia) y queda sujeto a sus obligaciones de atribución/compartir-igual.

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

Los identificadores de revisor y evidencia deben referirse a expedientes reales conservados por el proyecto. No se deben inventar para satisfacer el esquema.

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

- \`audit-cross-source-owned-overlap.mjs\` acepta esta fuente solo con licencia admitida, hash correcto, tag exacto, metadatos de página/revisión y revisión de derechos completa por obra.
- \`cc-by-sa-4.0\` exige atribución en el registro. Common Voice y Tatoeba mantienen su restricción independiente a CC0.
- Una revisión registrada es una atestación del operador, no una verificación externa automática.
- Los textos obtenidos son obras externas; nunca se reetiquetan como originales del proyecto, humanos internos ni gold.
- No se incorporan al inventario \`original-written-*\`, no elevan G-DATA-30/G-EXTRACT-30, no sustituyen los 194 espacios de intake de autores internos y no habilitan COMPRENSIÓN-30.
- La descarga real queda pendiente hasta que exista un manifiesto válido con obras revisadas y se ejecute el comando en un entorno con red. La implementación y sus fixtures no demuestran que ya se haya importado ninguna obra.

## Pruebas previstas

\`tests/wikisource-training-corpus.test.mjs\` cubre extracción HTML, entidades Unicode, revisión obligatoria, tags regionales, redirecciones, deduplicación, revisión y hash. La suite completa debe pasar antes de integrar el cambio.
