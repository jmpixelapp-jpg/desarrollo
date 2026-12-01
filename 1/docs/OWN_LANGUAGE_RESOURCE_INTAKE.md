# LNG-011B.2 — Entrada local y segura de recursos lingüísticos propios

**Área:** 1 — Ingesta  
**Rama:** main  
**Política:** PROPIO-01  
**Estado:** herramienta de entrada implementada; no implica que se hayan adquirido corpus reales.  
**Gate global:** G-DATA-30 continúa BLOQUEADA hasta que los 30 paquetes superen su auditoría completa.

## 1. Propósito

`stage-own-language-resource.mjs` incorpora al paquete local de un idioma un archivo creado por el equipo o recibido mediante encargo con derechos documentados a favor del proyecto. Preserva exactamente los bytes de origen, calcula SHA-256 durante la copia y registra metadatos de procedencia, variante, escritura, dirección, privacidad y revisión.

La herramienta no descarga datos, no genera ejemplos, no traduce, no normaliza, no decide licencias, no verifica por sí sola la calidad lingüística ni sustituye la revisión humana. Un archivo público o gratuito no se vuelve propio por copiarlo.

## 2. Archivos y límites

- Entrada CLI: `scripts/stage-own-language-resource.mjs`.
- Contrato de paquetes: `src/language-data-package.ts`.
- SHA-256 incremental propio: `src/sha256.ts`.
- Destino: `data/own-language-packs/packages/{code}/resources/`.
- Manifiesto actualizado: `data/own-language-packs/packages/{code}/manifest.json`.
- Pruebas: `tests/stage-own-language-resource.test.mjs`.
- Comando: `npm --prefix 1 run stage:own-data -- --help`.

El archivo de entrada debe ser local, regular y no simbólico. No se sobrescribe un recurso existente. La operación usa un lock por paquete, copia temporal, revisión optimista del manifiesto y reemplazo atómico del manifiesto. El recurso solo se registra cuando el contrato estructural lo acepta.

## 3. Comando de ejemplo

Ejemplo ilustrativo para un corpus encargado; las referencias deben corresponder a documentos reales y verificables, nunca a valores inventados:

`npm --prefix 1 run stage:own-data -- --language es --resource-id es-literary-001 --family literary-corpus --input "/ruta/corpus-es.txt" --format txt --language-tag es-ES --variant-tags es-ES --observed-scripts Latn --direction ltr --origin project-commissioned --rights-grant-reference "grant:contrato-autor-001" --creator-reference "creator:autor-001" --source-reference "expediente:corpus-es-001" --created-at 2026-11-30T20:00:00.000Z --privacy-status non-personal --document-count 3 --independent-source-count 2 --genre-count 2 --test-document-count 1`

Las listas usan comas: `--variant-tags es-ES,es-MX` y `--observed-scripts Latn`. `--language-tag` debe pertenecer al paquete y también estar incluido en `--variant-tags`. Las variantes declaradas deben existir en `targetVariantTags` del manifiesto.

## 4. Revisión y derechos

La revisión por defecto es `pending`; el campo de evidencia usa un marcador explícito de pendiente, que no acredita aprobación. Para declarar una revisión aprobada se deben pasar referencias reales de al menos dos revisores competentes, fecha UTC y referencia de evidencia con `--review-status approved --reviewers "reviewer:uno,reviewer:dos" --reviewed-at ... --review-evidence-reference ...`. Para `gold-evaluation` también se exige `--adjudication-reference`. El programa valida el formato y el número de referencias; no puede certificar la identidad, competencia ni independencia de los revisores.

`--rights-grant-reference` debe apuntar al contrato, cesión o registro de titularidad realmente conservado por el proyecto. No se debe usar una licencia de dataset de terceros como sustituto de la cesión al proyecto. No incorporar manuscritos de usuarios sin autorización expresa.

## 5. Familias de corpus y contadores

Para `literary-corpus`, `dialogue-corpus` y `gold-evaluation` se requieren los cuatro contadores: documentos, fuentes independientes, géneros/registros y documentos de test. El validador exige al menos 3 documentos, 2 fuentes independientes, 2 géneros y 1 documento de test separado, con test menor que el total. Estos contadores son declaraciones auditables, no una prueba automática de contenido. El responsable debe comprobar los documentos, que el test no comparte obra con train/dev y que las cifras coinciden con los archivos.

`gold-evaluation` solo se admite con dos revisores, aprobación y adjudicación. La ausencia de prueba de adjudicación bloquea el recurso en vez de crear una anotación ficticia.

## 6. Integridad y operación

- Se conserva el archivo original byte por byte; la herramienta no altera codificación, normalización Unicode, saltos ni formato.
- Se calcula SHA-256 incremental y longitud exacta en bytes.
- Se rechazan archivos vacíos, entradas simbólicas, recursos mayores que el límite del paquete, rutas fuera de `1/`, manifiestos inválidos, IDs repetidos y variantes no objetivo.
- El manifiesto incrementa el patch de `packageVersion`.
- Un recurso `pending` deja el paquete como parcial; staging no implica `READY_OFFLINE`.
- El auditor `npm --prefix 1 run audit:own-data` debe ejecutarse después para comprobar manifiestos, archivos y hashes.
- G-DATA-30 solo puede cerrarse con los 30 informes READY_OFFLINE y las comprobaciones humanas/documentales restantes.

## 7. Pruebas

`tests/stage-own-language-resource.test.mjs` comprueba copia exacta multiescritura, hash independiente, versión, revisión pendiente, origen externo rechazado, contadores insuficientes para corpus, protección contra duplicados y locks, y bloqueo de gold sin adjudicación. La ejecución efectiva se registra por separado en la bitácora y en CI; la existencia de estos tests no equivale a que ya hayan pasado.
