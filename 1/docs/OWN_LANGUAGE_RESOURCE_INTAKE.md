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

`npm --prefix 1 run stage:own-data -- --language es --resource-id es-literary-esES-001 --family literary-corpus --input "/ruta/es-ES.jsonl" --format jsonl --variant-tags es-ES --origin project-commissioned --rights-grant-reference "grant:contrato-autor-001" --creator-reference "creator:autor-001" --source-reference "expediente:esES-001" --created-at 2026-11-30T20:00:00.000Z --privacy-status non-personal`

En corpus JSONL, `--variant-tags` es obligatorio y selecciona el subconjunto exacto del manifiesto que se está incorporando en este lote; las etiquetas pueden separarse por comas. Cada una debe tener documentos completos dentro del archivo. `--language-tag`, scripts, dirección y contadores se derivan del contenido JSONL; no se declaran manualmente.

## 4. Revisión y derechos

La revisión por defecto es `pending`; el campo de evidencia usa un marcador explícito de pendiente, que no acredita aprobación. Para declarar una revisión aprobada se deben pasar referencias reales de al menos dos revisores competentes, fecha UTC y referencia de evidencia con `--review-status approved --reviewers "reviewer:uno,reviewer:dos" --reviewed-at ... --review-evidence-reference ...`. Para `gold-evaluation` también se exige `--adjudication-reference`. El programa valida el formato y el número de referencias; no puede certificar la identidad, competencia ni independencia de los revisores.

`--rights-grant-reference` debe apuntar al contrato, cesión o registro de titularidad realmente conservado por el proyecto. No se debe usar una licencia de dataset de terceros como sustituto de la cesión al proyecto. No incorporar manuscritos de usuarios sin autorización expresa.

## 5. Familias de corpus y contadores

Para `literary-corpus`, `dialogue-corpus` y `gold-evaluation`, las métricas se calculan desde los registros JSONL individuales; no se aceptan contadores introducidos manualmente como prueba de contenido. Cada variante del lote requiere al menos 3 documentos, 3 fuentes independientes sin cruce de particiones, 2 titulares y 2 géneros, y muestras en `development`, `validation` y `test`. Estos son mínimos estructurales, no volúmenes suficientes para declarar calidad de producción.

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

`tests/stage-own-language-resource.test.mjs` comprueba copia exacta multiescritura, hash independiente, versión, revisión pendiente, origen externo rechazado, derivación de contadores desde documentos JSONL, ingreso incremental por variante, protección contra duplicados y locks, y bloqueo de gold sin adjudicación. La ejecución efectiva se registra por separado en la bitácora y en CI; la existencia de estos tests no equivale a que ya hayan pasado.


## 8. Corrección vinculante — JSONL por documento (LNG-011B.3)

Para `literary-corpus`, `dialogue-corpus` y `gold-evaluation`, el ejemplo anterior que admitía TXT con cuatro contadores manuales queda **obsoleto**. Estas familias deben ingresarse en formato `jsonl` y superar `validateLanguageCorpusJsonl` antes de copiarse. El CLI rechaza TXT en esas familias. Los otros formatos siguen disponibles para las familias no corpus.

Cada línea JSONL debe tener un documento original en una variante BCP 47 objetivo y los campos completos del contrato `docs/LANGUAGE_CORPUS_JSONL.md`: escritura real presente en el texto, dirección, género, proveedor (`sourceId`), titular (`sourceOwnerId`), derechos y privacidad aprobados con evidencia, autoría directa/no traducida, disponibilidad del original, idioma base monolingüe y partición `development`/`validation`/`test`.

Cada variante requiere al menos tres documentos y tres fuentes independientes, dos titulares distintos, dos géneros y una muestra por partición. Una fuente no puede cruzar particiones aunque cambie la variante. Las métricas y la lista de variantes se derivan del JSONL. Gold añade dos revisores y adjudicación por cada documento, además de la aprobación doble del recurso.

La salida de `validateLanguageCorpusJsonl` incorpora `documents[]` como evidencia serializable por documento. Sus hashes se calculan sobre los bytes UTF-8 exactos del campo `text`, que es el documento textual conservado. No son hash de un PDF/DOCX externo ni de su OCR: esos formatos exigen su propia evidencia de archivo y extracción. La capa informa `extractionStatus=complete` únicamente para la aceptación directa del texto sin transformarlo; no afirma haber ejecutado OCR o parseado un libro.

**Estado:** el validador de esquema y las pruebas no aportan obras/corpus. Los recursos reales no aumentan hasta recibir documentos auténticos y derechos verificables. G-DATA-30 sigue bloqueada.


## 9. Recepción incremental por variante — LNG-011B.4

Un JSONL de corpus no tiene que contener desde el primer lote todas las variantes de `targetVariantTags` del manifiesto del idioma. El manifiesto sigue siendo el alcance maestro completo; el parámetro obligatorio `--variant-tags` selecciona el subconjunto exacto que ese archivo cubre. La herramienta valida que esos tags sean objetivos del manifiesto y exige que **cada uno** aparezca en el JSONL con sus tres particiones y mínimos completos.

Así pueden recibirse, revisar y empaquetar por separado, por ejemplo, `es-ES`, después `es-MX`, y luego `es-AR` y `es-419`, sin falsificar cobertura regional ni tener que esperar a reunirlas todas en un único lote. Cada lote/familia usa un `resourceId` distinto. Los tags no incluidos en el JSONL quedan sin cubrir; el auditor conserva visibles las brechas familia × variante.

Ejemplo para un lote español únicamente `es-ES`:

`npm --prefix 1 run stage:own-data -- --language es --resource-id es-lit-esES-001 --family literary-corpus --input "/ruta/es-ES.jsonl" --format jsonl --variant-tags es-ES --origin project-commissioned --rights-grant-reference "grant:contrato-autor-001" --creator-reference "creator:autor-001" --source-reference "expediente:esES-001" --created-at 2026-11-30T20:00:00.000Z --privacy-status non-personal`

Para incorporar dos variantes juntas, declarar ambas: `--variant-tags es-ES,es-MX`, y cada una debe tener su propio mínimo completo. No se puede declarar un tag que no aparezca en el JSONL, ni un tag fuera del manifiesto.

**Regla global intacta:** G-DATA-30 requiere las 14 familias para todas las 97 variantes objetivo; recibir una familia o una variante nunca completa el paquete por sí solo.


## 10. Informe exhaustivo de brechas — auditoría 1.1.0

`npm --prefix 1 run audit:own-data` ahora imprime todas las combinaciones familia × variante faltantes, además del resumen por paquete y cobertura por variante. Consultar `docs/OWN_LANGUAGE_ACQUISITION_COVERAGE_REPORT.md`. El informe permite priorizar la siguiente entrega real y comprobar que cada lote incremental solo cubre los tags incluidos. No promueve recursos pendientes de revisión ni archivos con hashes incorrectos.


## 11. Tres capas de cobertura en auditoría 1.1.0

No interpretar un par declarado como par adquirido. El informe distingue:
1. **Declarado:** aparece en la metadata de un recurso del manifiesto.
2. **Íntegro:** todos los archivos de los recursos del paquete pasaron SHA-256 y byteLength.
3. **Aprobado:** los recursos correspondientes tienen estado `review.status=approved`.

El resumen y cada variante devuelven contadores y listas independientes. `missingFamilyVariantPairs` significa que no existe recurso declarado; `unverifiedFamilyVariantPairs` indica que el par no cuenta con bytes verificados; `unapprovedFamilyVariantPairs` incluye pares que todavía no tienen revisión aprobada. Una entrada de recurso con hash incorrecto deja al paquete bloqueado y no puede contarse como íntegra.

Documento de referencia: `docs/OWN_LANGUAGE_ACQUISITION_COVERAGE_REPORT.md`.


## 12. Validación específica del léxico propio — LNG-011B.13

La familia lexicon exige JSONL estructurado durante staging y auditoría offline. Se validan identidad, idioma y variante, un mínimo de 16 entradas por variante, IDs y conceptos únicos, campos completos, autoría propia declarada y revisión individual. El staging compara lotes nuevos con todos los recursos lexicon del paquete y comprueba sus hashes antes de aceptarlos. El auditor repite la validación en cada paquete.

Una fila aprobada requiere dos revisores distintos, evidencia y fecha UTC. Un recurso no puede declararse aprobado si alguna fila sigue pendiente. Los recursos actuales continúan pendientes; el cambio no modifica contenido ni manifiestos. Véase docs/LANGUAGE_LEXICON_JSONL.md.


## 13. Validación de ortografía y Unicode — LNG-011B.14

La familia orthography-unicode exige JSONL estructurado y valida los seis tipos obligatorios por variante, sampleId único, texto Unicode bien formado y correspondencia exacta entre text, codePoints y codePointCount. No normaliza ni transforma el texto. Staging y auditoría verifican además hashes y unicidad de tipos/IDs entre recursos del mismo paquete. La aprobación de fila requiere revisión doble, evidencia y fecha UTC.

Los 180 ejemplos existentes continúan como borradores originales asistidos por IA, pendientes de revisión nativa. La validación técnica no certifica ortografía, idiomaticidad ni representatividad. Véase docs/LANGUAGE_ORTHOGRAPHY_JSONL.md.


## 14. Validación de puntuación y tipografía — LNG-011B.15

La familia punctuation-typography recibe JSONL tipado, con seis muestras obligatorias por variante (statement, question, quotation, dialogue, number-date, ellipsis), puntos de código comprobados, scripts/dirección, IDs y tipos únicos y procedencia propia. El staging y la auditoría validan el mismo contrato, incluyendo el vínculo entre aprobación lingüística y revisión formal de derechos. Una fila aprobada exige dos revisores, evidencia y timestamp para la revisión lingüística, y expediente separado con dos referencias para derechos.

El borrador actual contiene 180 muestras para 30 idiomas, todas pendientes de revisión nativa y confirmación formal de derechos. Continúa unregistered-draft y no se añade a los paquetes ni a la matriz de cobertura. Véase docs/LANGUAGE_PUNCTUATION_JSONL.md.
