> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** esta cola es exclusivamente para solicitar y recibir escritos cuya autoría humana se declara como tal. La revisión de idioma, naturalidad y calidad lingüística no requiere revisores humanos: la realiza el asistente de IA por idioma y variante según DATA-189. Las revisiones humanas/firmas que puedan mantenerse en este flujo se limitan a autoría, titularidad, derechos, consentimiento y privacidad, y deben identificarse por separado. Los estados `pending-human-review` y la exigencia de dos revisores lingüísticos descritos más abajo son parte del contrato heredado; el código y los informes que aún los exijan deben migrarse. Esta cola no es requisito para corpus externos licenciados ni para originales asistidos por IA, que conservan clases separadas.

# DATA-149 — cola accionable para recepción de originales humanos

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30, adquisición humana y trazabilidad  
**Estado del código:** implementado en rama; CI de integración del último commit en curso  
**Finalidad:** facilitar que autores y coordinadores conviertan los 194 espacios pendientes en solicitudes de contribución verificables.

## Salida

El programa llama al preflight real de Área 2 y exporta una fila por tag BCP 47 y familia:
- 30 idiomas base;
- 97 tags objetivo;
- 2 familias por tag (literary-corpus y dialogue-corpus);
- 194 slots totales.

Cada fila contiene idioma base, tag, familia, estado, número de documentos recibidos, mínimo estructural y siguiente acción. Cada idioma también dispone de un resumen de progreso.

## Requisitos por slot

El preflight actual exige como mínimo:
- 3 documentos originales independientes;
- 3 sourceId distintos;
- 2 sourceOwnerId distintos (titulares internos);
- 2 géneros;
- particiones development, validation y test;
- declaración de recurso, hash, bytes, metadatos de derechos y privacidad;
- revisión humana independiente y, tras aprobación, firmas Ed25519 del creador y de los revisores.

El exportador no relaja ni sustituye esos requisitos.

## Uso

Desde la raíz del repositorio, con un workspace privado preparado:

\`\`\`bash
npm --prefix 2 run prepare:original-intake
npm --prefix 2 run report:human-acquisition-queue -- \
  --project-id motor-literario \
  --format csv \
  --output 2/.private-source-intake/human-acquisition-queue.csv
\`\`\`

JSON se obtiene cambiando \`--format csv\` por \`--format json\`. El programa no sobrescribe el archivo de salida; elige un nombre nuevo para cada exportación.

El workspace debe conservarse en un equipo de trabajo privado. El informe exportado puede compartirse con coordinadores/autores porque no incluye manuscritos, IDs, hashes, rutas, identidades ni referencias privadas.

## Flujo real de recepción

1. El coordinador prepara el workspace privado con `npm --prefix 2 run prepare:original-intake`. El generador crea carpetas y plantillas vacías para 97 tags × 2 familias; no crea documentos.
2. El autor asignado trabaja solo en el tag y familia que le corresponden. Crea tres escritos originales dentro del proyecto, en el idioma/variante indicados; no usa traducciones de obras ajenas, texto descargado ni contenido asistido por IA presentado como humano.
3. El autor añade una fila JSON por escrito a `documents.jsonl` y completa `resource.json` a partir de `resource.template.json`. La declaración conserva sourceId, sourceOwnerId, genre, partition, script, direction, bytes, SHA-256, creador, origen, derechos y privacidad.
4. Las filas declaran `sourceOrigin: "original"`, `recordKind: "single-language"`, `rightsBasis: "author-owned"`, `sourceAvailable: true`, derechos/privacidad revisados con referencias internas reales y `goldAdjudicated: false`. La familia dialogal añade `turnCount` (mínimo 2).
5. Dos revisores independientes evalúan idioma, naturalidad, derechos y privacidad. El recurso se mantiene pendiente hasta que existan referencias y aprobación reales; después el creador y todos los revisores requeridos firman el payload Ed25519 con claves inscritas en el trust store del proyecto.
6. El coordinador ejecuta el preflight: `npm --prefix 2 run audit:original-intake -- --project-id motor-literario --workspace 2/.private-source-intake`. Después vuelve a generar la cola para ver los estados actualizados.

El preflight comprueba formato, procedencia declarada, bytes/hash y extracción estructural. La ruta firmada `npm --prefix 2 run ingest:own-data` autentica las firmas contra un trust store público independiente y los sobres de atestación del directorio privado. La firma prueba posesión de una clave inscrita; no prueba por sí sola identidad civil ni competencia lingüística.

## Estados y acciones

- \`not-received\`: solicitar originales humanos para el slot.
- \`partial\`: completar documentos, fuentes, titulares, géneros o particiones faltantes.
- \`blocked\`: resolver integridad, procedencia, derechos o conflicto de identidad.
- \`pending-human-review\`: completar revisión humana independiente de idioma, derechos y privacidad.
- \`pending-signature-verification\`: verificar firmas Ed25519 del creador y revisores.

La cola no asigna autores ni revisores, no crea escritos y no acredita ninguna identidad o firma.

## Privacidad y puertas

La salida excluye texto fuente, documentId, hashes individuales, rutas privadas e identidades de autores/revisores. Los contadores son agregados por idioma, tag y familia.

No modifica DATA-30, no cuenta Tatoeba/Wikisource/Common Voice ni escritos asistidos por IA como originales humanos, no cambia G-DATA-30/G-EXTRACT-30 y no desbloquea COMPRENSIÓN-30.
