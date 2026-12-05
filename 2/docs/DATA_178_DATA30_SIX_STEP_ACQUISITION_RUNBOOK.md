# DATA-178 — procedimiento operativo de adquisición y preparación en seis pasos

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Repositorio y rama:** `jmpixelapp-jpg/desarrollo` · `main`  
**Alcance:** escritos originales del proyecto en 30 idiomas base y 97 tags BCP 47.  
**Prioridad:** adquisición y preparación demostrable en paralelo con el desarrollo independiente de COMPRENSIÓN-30; los gates condicionan aceptación e integración, no el inicio del trabajo.

## Objetivo y límites

Este procedimiento define la ruta de recepción y auditoría de originales humanos propios. En paralelo, DATA-30 puede adquirir y procesar textos humanos externos PD/CC0 o con licencia compatible para pruebas y validación, mediante el circuito privado DATA-163/DATA-159. Son inventarios distintos: los textos externos no se declaran author-owned ni gold. El corpus asistido por IA también permanece separado.

**Aclaración de alcance vigente — 5 de diciembre de 2026:** para este desarrollo, el permiso confirmado cubre adquisición y procesamiento de material humano externo PD/CC0 o con licencia compatible para DATA-30 y pruebas/validación técnica de COMPRENSIÓN-30. No presupone entrenamiento de modelos, incorporación al producto, publicación ni redistribución; cada una de esas finalidades requiere derechos y autorización específicos. Los textos externos se tramitan mediante DATA-159/DATA-163 y su manifiesto separado; **no** entran en el intake de originales humanos ni incrementan la cobertura de los slots propios. Véanse [DATA-185 — mandato práctico](DATA_185_PRACTICAL_DATA30_DELIVERY_MANDATE_2026-12-05.md) y [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).

## Adquisición de textos humanos externos autorizados — ruta DATA-163

La autorización del propietario permite buscar, adquirir, descargar a staging privado y procesar textos humanos reales PD/CC0 o con licencia compatible para pruebas técnicas y validación de DATA-30 y COMPRENSIÓN-30. La ejecución debe ser real y reproducible, no una lista de fuentes pendientes.

Comandos activos:
```bash
npm --prefix 2 run prepare:human-test-workspace
npm --prefix 2 run acquire:human-test-sample -- --sample <sampleId>
npm --prefix 2 run acquire:human-test-github-sample -- --sample <sampleId>
npm --prefix 2 run acquire:human-test-batch -- --sample all
npm --prefix 2 run acquire:human-test-ro-tei
npm --prefix 2 run audit:human-test-corpus
```

El comando de lote `acquire:human-test-batch` ejecuta las **30** muestras allowlisted actuales: 25 recursos GitHub fijados, tres páginas Wikisource (Tamil CC0, danés CC BY-SA 4.0 e indonesio CC BY-SA 4.0), una obra sueca Litteraturbanken y una obra rumana TEI de DraCor. Representan 30 idiomas base; el registro indonesio está marcado como transcripción incompleta y no se presenta como obra íntegra. Cada recurso dispone de workspace separado; el adaptador conserva original/transcripción, licencia, atribución, procedencia y hashes. Después invoca `prepare:human-test-corpus`, que crea `prepared/data30-prepared-v1.jsonl` con derivado NFC/LF, párrafos, oraciones, citas, candidatos ambiguos de diálogo, diagnósticos, alertas de incompletitud y hashes. La fuente rumana conserva XML TEI y extracción textual como dos artefactos enlazados con SHA-256 y Git blob SHA-1. El workflow_dispatch acepta `all` o el ID exacto de una muestra del catálogo. Esto no acredita las 67 variantes regionales ni convierte los materiales externos en corpus original humano propio.

El staging `2/.private-human-test-corpus/` está excluido de Git. Cada muestra debe tener una ficha de derechos verificada para obra, edición y transcripción/OCR, idioma original, tag asignado con evidencia, licencia, jurisdicción, atribución, fecha, tamaño y SHA-256. El importador rechaza manifiestos incompletos, licencias no cubiertas, duplicados, rutas inseguras y discrepancias de hash. Los informes de CI son agregados y no publican textos.

Las fuentes se procesan para probar adquisición, UTF-8/Unicode, estructura, párrafos, diálogos, signos, segmentación, advertencias, omisiones, escritura/dirección y calidad mecánica. `complete` acredita recorrido técnico íntegro, no naturalidad, autoría propia, gold ni validación dialectal. No elevar G-DATA-30/G-EXTRACT-30 solo por tener una obra externa.

## Los seis pasos obligatorios

### Paso 1 — determinar elegibilidad, origen y alcance

Antes de recibir un escrito, identificar su origen real y el permiso aplicable. Para este intake de autoría humana propia solo se admiten obras creadas originalmente por los autores internos; no se importan aquí textos externos, traducciones de obras ajenas ni paráfrasis sustitutivas. Una obra externa con licencia compatible puede adquirirse mediante el circuito auxiliar independiente DATA-159, sin declararla como escrita por el proyecto ni sumarla a los slots humanos DATA-30.

**Evidencia mínima:** idioma base, tag exacto, familia (literaria o diálogo), creador de referencia interna, referencia de obra original, base de derechos, clasificación de datos y estado de privacidad.

**Salida:** recurso elegible para declaración; si su origen o permiso no es claro, se bloquea antes de la preparación.

### Paso 2 — declarar autoría humana y derechos de forma explícita

Completar `resource.json` a partir de `resource.template.json`. La versión 0.2.0 exige `authorshipDeclaration` con:

- `schemaVersion=1.0.0`
- `classification=human-original`
- `humanAuthored=true`
- `aiAssistance=none`
- `creatorReference` igual al `creatorReference` del recurso
- `declarationReference` interna y no vacía
- `declaredAt` como timestamp ISO-8601 válido
- `signature.algorithm=Ed25519`, `signature.keyId` de una clave pública previamente confiada y `signature.valueBase64` con firma de 64 bytes

El autor firma localmente una vez cerrados los bytes del archivo:
```bash
npm --prefix 2 run sign:original-intake-author -- --resource ./resource.json --documents ./documents.jsonl --private-key ./creator-ed25519-private.pem --key-id CREATOR_KEY_ID --output ./resource.signed.json
```
La firma liga los siete campos de declaración al `resourceId`, familia, idioma/tag y SHA-256 exacto del JSONL. La clave privada permanece fuera del repositorio y del workspace. El responsable inscribe por separado la clave pública tras comprobar su asociación con el creador. El preflight registra `signature-verified-by-trusted-key` solo al verificar la firma frente a una clave activa y vigente. Esto acredita integridad y posesión de una clave confiada, no identidad civil ni humanidad del autor. No deben incluirse datos personales innecesarios en el workspace.

**Salida:** declaración estructurada y trazable; aún no hay aprobación humana ni admisión al producto.

### Paso 3 — recibir escritos en su idioma y variante exactos

Cada archivo `documents.jsonl` contiene una fila JSON por escrito original. Se preservan el texto y sus límites; no se traduce, reescribe ni normaliza silenciosamente. La cobertura del intake contempla 30 idiomas base, 97 tags y dos familias, es decir, 194 slots.

Mínimos estructurales por slot/tag y familia: tres documentos, tres fuentes, dos titulares internos, al menos dos géneros y las particiones `development`, `validation` y `test`. Cada variante debe aportar contenido realmente escrito para ese tag. Una `sourceId`, un texto o un `resourceId` no se puede reutilizar indebidamente entre variantes o slots.

**Salida:** escritos originales en staging privado, todavía pendientes de preflight y revisión.

### Paso 4 — preparar sin alterar la fuente

El flujo valida UTF-8 estricto, rechaza BOM, JSONL vacío/líneas vacías, rutas simbólicas o fuera del workspace, tamaños fuera de límite y Unicode mal formado. Verifica tamaño en bytes y SHA-256 contra el manifiesto. El texto original se conserva; las métricas de normalización, segmentación y grafemas son observaciones, no permiso para sobrescribir la fuente.

**Salida:** paquete preparado reproducible con bytes, hash, tag, familia y estructura comprobables.

### Paso 5 — ejecutar adquisición técnica y auditoría de calidad

Ejecutar el preflight de Área 2. El importador propio analiza cada slot y comprueba estructura, idioma/tag declarado, escritura/dirección, particiones, fuentes, titulares, géneros y mínimos documentales. La auditoría detecta reutilización de `sourceId`, texto duplicado y `resourceId` repetido entre slots. El informe solo contiene estados y métricas agregadas, no textos ni identificadores internos.

Comandos operativos:

```bash
npm --prefix 2 run prepare:original-intake
npm --prefix 2 run ingest:source-corpus-jsonl -- --manifest ./mi-recurso.json --input ./mis-originales.jsonl --store-private-intake --workspace 2/.private-source-intake-v2
npm --prefix 2 run audit:original-intake -- --project-id DATA30-INTAKE-LOCAL --workspace 2/.private-source-intake-v2 --output 2/reports/original-intake-preflight.json
npm --prefix 2 run test
```

Para usar `--store-private-intake`, el manifiesto debe incluir `resource.authorshipDeclaration` con firma Ed25519 válida y vinculada a los bytes exactos. La utilidad de firma necesita `resource.json` con `resourceId`, `family`, `languageTag` y la declaración sin firmar, además del archivo `documents.jsonl` ya terminado. Copia la declaración firmada al manifiesto de recepción. El CLI rechaza la persistencia si falta la firma, si la clave no está confiada o si cambia el JSONL después de firmar; el análisis sin persistencia sigue sin exigir declaración humana. Las rutas de ejemplo deben existir y corresponder al idioma, tag y familia recibidos.

Los nombres de proyecto y salida anteriores son ejemplos locales, no identificadores de validación ya ejecutada. El estado `passed` del preflight solo acredita integridad y mínimos estructurales; no prueba naturalidad, exactitud dialectal, autoría real ni comprensión semántica.

**Salida:** informe auditable por idioma, tag y familia, con parciales, bloqueos y pendientes visibles.

### Paso 6 — revisión independiente, firmas y puertas de aceptación

Cada recurso completo necesita dos revisores humanos independientes, evidencia de revisión y adjudicación. La firma de autoría del creador se verifica contra `authority/creator-trust-store.json`; las firmas de revisión de los dos revisores autorizados constituyen controles posteriores y separados. La firma del autor comprueba posesión de la clave inscrita y la integridad de su declaración ligada al hash del documento, no identidad civil, humanidad ni competencia nativa.

Solo después de acreditar los requisitos de derechos, privacidad, revisión y firmas puede solicitarse la integración correspondiente. La cobertura técnica 30/97 no es aceptación lingüística gold. `G-DATA-30` y `G-EXTRACT-30` no se elevan por compilar, por pasar fixtures sintéticos ni por completar solo el inventario asistido por IA.

**Salida:** expediente revisado y firmado, o estado explícito pendiente/bloqueado. La aceptación de COMPRENSIÓN-30 depende de sus propios criterios y de las entradas verificadas; su desarrollo independiente continúa en paralelo.

## Estado de implementación a 4 de diciembre de 2026

- El catálogo de Área 2 prepara 30 idiomas base, 97 tags, dos familias y 194 slots privados.
- DATA-179 añade declaración de autoría humana al contrato de recepción v2 y pruebas para ausencia de declaración y asistencia de IA.
- La afirmación humana se distingue explícitamente de la autoría autenticada; el preflight mantiene `humanAuthorshipAuthenticated=false` y `productIntakeEligible=false`.
- El corpus de escritos asistidos por IA, las muestras humanas de referencia históricas y la recepción de originales humanos permanecen separados. No se contabilizan muestras externas históricas como corpus DATA-30.
- La ejecución del workflow Área 2–3 [47448574069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47448574069) confirmó build de Área 2, preparación 30/97/194, auditoría del intake, auditoría de calidad y suite de Área 2 (1.239 pruebas, 1.239 aprobadas, 0 fallidas); también terminó correctamente la auditoría del inventario de QA asistido por IA 30/97.
- El preflight del workspace recién generado devolvió `status=empty`, `receivedSlotCount=0`, `notReceivedSlotCount=194`, `structurallyCompleteSlotCount=0` y `blockedSlotCount=0`. Es el resultado esperado sin documentos recibidos: **no se acredita cobertura humana**.
- El workflow completo no terminó en success: el job fue cancelado por concurrencia de commits posteriores y el build de Área 3 falló en esa ejecución. Los checks citados de Área 2 sí constan como success; la validación global interáreas sigue pendiente.

## Próximos pasos priorizados

1. Confirmar en CI el build y las regresiones de DATA-179; registrar los conteos reales y no inferir un PASS de ejecuciones canceladas o pendientes.
2. Recibir originales humanos internos por idioma/tag/familia y ejecutar el preflight por tanda.
3. Resolver cada bloqueo de procedencia, integridad, duplicación, privacidad o variante antes de contar el slot.
4. Obtener dos revisiones independientes y firmas válidas para cada recurso que supere el preflight.
5. Mantener sin cambios las puertas DATA-30/EXTRACT-30 y COMPRENSIÓN-30 hasta que la evidencia requerida cubra los 30 idiomas y 97 tags.

## Referencias internas

- [Política vigente de permisos](../../PROJECT_PERMISSIONS.md)
- [Matriz de fuentes externas y licencias](../data/external-training-sources/registry.json)
- [DATA-159 — autorización y revisión por fuente de materiales externos licenciados](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md)
- [Matriz de cobertura 30 idiomas / 97 tags](MATRIZ_COBERTURA_30_IDIOMAS.md)
- [DATA-179 — declaración de autoría humana e intake v2](DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md)
- [DATA-180 — firma de autoría Ed25519 y trust store](DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md)
