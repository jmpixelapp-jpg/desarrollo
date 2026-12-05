# DATA-185 — adquisición licenciada para desarrollo lingüístico real

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** catálogo, adaptador, auditoría y pruebas implementados en rama; CI pendiente. La adquisición real se ejecuta en CI solo después de integrar en `main`, y de forma local con el comando documentado.  
**Autorización:** DATA-159, autorización expresa del propietario para usar materiales lingüísticos externos en el desarrollo, sujeta a los derechos de cada recurso.

## 1. Propósito y separación

DATA-185 crea una ruta distinta de DATA-163. DATA-163 sigue siendo exclusivamente test-only. DATA-185 obtiene material humano real externo con PD/CC0 comprobados para el desarrollo de componentes de Área 2: adquisición, Unicode, escritura, segmentación, extracción y diagnóstico de calidad.

El uso aprobado por este primer catálogo es `internal-component-development`. No habilita entrenamiento, fine-tuning, gold, runtime, producto ni redistribución. Los textos se almacenan localmente en `2/.private-development-corpus/`, ignorado por Git. No se suben textos, OCR, transcripciones ni hashes individuales al repositorio.

## 2. Fuentes habilitadas inicialmente

El allowlist contiene cinco registros de la colección `tideswellgroup/multilingual-classics-markdown`, todos fijados al commit `9b46e42725b2a7409d057eed93498682a3801099`. La ficha DATA-163/171/173 aporta la revisión de obra, edición, contribuciones y transcripción; DATA-185 autoriza expresamente el ámbito de desarrollo conforme a DATA-159.

| Idioma base | Obra / edición identificada | Riesgo de calidad conocido |
|---|---|---|
| es | *Tomóchic*, obra de 1893, edición de 1911 | OCR ruidoso; revisión de idioma dio `mixed` en pruebas previas |
| en | *Leaves of Grass*, primera edición de 1855 | Transcripción escaneada; no adjudicada como gold |
| fr | *Candide*, edición Beuchot de 1829 | Incluye prólogo/notas editoriales; contribución de Beuchot revisada por separado |
| pt | *Memorias Póstumas de Brás Cubas*, 1881 | Cambios estructurales de encabezados documentados |
| it | *I Canti*, edición Hoepli de 1920 | OCR con corrección conocida y notas de edición; Scherillo revisado como contribuyente |

La revisión de derechos se hace sobre Brasil, con la regla de vida + 70 años de la Lei 9.610/1998 art. 41, y comprueba obra, edición y transcripción CC0 por separado. El permiso del propietario no sustituye esas comprobaciones. La dedicación CC0 de la colección se aplica a su propia rendición Markdown; no se extiende por inferencia a la obra subyacente.

**Cobertura inicial real:** 5/30 idiomas base y 5/97 tags base. Los locales upstream `es-MX`, `en-US`, `fr-FR` y `pt-BR` no prueban ni acreditan los tags regionales del proyecto. Ninguna variante regional se infiere.

## 3. Implementación

- Catálogo cerrado: `data/development-corpus/verified-development-source-catalog.json`.
- Adquisidor/auditor: `scripts/acquire-authorized-development-corpus.mjs`.
- Pruebas: `tests/authorized-development-corpus.test.mjs`.
- Workspace ignorado: `.private-development-corpus/`.
- Comandos npm: `acquire:authorized-development-corpus` y `audit:authorized-development-corpus`.

El adaptador valida el ID del catálogo, repositorio y commit, ruta segura, idioma original/tag base, identidad bibliográfica, manifiesto upstream, frontmatter, evidencia CC0, revisión de derechos BR y contribuyentes adicionales. Fija las descargas a `raw.githubusercontent.com` y verifica que no se redirijan fuera de la ruta/commit aprobados. Calcula SHA-256 y bytes sobre el texto UTF-8 preparado.

La preparación del Markdown elimina frontmatter y markup limitado; no moderniza la ortografía ni traduce el cuerpo. Antes de guardar se exige un mínimo de 10.000 puntos de código y evidencia de la escritura esperada para el idioma. El archivo y el manifiesto privado se crean con permisos restrictivos y sin sobrescribir datos existentes.

Después de guardar, el mismo flujo reabre el archivo, verifica byteLength y SHA-256, segmenta por límites de grafema cuando supera 250.000 puntos y ejecuta `observeNarrativeSourceSurface` sobre todos los segmentos. El resumen registra puntos, unidades, chunks, estado `complete`, `languageFit`, advertencias, omisiones y conteos de escritura; no imprime el texto ni notas editoriales con fragmentos.

## 4. Uso local

Adquisición de las cinco fuentes fijadas en un workspace nuevo:

```bash
npm --prefix 2 run acquire:authorized-development-corpus -- --sources all
```

Para elegir fuentes concretas:

```bash
npm --prefix 2 run acquire:authorized-development-corpus -- --sources en-leaves-grass-1855-pd-cc0,fr-candide-beuchot-1829-pd-cc0
```

Auditar un workspace que ya existe, sin volver a descargar:

```bash
npm --prefix 2 run audit:authorized-development-corpus
```

El workspace predeterminado es `2/.private-development-corpus/`. Una adquisición no sobrescribe un workspace ocupado; para una nueva tanda se debe usar una ruta nueva o mover/eliminar conscientemente el workspace privado anterior. No subirlo a Git.

## 5. Resultados esperados y límites

Una adquisición correcta demuestra que una obra de la lista se descargó de un commit fijado, se guardó con trazabilidad, pasó la verificación de bytes y fue procesada por el observador. No demuestra calidad semántica, corrección narrativa, naturalidad nativa o cobertura de variante. Los textos mantienen su identidad de origen externo y no se convierten en escritos originales propios ni en gold.

Los cinco idiomas son un primer lote de desarrollo, no la finalización de DATA-30. El inventario candidato externo de 27 familias sigue siendo solo una cola de descubrimiento: cada candidato necesita revisión propia de obra, edición, traducción/transcripción, licencia, idioma original y finalidad. Los idiomas id, ro y da aún no tienen un registro aprobado en este lote.

## 6. Próximos pasos obligatorios

1. Ejecutar la suite y la CI de DATA-185; corregir cualquier regresión.
2. Ejecutar las cinco adquisiciones reales de CI tras integrar, inspeccionar los agregados `languageFit`, advertencias y omisiones por fuente.
3. Conservar los cinco documentos en el workspace local privado para trabajo continuado; no confundir el staging efímero de CI con persistencia local.
4. Investigar primero los informes `mixed` y OCR ruidoso; no declarar calidad nativa por un `complete` técnico.
5. Aprobar obras nuevas de otros idiomas, una a una, y ampliar el catálogo solo con evidencias por capa. Priorizar id, ro y da como idiomas actualmente sin candidato aprobado.
6. Diseñar una futura capa de atribución/ShareAlike para recursos CC BY y CC BY-SA; este adaptador actual solo admite el subconjunto PD/PD/CC0.
7. Mantener G-DATA-30 y G-EXTRACT-30 sin cambios hasta cumplir sus contratos de originalidad, revisión y tags exactos; no desbloquear COMPRENSIÓN-30 por corpus externo.

## 7. Workflow de validación

El workflow DATA-185 ejecuta pruebas sintéticas en PR. Solo al integrarse en `main` ejecuta la adquisición real de las cinco fuentes en un runner efímero, publica únicamente agregados y elimina el staging al finalizar. La persistencia para desarrollo continuo se realiza en el workspace local privado del usuario.

## 8. Primera adquisición real — ejecución #47476795846

**Resultado GitHub Actions:** `success` — [run #47476795846](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476795846). La ejecución compiló Área 2, pasó las seis regresiones DATA-185, pasó la suite completa de Área 2 y adquirió/auditó los cinco recursos desde el commit upstream fijado. Publicó solo el informe agregado y eliminó todo el workspace privado temporal del runner.

| ID / base | Locale upstream | Bytes | Puntos de código observados | Chunks | Ajuste de idioma | Advertencias | Omisiones |
|---|---|---:|---:|---:|---|---:|---:|
| Tomóchic / es | es-MX | 398.336 | 387.660 | 2 | mixed | 54 | 0 |
| Leaves of Grass / en | en-US | 169.479 | 169.137 | 1 | consistent | 26 | 0 |
| Candide / fr | fr-FR | 207.502 | 198.439 | 1 | consistent | 27 | 0 |
| Memorias Póstumas / pt | pt-BR | 371.322 | 364.716 | 2 | consistent | 52 | 0 |
| I Canti / it | it | 147.852 | 146.677 | 1 | mixed | 27 | 0 |

Agregado: **5 documentos**, **1.266.629 puntos de código**, **1.294.491 bytes**, **7 chunks**, **186 advertencias**, **0 omisiones**. Todos los documentos devolvieron `complete=true` y `sha256Verified=true`. Cobertura DATA-185 observada: **5/30 idiomas base y 5/97 tags**, no 30/30 ni 97/97.

### Interpretación de calidad

- Inglés, francés y portugués: `languageFit=consistent` en esta ejecución. Es una señal técnica del contraste de escritura/dirección, no una validación de idioma nativo, gramática o fidelidad de edición.
- Español (Tomóchic) e italiano (I Canti): `languageFit=mixed`. Requieren revisión antes de considerar sus señales lingüísticas utilizables. Tomóchic ya está catalogado como OCR de máquina con líneas divergentes conocidas (97% de acuerdo de dos motores en la fuente de procedencia); I Canti también tiene calidad OCR/transcripción con correcciones documentadas. No corregir automáticamente ni descartar escrituras mixtas como si fueran ruido.
- Las advertencias se mantienen como diagnóstico técnico agregado. No equivalen a errores confirmados ni a omisiones; cada fuente tuvo cero omisiones de procesamiento.
- `es-MX`, `en-US`, `fr-FR` y `pt-BR` son locales de las fuentes. No se transfieren como cobertura a variantes regionales del catálogo de proyecto. I Canti viene etiquetado en upstream como `it`.

### Persistencia y límites

La adquisición fue real, pero temporal: los cinco textos se descargaron, procesaron y auditaron en el runner efímero y se borraron al acabar. No existe todavía una copia persistente de desarrollo en una máquina del propietario y no se subió texto fuente al repositorio. La copia local puede generarse en un workspace privado nuevo con el comando de la sección 4.

**Próxima revisión:** el informe de ejecución no separaba `scriptFit` de `directionFit` ni contaba las unidades con letras de varias escrituras. DATA-186 agrega esos conteos agregados (solo escrituras/direcciones/unidades, nunca superficies ni excerpts) para diagnosticar `mixed` en la siguiente adquisición.

## 9. DATA-186 — diagnóstico de `mixed`

La segunda adquisición real [#47477182958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477182958) volvió a pasar todas las pruebas de Área 2, descargó y auditó las cinco fuentes fijadas y limpió el workspace efímero. El informe ahora diferencia escrituras y dirección:

- Tomóchic (es): `scriptFit=mixed`, `directionFit=mixed`; se observaron árabe (2 chunks) y hebreo (2 chunks), además de LTR (2) y RTL (2). Siete puntos árabes y tres hebreos en el escaneo agregado; cero unidades ortográficas con más de una escritura.
- I Canti (it): `scriptFit=mixed`, `directionFit=consistent`; griego y cirílico aparecieron cada uno en un chunk, con dirección LTR; 71 puntos griegos y dos cirílicos; cero unidades mixtas.
- En, fr y pt: ambos perfiles consistent; ninguna escritura inesperada ni unidad mixta.

La señal de español es compatible con OCR residual, pero no basta para corregirla automáticamente. Las secuencias griegas de I Canti podrían ser citas clásicas legítimas; los dos caracteres cirílicos deben cotejarse con la edición. El sistema no elimina, translitera ni sustituye caracteres para cambiar el estado de calidad.

Ficha técnica: [DATA-186 — diagnóstico de escritura y dirección sin revelar texto fuente](DATA_186_PRIVACY_SAFE_SOURCE_FIT_DIAGNOSTICS.md). Los nuevos campos agregan solo nombres de escrituras/direcciones y conteos, nunca excerpts ni superficies.


## 10. DATA-187 — redacción del informe público (5 de diciembre de 2026)

La revisión del CLI detectó que main() imprimía el array de auditoría completo. Aunque no contenía el cuerpo de las obras, sí incluía filas por fuente con sourceId, sourceLocale y otras métricas identificables. Esto contradecía el comentario del adaptador y la promesa del workflow de publicar exclusivamente agregados.

**Corrección implementada en la rama de seguimiento:**
- buildPrivacySafeAggregateSummary() transforma las auditorías detalladas en un único resumen agregado.
- La salida pública ya no contiene filas, IDs de fuente, títulos, autores, rutas, URL, hashes ni locales individuales.
- Conserva conteos totales de documentos, bytes, puntos de código, unidades, chunks, advertencias, omisiones, fuentes completas y verificaciones SHA-256.
- Conserva conteos agregados de estados de ajuste lingüístico, escritura, dirección y métricas por escritura/capa, sin asociarlos a una fuente concreta.
- El manifiesto y los resultados por fuente permanecen en el workspace privado para auditoría local.

**Regresión añadida:** authorized-development-corpus.test.mjs crea un workspace con fixtures sintéticos y prueba que el informe público reconcilia métricas agregadas y no contiene IDs, título, autor, ruta ni commit de cada fuente. No descarga ni introduce nuevo material externo.

**Estado de validación:** el commit anterior de DATA-185 completó el build y las pruebas específicas; la suite completa de Área 2 fue cancelada por concurrencia y la adquisición real se omitió en el evento pull_request. Este cambio requiere CI nueva sobre la rama de seguimiento. No eleva cobertura DATA-30 ni gates.

**Siguiente paso:** completar CI de la rama de seguimiento y, después de integrar DATA-185, ejecutar la adquisición privada autorizada en el entorno previsto y revisar las advertencias de escritura/dirección antes de ampliar las fuentes.


## 11. DATA-188 — lectura HTTP limitada por bytes durante la transferencia (5 de diciembre de 2026)

La revisión de adquisición encontró que el adaptador comprobaba el tamaño máximo **después** de ejecutar `response.arrayBuffer()`. Un proveedor o proxy que devolviera una respuesta mucho mayor que los límites configurados podía consumir memoria antes de que el código la rechazara.

**Cambio ejecutable:**
- `readResponseBodyBounded()` valida el límite y el encabezado `Content-Length` antes de leer.
- La respuesta se consume por bloques con `ReadableStream.getReader()`; el contador acumulado se comprueba antes de conservar cada bloque.
- Si el tamaño declarado o transferido supera el límite, el lector cancela el cuerpo y la adquisición falla.
- Se conservan los límites por tipo de recurso ya existentes: manifiesto, licencia y transcripción. El texto solo se decodifica como UTF-8 después de pasar el presupuesto de bytes.

**Pruebas añadidas:**
1. Rechazo anticipado por `Content-Length` excesivo y cancelación de la respuesta.
2. Rechazo de una respuesta fragmentada que supera el límite sin un `Content-Length` confiable.
3. Lectura correcta de bytes UTF-8 dentro del presupuesto.
4. Las pruebas de adquisición DATA-185 existentes siguen ejercitando el flujo completo usando respuestas controladas.

**Alcance:** no amplía el allowlist ni adquiere nuevos textos. Reduce el riesgo de memoria durante adquisiciones permitidas y mantiene privados los contenidos. Requiere CI específica y suite completa antes de aceptación.


## Evidencia de adquisición real DATA-185 — workflow #47477483147

La adquisición completa ejecutada en un runner efímero terminó **success**. El informe agregado de ejecución y la auditoría del mismo job acreditan:

| Métrica | Resultado |
|---|---:|
| Fuentes descargadas y auditadas | 5/5 |
| Idiomas base representados | 5/30 |
| Tags exactos representados | 5/97 |
| Documentos completos | 5/5 |
| Verificaciones SHA-256 | 5/5 |
| Bytes UTF-8 preparados | 1.294.491 |
| Puntos de código observados | 1.266.629 |
| Chunks observados | 7 |
| Advertencias de observación | 186 |
| Omisiones | 0 |

El workflow eliminó el workspace privado al finalizar. Las 186 advertencias requieren revisión; no se convierten en errores ni se eliminan para mejorar indicadores. Esta ejecución antecede a DATA-187, por lo que su salida por fuente no se debe repetir en nuevos resúmenes públicos; DATA-187 añade redacción agregada y pruebas de privacidad.

La cobertura continúa limitada a cinco fuentes de desarrollo interno, no a los 30 idiomas/97 tags completos. Ninguna de estas obras externas se clasifica como escrito propio DATA-30, corpus gold, validación nativa o entrada de producción.


## 12. DATA-189 — localización privada de escritura por línea

La adquisición nueva registra `resource.acquisitionTrace.sourceFitLineCandidates`: escritura Unicode inesperada, número total de puntos de código y líneas candidatas de base 1 en el Markdown bruto fijado, frontmatter incluido. Nunca conserva glifos, excerpts ni contenido de línea. El máximo es 256 líneas por escritura y la truncación queda explícita.

Este campo vive en manifiestos e índices privados. `buildPrivacySafeAggregateSummary()` no lo incluye en stdout ni en el resumen de Actions. Las auditorías de workspaces DATA-185 anteriores, creados antes de DATA-189, continúan siendo válidas aunque no tengan el campo.

La siguiente adquisición debe ejecutar el adaptador actualizado y usar las líneas obtenidas para cotejar Tomóchic e I Canti con sus facsímiles, sin corregir el origen hasta documentar evidencia editorial.


## 13. Validación DATA-189 — PR #357

El commit DATA-189 `1e1df4e2e193f0acd19d3a154007dbcaad945448` pasó el build y la suite completa de Área 2 en [#47478866184](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478866184). El workflow Área 2→3 [#47478866149](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478866149) también terminó success, incluyendo suites completas de Áreas 2/3 y pruebas reales de integración. La transversal [#47478866206](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478866206) falló exclusivamente en un test independiente de Área 1, con un `lemma` indefinido; los builds de las tres áreas y las suites de 2/3 pasaron. La adquisición real quedó skipped por el evento pull_request. Por tanto, el nuevo código de localización por línea está probado con fixtures y CI; sus líneas para los cinco textos todavía requieren una nueva ejecución privada.


## 14. DATA-189 — coordenadas reales de escritura inesperada

El escaneo puntual del 5 de diciembre volvió a leer los cinco archivos Markdown fijados en el commit upstream `9b46e42725b2a7409d057eed93498682a3801099`, sin conservar cuerpos ni excerpts. Tomóchic presenta candidatos árabes (7 puntos / 5 líneas), hebreos (3 / 2 líneas) y tailandés (1 / 1 línea); I Canti presenta griego (71 / 2 líneas) y cirílico (2 / 2 líneas). Los otros tres archivos no mostraron escrituras inesperadas dentro del catálogo de scripts conocido.

Las líneas exactas y el Git blob SHA-1 están en [DATA-186](DATA_186_PRIVACY_SAFE_SOURCE_FIT_DIAGNOSTICS.md) y en `data/development-corpus/source-fit-review-queue.json`. Son coordenadas del Markdown bruto, base 1, con frontmatter incluido; no son números de página/folio. El siguiente trabajo editorial es cotejar cada línea con el facsímil de 1911 o la edición Hoepli de 1920 y registrar una decisión por glifo antes de modificar cualquier transcripción.

## DATA-190 — reanudación de revisión sin nueva descarga

La auditoría local puede generar la cola de revisión derivada de sus diagnósticos privados: npm --prefix 2 run audit:authorized-development-corpus:review -- --workspace ./.private-development-corpus. La salida .source-fit-review-queue.json permanece dentro del workspace local ignorado por Git, con permisos 0600 y reemplazo atómico. La exportación no imprime metadatos de fuente en stdout, no copia texto, glifos ni excerpts y no corrige caracteres. Requiere que el workspace y sus documentos originales sigan disponibles y pasen la reauditoría SHA-256. Ver [DATA-190](DATA_190_PRIVATE_SOURCE_FIT_REVIEW_EXPORT.md).

