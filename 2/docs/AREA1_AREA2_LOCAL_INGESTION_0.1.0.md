> **ACLARACIÓN VIGENTE — DATA-189 (2026-12-06):** los estados pending-native-speaker-review / pending native review descritos en esta ficha pertenecen al esquema histórico de recepción de borradores léxicos y muestras ortográficas. No constituyen un requisito vigente de validación lingüística humana o nativa. La evaluación lingüística la realiza el asistente de IA por idioma/tag según DATA-189. Los registros de esta versión todavía no guardan evidencia DATA-189; migrar el esquema y el parser antes de presentar esos recursos como evaluados. Mantener las etiquetas AI-assisted y no reclasificar los borradores como escritos humanos, gold ni corpus empírico. Los controles técnicos de integridad, procedencia, privacidad y autoría se mantienen.

# DATA-11 — Entrada ejecutable de corpus original desde Área 1 (0.1.0)

**ID:** `2-DATA-11-AREA1-AREA2-LOCAL-INGESTION-001`  
**Área propietaria:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — entrada real antes de interpretación  
**Paquete:** 0.12.39  
**Comando:** `npm --prefix 2 run ingest:own-data -- --project-id ID`  
**Implementación:** `scripts/ingest-own-language-data.mjs`, `src/source-corpus-jsonl-ingestion.ts`

## Qué hace ahora la entrada

El comando recorre el registro maestro local de Área 1 y los 30 manifiestos de `data/own-language-packs/packages/{code}/manifest.json`. Para cada manifiesto recoge todos sus tags objetivo y examina los recursos ya staged de tres familias:

- `literary-corpus`
- `dialogue-corpus`
- `gold-evaluation`

Por cada JSONL admisible, Área 2 lee los bytes originales locales, comprueba el `byteLength` y recalcula su SHA-256; decodifica UTF-8 de forma estricta; vuelve a comprobar que los bytes y el texto decodificado representan exactamente el mismo recurso; valida sus filas/documentos y verifica el hash de cada texto canónico. Después llama a las 14 familias del observador de superficie por documento, conserva idioma, variante, escritura, dirección, fuente, titular, género, partición y hashes, y agrega métricas por variante.

No importa código fuente de Área 1. Consume su formato de manifiesto/JSONL como contrato serializable. No modifica ni mueve archivos de Área 1 y no necesita que los manuscritos se publiquen en GitHub.

## Ejecución desde la raíz del repositorio

```sh
npm --prefix 2 run ingest:own-data -- --help
npm --prefix 2 run ingest:own-data -- --project-id motor-literario --output /tmp/motor-literario-ingestion-report.json
```

En Windows se puede pasar una ruta de informe fuera del repositorio, por ejemplo `--output "%TEMP%\\motor-literario-ingestion-report.json"`. Si se omite `--output`, el JSON del informe se imprime por stdout. El identificador de proyecto debe ser explícito; no se inventa.

El área de datos por defecto es `1/` en el mismo repositorio. `--area1-root` permite señalar otra copia local de Área 1. El archivo de informe contiene metadatos, hashes, cantidades y estados, nunca el texto del manuscrito.

## Cómo entra un documento original

Primero el propio proyecto crea el material original en la variante objetivo. No se encarga a autores externos ni se importa contenido de terceros. El expediente interno debe conservar el creador del proyecto, la fuente/obra original del proyecto, la titularidad del proyecto, la declaración de autoría propia, las aprobaciones de privacidad, la escritura y la revisión lingüística. No se sustituyen referencias reales por marcadores ni se admiten licencias/cesiones de contenido externo.

El archivo JSONL utiliza una fila por documento conforme a `1/docs/LANGUAGE_CORPUS_JSONL.md`. Para una variante se exigen como mínimo tres documentos auténticos, tres fuentes independientes, dos titulares, dos géneros/registros y las tres particiones `development`, `validation`, `test`; una misma fuente no puede cruzar particiones. Literatura y diálogo llevan revisión gold pendiente; los documentos `gold-evaluation` requieren anotación y adjudicación completas.

Ejemplo de staging local (las referencias entre corchetes deben sustituirse por referencias reales del expediente, no literales de ejemplo):

```sh
npm --prefix 1 run stage:own-data -- --language es --resource-id es-lit-esES-001 --family literary-corpus --input "/ruta/privada/es-ES.jsonl" --format jsonl --variant-tags es-ES --origin project-authored --rights-grant-reference "project-author:REFERENCIA-INTERNA" --creator-reference "creator:REFERENCIA-REAL" --source-reference "source:REFERENCIA-REAL" --created-at 2026-11-30T00:00:00.000Z --privacy-status non-personal
```

El staging conserva bytes y registra SHA-256. Después, Área 2 puede observar ese recurso mediante `ingest:own-data`. El ejemplo solo muestra la forma del comando: las referencias internas deben corresponder a documentos creados dentro del proyecto. Área 2 rechazará `project-commissioned`, `direct-permission` y cualquier origen/licencia de terceros. El staging no aprueba por sí solo el recurso; la revisión real debe actualizarse con dos revisores internos y evidencia verificable. Un recurso `pending` puede producir observaciones para depuración, pero aparece separado y **no cuenta como recurso aprobado de G-DATA-30**.

## Alcance y resultados

El informe declara siempre:
- 30 códigos base de idioma;
- los tags objetivo leídos de cada manifiesto (97 en el inventario actual, sin fijarlos en código);
- recursos corpus localizados, aprobados y pendientes;
- documentos procesados y unidades de texto;
- cada variante recibida, incompleta o no recibida;
- cada recurso bloqueado por archivo ausente, bytes, hash, JSONL o contrato;
- conteos de las 14 familias por variante y documento.

Un documento extraído no convierte una variante en completa. La variante debe alcanzar sus mínimos de corpus; además, la familia del recurso debe estar revisada/aprobada. Una familia no cubre las otras trece. La cobertura completa requiere 14 familias × cada variante objetivo.

Los otros once tipos de recurso (ortografía, grafemas, palabras, oraciones, léxico, morfología, sintaxis, puntuación, nombres, variación regional y OCR) siguen siendo propiedad de Área 1 y no se reinterpretan en esta pasada del JSONL de corpus. Este límite se conserva explícito; no se les asigna cobertura artificial.

## Estados

- `not-received`: no existe documento recibido para ese tag.
- `partial`: existe algún documento, pero faltan variantes/documentos/fuentes/particiones, o hay recursos bloqueados.
- `observed`: la variante cumple los mínimos estructurales y sus documentos han sido extraídos completamente; no implica revisión aprobada.
- `pending`: el recurso está staged y hash-verificado pero su revisión de recurso sigue pendiente.
- `blocked`: recurso o manifiesto inválido, ausente, no UTF-8, con byteLength/SHA incorrectos o JSONL rechazado.

El campo `gateEffect` se mantiene en `none`. El comando no abre G-DATA-30 ni G-EXTRACT-30, no interpreta entidades/acciones y no presenta datos de prueba como corpus.

## Seguridad y privacidad

La operación es local, de solo lectura sobre Área 1. No tiene red, no contacta autores, no genera traducciones, no ejecuta OCR, no mueve ni copia los documentos y no publica archivos. Los errores se reportan sin incluir contenido del manuscrito. La escritura del informe es opcional y el usuario elige el destino; se recomienda fuera del repositorio.

Los hashes y aprobaciones verifican coherencia declarada, no prueban por sí solos la autenticidad del autor, validez jurídica de la cesión, independencia profesional de revisores o representatividad del corpus. Esas evidencias requieren revisión humana.

## Estado de partida

La rama consultada tiene 30 manifiestos vacíos; el tablero previo informó 0 recursos aprobados en 97 variantes. En esa condición el comando debe devolver 30 idiomas, las variantes que consten en los manifiestos y cero documentos, con estado `empty`/no recibido. Ese resultado no es un test fallido: es la descripción real de lo que existe localmente. Al incorporar JSONL autorizado, los contadores pasarán a reflejar únicamente esos bytes y documentos verificados.

## Regresión de procedencia corregida — 2026-11-30

El fixture positivo del escaneo local ahora utiliza `rightsBasis: author-owned`, coherente con PROPIO-02. El test adicional confirma que una fila marcada `direct-permission` se rechaza y que el recurso queda `blocked`, sin documentos extraídos ni cobertura aprobada. Todos los textos de estos tests son sintéticos y solo verifican el software; no son corpus ni avanzan las puertas de adquisición.


## DATA-11 0.2.0 — resultado CLI fail-closed (2026-11-30)

La entrada local ya no debe devolver éxito cuando la recepción está vacía o incompleta. Se exporta y prueba `ingestionExitCode(status)` con esta tabla:

| Estado del informe | Código de proceso | Significado |
|---|---:|---|
| `observed` | 0 | Todos los tags del alcance manifiesto tienen documentos, mínimos estructurales y extracción completa; no abre las puertas gold |
| `blocked` | 2 | No se pudo obtener un inventario manifiesto utilizable |
| `empty` | 3 | Se recorrieron los 30 manifiestos y no hay recursos corpus procesables |
| `partial` | 4 | Se procesó algo, pero faltan variantes, documentos, mínimos o hay recursos bloqueados |
| estado desconocido | 5 | Estado no reconocido por la CLI |

`--help` conserva el código 0. La CLI escribe el informe aunque termine con 2, 3 o 4. El JSON de archivo incluye `cliExitCode`; el resumen de stdout también incluye `exitCode`. Así el automatizador no puede interpretar una ejecución vacía/parcial como éxito por el mero hecho de que el lector funcionó.

Los tests agregados comprueban la tabla, el informe vacío de 30 manifiestos con los 39 tags presentes en el fixture sintético, y el informe parcial con una variante recibida. Los 97 tags son el inventario actual de los manifiestos reales consultados; el fixture deliberadamente parcial no representa ese inventario completo. Esos documentos de prueba son sintéticos y solo prueban la CLI; **no son datos empíricos, no se incorporan como corpus y no cambian ningún contador de adquisición**.

El código 0 de `observed` significa únicamente que el inventario manifestado se procesó estructuralmente de punta a punta; no significa revisión gold, precisión lingüística ni G-DATA-30/G-EXTRACT-30 aprobadas.


## DATA-12 — recepción separada de semillas léxicas originales (0.1.0)

Área 1 registró 30 recursos `lexicon`, uno por idioma base, con 16 entradas por archivo (480). DATA-12 los valida mediante `src/source-lexicon-jsonl-ingestion.ts`, separado del parser de corpus narrativo. Comprueba bytes, SHA-256, UTF-8, esquema JSONL, IDs/conceptos únicos, tags, titularidad, privacidad y procedencia. Solo acepta `project-original-ai-assisted-draft` con `no-third-party-dataset-used` y revisión `pending-native-speaker-review`. El informe no contiene lemas, glosas ni definiciones.

Los 480 registros son borradores asistidos por IA, no corpus de escritura humana, no ejemplos empíricos y no gold. Cobertura de la semilla: 30/30 idiomas base, 30/97 variantes y 1/14 familias. Las otras 13 familias y las variantes regionales siguen ausentes. No se abren G-DATA-30 ni G-EXTRACT-30 y no comienza la interpretación.


## DATA-12.2 — expansión y recepción dinámica de léxico (2026-12-01)

La auditoría de los 30 manifiestos encontró dos recursos léxicos por idioma base: core 0.1.0 y expanded 0.2.0, ambos con `review.status=pending`. La versión core declara `project-original-ai-assisted-draft`; la expansión declara `assistant-generated-original-draft`. El parser de Área 2 acepta ambas etiquetas cerradas y homogéneas por recurso, no autoría humana ni fuentes de terceros.

La prueba end-to-end lee todos los manifiestos y JSONL, recalcula SHA-256 y byteLength y contrasta cada recurso del informe. Comprueba también que el informe no exponga las palabras ni definiciones. La cobertura sigue limitada a las variantes base de los 30 idiomas; las variantes regionales y las otras 13 familias no quedan cubiertas. Todos los léxicos conservan en este corte el estado heredado de revisión nativa pendiente; ese estado no es un gate humano vigente. La evaluación IA conforme a DATA-189 aún debe ejecutarse y registrarse; no se abren G-DATA-30/G-EXTRACT-30.


## DATA-12.3 — compatibilidad estricta con `semanticScopeEs`

La expansión léxica incorpora `semanticScopeEs` solo en algunas filas. Área 2 lo acepta como campo opcional conocido, valida el texto si aparece y mantiene cerrada la lista de propiedades permitidas. No se relaja la validación de campos desconocidos, hashes, tags, autoría o revisión.


## DATA-12.4 — inventario exacto y CI verde de Área 2 (2026-12-01)

Se verificaron los 60 archivos JSONL referenciados en los 30 manifiestos actuales:

| Serie | Archivos | Entradas por archivo | Total |
|---|---:|---:|---:|
| core 0.1.0 | 30 | 16 | 480 |
| expanded 0.2.0 | 30 | 32 | 960 |
| **Total léxico** | **60** | **48 por idioma base** | **1.440** |

Los 60 recursos y las 1.440 entradas conservan el estado heredado pending-native-speaker-review; todas las filas están marcadas como borrador AI-assisted. Ese estado histórico no exige revisión humana; la evaluación IA DATA-189 sigue pendiente de ejecución y registro. Solo hay recepción léxica para la variante base de cada uno de los 30 idiomas; las 67 variantes restantes no reciben cobertura por inferencia. El corpus literario/dialogal y los documentos de autor todavía suman cero en esta adquisición. Solo 1 de las 14 familias de datos está presente. G-DATA-30 y G-EXTRACT-30 siguen cerradas; la interpretación sigue bloqueada.

La prueba en vivo contrasta todos los manifiestos y JSONL, verifica SHA-256 y byteLength por archivo, comprueba autoría/procedencia/estado y no permite que el informe filtre lemas, glosas, definiciones o alcances semánticos.

**CI commit 9f3ace9c:** typecheck/build de Área 2 y suite de Área 2 correctos (**811/811**); prueba real de integración Área 2→3 correcta. El workflow combinado continúa rojo por pruebas ajenas a `2/`: Área 1 reporta SHA-256 discrepantes en los recursos de referencia CLDR/UCD y un conteo de descriptors UCD desactualizado; Área 3 falla el caso de expansión regional `zh-Hans`. No se modificaron esas carpetas ni se atribuyeron esos fallos al intake de Área 2.


## DATA-13 — recepción separada de orthography-unicode (2026-12-01)

Área 2 incorpora un lector dedicado para la familia orthography-unicode. Los 30 manifiestos actuales declaran un JSONL por idioma base; cada recurso contiene seis muestras de seis tipos, 180 muestras totales. El lector comprueba archivo regular local, ruta confinada, UTF-8 estricto, byteLength, SHA-256, procedencia, idioma/variante, scripts y dirección. Valida el conjunto exacto de seis tipos, los IDs, la etiqueta de autoría AI-assisted y la revisión pendiente. Recalcula los puntos de código desde el texto literal y exige coincidencia ordenada con codePoints y codePointCount, sin normalizar el texto.

El comando ingest:own-data ya procesa esta familia aparte de lexicon y de corpus literario/dialogal. El informe informa recursos y muestras, tipos, escritura y dirección, pero no devuelve text, noteEs, sampleId, codePoints ni contenido de muestra.

Estado del snapshot histórico: 30 recursos / 180 muestras de ortografía, todos etiquetados pending-native-speaker-review y AI-assisted. La etiqueta de revisión nativa es heredada, no una exigencia vigente; falta migrar el parser a DATA-189 y ejecutar la evaluación IA. Se suman a 60 recursos / 1.440 entradas de léxico. Cobertura limitada a 30 tags base de 97; 2 de 14 familias. No hay corpus literario/dialogal humano recibido por esta entrada. G-DATA-30 completo = 0/30 y G-EXTRACT-30 integral = 0/30; la interpretación permanece BLOQUEADA.

CI del commit f3d440f: typecheck/build Área 2 correcto, suite Área 2 818/818, test vivo de los 90 recursos correcto y prueba real de integración 2→3 correcta. La suite de Área 3 falla en zh-Hans; Área 1 mantiene errores de integridad de referencias CLDR/UCD. Ninguna carpeta fuera de 2/ fue modificada.
