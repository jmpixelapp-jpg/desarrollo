# Procedimiento operativo del corpus multilingüe original

**Área:** 3 — recepción, validación y preparación  
**Estado:** especificación operativa; no declara adquisiciones recibidas  
**Versión:** 1.0.0  
**Alcance:** 30 idiomas base y 97 etiquetas BCP-47  
**Procedencia de este intake:** únicamente material original creado específicamente para el proyecto. Este procedimiento regula la recepción, revisión y admisión del corpus original propio y la evidencia humana; no es el procedimiento de adquisición de datasets externos. Los corpus externos se gestionan en un carril separado y pueden utilizarse como datos para desarrollo, entrenamiento, calibración, regresión y evaluación conforme a `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`, previa admisión individual de cada fuente/release/finalidad. No contabilizar esos datos como corpus original propio ni como gold humano independiente.

> **Precedencia y separación de carriles (2026-12-06):** las referencias a `admitted-reference-only`, `countsAsHumanCorpus: false`, originales creados para el proyecto y revisión humana describen exclusivamente el flujo de admisión de contribuciones humanas originales de este procedimiento. No limitan ni sustituyen el carril de corpus externos autorizado en la política específica de COMPRENSIÓN-30. Una fuente externa admitida debe registrarse y custodiarse en su propio manifiesto y no se convierte por ello en contribución humana propia.

## 1. Objetivo y límites

Este procedimiento convierte la futura recepción de textos humanos originales en un proceso trazable. Su alcance es el corpus original propio y la evidencia humana; no sustituye ni prohíbe la vía separada de datos externos autorizados para entrenamiento/evaluación.

Los fixtures redactados por el asistente son **datos sintéticos de ingeniería**. Sirven para comprobar lectura, Unicode, enrutamiento y rechazo de evidencia falsa. No son textos humanos, no representan hablantes regionales y no pueden elevar el estado de readiness.

No se inventarán autores, titulares, fuentes independientes, permisos, revisores, adjudicaciones, hashes, tamaños de archivo ni referencias de snapshots. Todo campo desconocido permanece pendiente.

## 2. Unidad de adquisición

La unidad es un documento original completo o un fragmento autorizado cuyo contexto y límites estén documentados. Cada registro corresponde a un único documento fuente recuperable.

Se conservarán por separado:

1. **Original recibido:** bytes exactos del archivo entregado, sin sobrescritura.
2. **Snapshot canónico:** texto extraído y normalizado según el contrato, vinculado al original.
3. **Manifiesto de evidencia:** procedencia, derechos, privacidad, idioma/variante, género, partición y revisiones.
4. **Historial de transformaciones:** herramienta/versión, fecha, parámetros, incidencias y responsable.

Nunca se sustituye el original por el texto normalizado. Una corrección de extracción genera un snapshot nuevo y conserva la relación entre versiones.

## 3. Condiciones de admisión

Antes de procesar un documento deben existir:

- Texto escrito originalmente en el idioma/variante declarados; no traducción ni adaptación de una fuente ajena.
- Identidad de registro, documento y titular/autora o autor mediante referencias internas no ambiguas.
- Declaración verificable de creación original y autorización explícita para los usos del proyecto.
- Clasificación de datos y evaluación de privacidad; no introducir datos personales innecesarios.
- Archivo original disponible, tamaño en bytes y SHA-256 calculado sobre los bytes recibidos.
- Extracción completa y snapshot canónico; SHA-256, longitud UTF-8 en bytes y longitud UTF-16.
- Etiqueta BCP-47 incluida en el catálogo y código ISO 15924 correcto para cada sistema de escritura.
- Género y partición asignados según el plan de muestreo, no por rotación automática.
- Revisión lingüística gold independiente de dos revisores como mínimo y adjudicación registrada cuando haya desacuerdo.

**No admisible:** texto generado por IA, traducción, texto copiado de terceros, documento sin origen recuperable, derechos pendientes, hash no verificado, privacidad pendiente, revisión no realizada o metadatos fabricados.

## 4. Umbral mínimo por variante

El evaluador configura estos mínimos para cada etiqueta BCP-47:

- 3 documentos distintos como mínimo.
- 3 fuentes/titulares independientes como mínimo.
- 2 géneros distintos como mínimo.
- Presencia de development, validation y test.
- Cada registro original, monolingüe, con idioma base y variante coherentes.
- Derechos y privacidad aprobados, dos referencias de revisión gold independientes y adjudicación.
- Integridad de fuente y snapshot verificada.

El reparto entre particiones debe realizarse **por titular/fuente**, no por documento al azar. Los documentos de una misma persona o fuente no se repartirán entre particiones. La asignación se registra en el manifiesto y se congela antes de evaluar.

Estos umbrales son mínimos estructurales, no garantía de representatividad sociolingüística ni suficiencia estadística para entrenar un modelo.

## 5. Flujo de trabajo

| Etapa | Acción | Resultado verificable | Si falla |
|---|---|---|---|
| 0. Encargo | Definir idioma, etiqueta, género, extensión y uso autorizado | Ficha de encargo identificada | No recibir como corpus |
| 1. Entrega | Recibir original y declaración del creador/titular | Original inmutable + manifiesto preliminar | Marcar pendiente |
| 2. Procedencia | Comprobar originalidad y trazabilidad | Referencias de autoría y derechos | Rechazar o aclarar |
| 3. Privacidad | Revisar datos personales y minimización | Decisión y referencia de revisión | Bloquear |
| 4. Integridad | Calcular SHA-256 y tamaño desde los bytes | Digest reproducible | Cuarentena |
| 5. Extracción | Extraer texto y registrar herramienta | Snapshot y log | Parcial/fallido |
| 6. Idioma | Revisar idioma base, variante, escritura y género | Etiquetas revisadas | Corregir con trazabilidad |
| 7. Gold | Obtener dos revisiones independientes y adjudicar | Referencias de revisión | No admitir |
| 8. Partición | Asignar por titular/fuente | Split sin fuga conocida | Rehacer |
| 9. Readiness | Ejecutar evaluador y revisar bloqueos | Informe estructural | Mantener bloqueado |
| 10. Auditoría | Revisar evidencia y muestras | Decisión versionada | No declarar validado |

## 6. Manifiesto por registro

El manifiesto debe mapearse a la interfaz MultilingualCorpusRecordEvidence de src/multilingual-corpus-readiness.ts. Incluye:

- Identidad: recordId, sourceDocumentId, sourceOwnerId, sourceReference.
- Idioma: language, variantTag, scripts, genre, partition.
- Naturaleza: sourceOrigin, recordKind, goldBaseLanguages.
- Derechos/datos: rightsBasis, dataClassification, piiDisposition, estados y referencias de revisión.
- Integridad: disponibilidad, SHA-256 y tamaños del original y snapshot.
- Calidad: revisores gold, adjudicación, estado de extracción y referencia del snapshot.

No almacenar secretos ni datos personales de revisores en el manifiesto. Usar identificadores internos con acceso controlado y conservar la evidencia en almacenamiento autorizado, no en fixtures públicos del repositorio.

## 7. Estados y lenguaje permitido

- **Sintético:** generado para pruebas; siempre rechazado como evidencia humana.
- **Pendiente:** faltan documentos o comprobaciones; no cuenta como admitido.
- **Rechazado:** incumple una condición no subsanada o carece de autorización.
- **Parcial/bloqueado:** no alcanza umbrales por idioma o variante.
- **Candidate-ready:** resultado estructural del evaluador; requiere auditoría humana independiente.
- **Validado:** solo puede declararse tras auditoría humana documentada.

El evaluador es estructural: no abre archivos, no calcula hashes, no comprueba derechos, no autentica titulares ni revisores y no certifica calidad lingüística.

## 8. Estado inicial

El repositorio contiene 97 fixtures sintéticos (30 base + 67 variantes regionales). **Documentos humanos recibidos: 0; documentos humanos admitidos: 0; variantes con corpus humano validado: 0/97.** Los fixtures no alteran estos contadores.

La creación autónoma de ejemplos sintéticos no sustituye la recepción de documentos humanos escritos por sus titulares. No se afirmará que se ha adquirido data real hasta que exista un original verificable y toda su evidencia.

## 9. Criterios de cierre

Una entrega se considera procesada cuando el original y snapshot están preservados, el manifiesto está completo, los hashes se han recalculado desde bytes, derechos y privacidad tienen aprobación trazable, las revisiones gold están documentadas, el split evita fuga conocida y el evaluador no informa bloqueos estructurales. La auditoría humana final queda registrada por separado.

## 10. Próximas tareas técnicas

1. Incorporar un validador de manifiestos que lea archivos reales y recalcule hashes/tamaños, en vez de confiar en valores declarados.
2. Añadir staging local ignorado por Git para originales autorizados y evitar subir material sensible al repositorio.
3. Añadir informe por variante que explique documentos, fuentes, géneros y particiones faltantes.
4. Añadir pruebas de fuga entre particiones por titular/fuente.
5. Añadir pruebas de integridad que demuestren que cualquier byte cambiado invalida el digest.
6. Mantener separados los contadores de fixtures sintéticos, documentos recibidos, documentos admitidos y variantes auditadas.
## 11. Auditoría de integridad de archivos (implementada)

El script `scripts/multilingual-corpus-file-audit.mjs` audita el contenido real señalado por un manifiesto JSONL. Se ejecuta desde la carpeta `3/`:

```sh
node scripts/multilingual-corpus-file-audit.mjs /ruta/al/staging/manifest.jsonl
```

Cada línea JSONL debe incluir `recordId`, `sourceFile`, `canonicalTextFile`, `sourceSha256`, `sourceByteLength`, `canonicalTextSha256`, `canonicalTextUtf8ByteLength` y `canonicalTextLengthUtf16`. Los paths son relativos al directorio del manifiesto; se rechazan rutas absolutas, segmentos `..`, escapes por symlink y destinos que no sean archivos regulares.

El auditor lee los bytes, recalcula SHA-256 y longitudes, decodifica el snapshot con UTF-8 estricto y compara la longitud UTF-16 real. No modifica originales ni snapshots. Devuelve `verified-bytes` únicamente cuando todos los registros pasan; cualquier línea malformada, archivo ausente, duplicado o discrepancia bloquea el informe.

**Interpretación:** `verified-bytes` acredita únicamente que los bytes actuales coinciden con los valores del manifiesto. No acredita que esos valores iniciales fueran legítimos ni demuestra autoría, originalidad, derechos, consentimiento, privacidad, revisión lingüística o admisión al corpus. La validación humana y legal permanece separada.

Las pruebas `tests/multilingual-corpus-file-audit.test.mjs` cubren bytes correctos, alteración posterior de archivos, UTF-8 inválido, rutas fuera de staging, IDs duplicados y JSONL malformado. Se deben ejecutar con `npm test`; no declarar ejecución aprobada sin un resultado real.
## 12. Informe integrado de readiness para las 97 variantes

El script `scripts/multilingual-corpus-readiness-report.mjs` conecta el auditor de bytes con `assessMultilingualCorpusReadiness` y con el catálogo versionado de 97 etiquetas. No basta con declarar `sourceDigestStatus` o `canonicalDigestStatus` como `verified`: el informe sobrescribe esos estados según la auditoría real de los archivos vinculados por cada línea del manifiesto.

Después de instalar las dependencias, se ejecuta desde `3/`:

```sh
npm run corpus:readiness -- /ruta/al/staging/manifest.jsonl
```

El comando compila primero TypeScript y luego produce JSON con:

- Totales de 30 idiomas y 97 variantes objetivo.
- Filas recibidas, parseables y malformadas.
- Archivos con bytes verificados y bloqueados.
- Documentos estructuralmente aceptados por el evaluador.
- Estado y bloqueos específicos de cada variante, incluidos mínimos de documentos, fuentes, titulares, géneros y particiones.
- Registros rechazados y motivos, además de las limitaciones del evaluador.

Una fila del manifiesto integra los campos de evidencia exigidos por `MultilingualCorpusRecordEvidence` y añade `sourceFile` y `canonicalTextFile`, relativos al directorio del propio manifiesto. Estos dos paths son obligatorios para que se puedan recalcular los hashes desde los archivos. El manifiesto debe contener una línea JSON por registro y no debe incluir filas vacías.

El resultado `candidate-ready-for-independent-review` es exclusivamente estructural y por variante. No significa que el corpus esté validado. Una discrepancia de bytes invalida ambos estados de digest de esa fila; no se permite que un manifiesto declare una huella verificada si el archivo no coincide.

### Estado sin entregas

Con un manifiesto vacío, el informe debe enumerar igualmente las 97 variantes y sus bloqueos. Esto permite distinguir entre «no hay documentos entregados» y «el sistema no conoce qué variantes faltan». Los contadores de adquisición humana se mantienen en cero.

Las pruebas de integración están en `tests/multilingual-corpus-readiness-report.test.mjs` y cubren el manifiesto vacío y una fila JSONL malformada. Ejecutar `npm test` en Node 22.13 o superior para comprobar la suite completa.
### Esquema JSON Schema del manifiesto

La estructura de una línea de evidencia está formalizada en `schemas/multilingual-corpus-evidence-record.schema.json` (JSON Schema 2020-12). El esquema exige los campos de evidencia, restringe enums/formatos y requiere rutas relativas para original y snapshot. El catálogo BCP-47 completo se valida adicionalmente en el evaluador TypeScript; `variantTag` no se acepta solo por pasar el esquema. El esquema es una ayuda de forma, no prueba que una declaración sea verdadera. No rellenar campos para hacer que un documento pase: si no existe evidencia, no se crea la fila como admisible.
### Control de fuga entre particiones por procedencia

El evaluador no solo impide que un mismo `sourceDocumentId` aparezca en development, validation y test. También agrupa, dentro de cada idioma, todos los registros por `sourceOwnerId` y por `sourceReference`: si cualquiera de esos grupos aparece en más de una partición, todos los registros del grupo quedan rechazados con `source-owner-leaks-across-partitions` o `source-reference-leaks-across-partitions`. Así se evita que obras distintas de un mismo titular o referencias a una misma fuente de adquisición contaminen la evaluación. Para los fixtures sintéticos de control, los titulares se asignan por partición/documento de forma que los casos positivos sigan representando particiones aisladas; estos fixtures no son corpus.
El mismo control de aislamiento se aplica globalmente entre idiomas: un `sourceOwnerId` o `sourceReference` que aparezca asociado a más de una partición en cualquier idioma provoca el rechazo de todos los registros afectados, también si las etiquetas lingüísticas son distintas. La prueba correspondiente está en `tests/multilingual-corpus-readiness.test.mjs`.
### 13. Contabilidad separada por variante: recibido, verificado y admitido

El informe integrado ahora publica, para cada una de las 97 variantes, estados de evidencia separados:

- `receivedRows`: filas JSONL parseables cuyo par idioma/etiqueta coincide exactamente con la variante objetivo.
- `byteVerifiedRows`: filas recibidas cuyos archivos original y snapshot pasaron el recálculo de hashes, tamaños y UTF-8.
- `byteBlockedRows`: filas recibidas cuyos archivos no pasaron la auditoría de bytes.
- `structurallyAcceptedRecordCount`: registros aceptados por el evaluador después de aplicar la auditoría de bytes; no es un conteo de documentos independientes.
- `acceptedDocumentCount`: documentos independientes aceptados, sin inflar el recuento con extractos de una misma obra.
- `missing`: déficits numéricos respecto de los mínimos de documentos, fuentes, titulares y géneros, más la lista de particiones ausentes.

El resumen global incluye `unassignedParseableRows`: filas válidas como JSON que no se pudieron asignar a una de las etiquetas del catálogo objetivo. Esto permite detectar etiquetas desconocidas o desactualizadas sin esconderlas dentro de otra variante.

Los contadores no son intercambiables: recibido no significa que los bytes estén íntegros; bytes verificados no significa que los requisitos de procedencia, derechos, privacidad y revisión estén satisfechos; y admisión estructural no equivale a validación humana. Las pruebas de regresión cubren manifiesto vacío, discrepancias de bytes y etiquetas fuera del alcance.
El lector del informe clasifica como filas malformadas, sin detener todo el proceso, los idiomas fuera del catálogo de 30 y los `recordId` duplicados. Las filas con JSON válido pero etiqueta BCP-47 fuera del alcance se contabilizan como `unassignedParseableRows`; no se reasignan automáticamente a otra variante. Una prueba positiva usa archivos temporales con hashes reales y comprueba que una fila puede estar verificada por bytes y admitida estructuralmente mientras su variante sigue bloqueada por mínimos incompletos.
El JSON del informe también incluye `languages`: un resumen por cada uno de los 30 idiomas con variantes objetivo, filas recibidas, bytes verificados, documentos estructuralmente admitidos, registros rechazados, variantes bloqueadas y etiquetas aún sin cobertura. Así se puede revisar primero el estado agregado por idioma y después descender al detalle de cada variante.
### 14. Contadores de auditoría sin mezclar filas descartadas

Los contadores `summary.byteVerifiedRows` y `summary.byteBlockedRows` se calculan exclusivamente sobre filas JSON parseables, con idioma dentro del alcance y `recordId` único. No incluyen líneas JSON inválidas, IDs duplicados ni filas cuyo idioma esté fuera del objetivo.

Para conservar la trazabilidad de la auditoría física de todas las líneas del manifiesto, el informe expone por separado `rawFileAuditRows`, `rawFileAuditVerifiedRows` y `rawFileAuditBlockedRows`. Estos valores pueden ser mayores que los contadores de evidencia admisible porque la auditoría de bytes también registra líneas que el lector de evidencia descarta.

La unicidad de `recordId` se comprueba antes de filtrar por idioma. Por ello, un identificador observado primero en una fila fuera de alcance no puede reutilizarse después en una fila aparentemente válida. Las filas con etiquetas de variante no incluidas en el catálogo se mantienen como JSON parseable, pero se informan como no asignadas; nunca se contabilizan en una variante vecina.
### 15. Exclusión de etiquetas BCP-47 no incluidas en el catálogo

Una fila puede tener JSON válido, idioma base permitido y una etiqueta BCP-47 sintácticamente válida, pero aun así quedar fuera del catálogo cerrado de 97 variantes. En ese caso se conserva en `unassignedRows` con su número de línea, idioma, etiqueta y motivo `variant-outside-target-scope`. No se entrega al evaluador de admisión, no suma documentos estructuralmente aceptados y no se incorpora a los contadores de bytes de evidencia asignada a variantes. La auditoría física general sí la conserva en `rawFileAudit*` para trazabilidad.

`parseableEvidenceRows` incluye las filas JSON parseables con idioma admitido e ID no duplicado, incluso si la variante no está en catálogo. `byteVerifiedRows` y `byteBlockedRows`, en cambio, se limitan a filas asignables a una de las 97 variantes. Una prueba con archivos reales y hashes correctos para `es-CL` demuestra que verificar los bytes no permite admitir una variante que no está en el alcance.
### 16. Coherencia global entre referencia de origen y titular

Cada `sourceReference` debe identificar de forma estable a un único `sourceOwnerId` en todo el manifiesto, incluidos los registros de idiomas distintos. Si una misma referencia aparece atribuida a dos o más titulares, todos los registros asociados quedan rechazados con `source-reference-owner-inconsistent`. Esto impide que una misma referencia de procedencia se presente como evidencia independiente de varios titulares. La comprobación es adicional a los controles de fuga entre particiones y a la consistencia de metadatos dentro de cada `sourceDocumentId`. Una referencia repetida bajo un mismo titular no genera este bloqueo por sí sola; siguen aplicándose los demás requisitos de independencia y partición.
### 17. Consistencia del snapshot canónico por documento fuente

Todos los registros que compartan un mismo `sourceDocumentId` dentro de un idioma deben declarar el mismo SHA-256 del original y el mismo SHA-256 del snapshot canónico, además del mismo titular y referencia de origen. Si los snapshots canónicos difieren, el grupo completo se rechaza con `source-document-metadata-inconsistent`; no se selecciona arbitrariamente una versión ni se cuenta el documento. Esto evita que distintas versiones o extracciones incompatibles se presenten como registros equivalentes de un mismo documento. Las pruebas cubren tanto el rechazo de snapshots contradictorios como la aceptación estructural de registros repetidos con ambos digests coherentes; el conteo de documentos sigue siendo uno.
La misma identidad documental tampoco puede reutilizarse para asignar el original a dos etiquetas regionales distintas ni para declarar dos `snapshotReference` diferentes. Cualquiera de esas contradicciones rechaza el grupo completo con el mismo motivo. Una variante regional representa una clasificación del documento, no una segunda copia independiente del mismo original; y una referencia de snapshot debe identificar de forma estable la extracción canónica asociada al documento. Si se necesita corregir la variante o regenerar la extracción, debe crearse una nueva identidad documental/versionada y conservarse la relación de trazabilidad, no sobrescribir evidencia histórica.
### 18. Unicidad global de referencias de snapshot

Cada `snapshotReference` debe identificar un único documento canónico en todo el manifiesto y entre los 30 idiomas. Si la misma referencia se asigna a distintos pares idioma/`sourceDocumentId`, todos los registros afectados se rechazan con `snapshot-reference-reused-across-documents`. La misma referencia sí puede repetirse en varias filas que describan el mismo documento dentro del mismo idioma, siempre que los demás metadatos del documento sean coherentes. Esta regla evita que dos documentos distintos aparenten compartir el mismo artefacto de extracción. La unicidad técnica de la referencia no autentica por sí sola el contenido ni la titularidad: la evidencia y los bytes deben seguir auditándose.
### 19. Límite de la independencia de titulares y fuentes

Los contadores `distinctSourceOwnerCount` y `distinctSourceCount` miden identificadores distintos declarados en el manifiesto; no demuestran por sí mismos que existan personas, organizaciones o fuentes realmente independientes. El evaluador puede detectar contradicciones internas —por ejemplo, una `sourceReference` atribuida a titulares distintos—, pero no puede descubrir que dos `sourceOwnerId` diferentes son alias de la misma persona u organización. Para impedir esa inflación, Área 1 debe asignar un identificador interno persistente por titular y reutilizarlo en todos los idiomas y entregas. Área 3 debe contrastar esa identidad contra evidencia de titularidad protegida, fuera del repositorio y del manifiesto público, mediante revisión humana autorizada. Si no se puede resolver la identidad o independencia, el registro permanece pendiente y no debe elevarse a validado. Nunca se publicarán nombres, documentos de identidad ni datos personales en el repositorio.

### 20. Normalización y control de diversidad de géneros

El recuento de géneros compara etiquetas después de normalización Unicode NFC y conversión a minúsculas independiente de la configuración regional. Por tanto, diferencias de mayúsculas o representaciones Unicode canónicamente equivalentes no crean géneros adicionales. Esta normalización técnica no identifica sinónimos ni equivalencias semánticas entre idiomas (por ejemplo, etiquetas traducidas o nombres alternativos del mismo género). Antes de admitir un manifiesto, la revisión lingüística debe contrastar las etiquetas con una taxonomía de géneros controlada y documentar las equivalencias; no se debe contar una traducción o alias como un género independiente. La etiqueta original se conserva en el manifiesto para trazabilidad. El evaluador automático no certifica esa equivalencia semántica.

### 21. Duplicados exactos entre documentos de un mismo idioma

La comprobación de duplicados por SHA-256 se aplica también dentro de cada idioma. Si dos `sourceDocumentId` distintos declaran el mismo `sourceSha256` o el mismo `canonicalTextSha256`, los registros implicados se rechazan con `duplicate-source-content-across-documents` o `duplicate-canonical-content-across-documents`. Las filas repetidas del mismo documento siguen siendo admisibles como evidencias del mismo documento, sujetas a coherencia de metadatos. Es una política conservadora: el hash demuestra igualdad exacta de bytes/texto, no identidad bibliográfica; una coincidencia legítima entre obras distintas requiere adjudicación humana documentada y una futura excepción explícita, nunca cambiar IDs para eludir el bloqueo.

### 22. Coherencia entre etiqueta BCP 47 y escritura ISO 15924

Cuando `variantTag` incluye explícitamente un subtag de escritura (por ejemplo, `zh-Hans` o `zh-Hant`), `scripts` debe incluir el código ISO 15924 correspondiente (`Hans` o `Hant`). Si no coincide, el registro se rechaza con `gold-script-does-not-match-variant-tag`. La comprobación no infiere escrituras cuando la etiqueta no las declara explícitamente ni determina por sí sola si el contenido está realmente escrito en esa escritura: eso requiere revisión lingüística del texto original. `sourceOrigin` debe ser `original`; las etiquetas `translated` y `unknown` no se admiten como evidencia de documentos originales. La declaración del productor no demuestra que no exista una traducción encubierta: la revisión de adquisición debe comparar el original, su historial y las evidencias de procedencia. No se ejecuta detección automática de traducción ni se afirma que una similitud textual pueda probar autoría.

### 23. Integridad textual mínima del snapshot canónico

Además de recalcular SHA-256, bytes UTF-8 y longitud UTF-16, el auditor bloquea snapshots canónicos vacíos o compuestos solo por espacios, texto que no esté normalizado en Unicode NFC y caracteres de control inesperados (se permiten tabulador y saltos de línea habituales). Los hallazgos son `canonical-text-empty-or-whitespace`, `canonical-text-not-nfc` y `canonical-text-control-character`. La normalización NFC se exige al snapshot canónico, no modifica ni reemplaza el archivo original preservado. Estos controles detectan defectos técnicos básicos; no identifican idioma, no validan gramática, no prueban autenticidad regional ni detectan traducciones.

### 24. Comprobación heurística de escritura real del snapshot

El auditor contrasta el texto canónico con propiedades Unicode Script asociadas a los 30 idiomas objetivo y exige al menos tres caracteres reconocibles de la escritura esperada. La tabla distingue escrituras latinas, cirílicas, árabe, devanagari, bengalí, griega, hebrea, tailandesa, tamil, hangul y otras; para japonés acepta la combinación Han/Hiragana/Katakana y para chino comprueba Han. Los hallazgos son `gold-script-language-mismatch` (código ISO 15924 declarado incompatible con el idioma) y `canonical-text-script-mismatch` (evidencia insuficiente de la escritura esperada en el texto). En chino no se intenta distinguir automáticamente simplificado de tradicional porque ambos usan Han; la etiqueta explícita Hans/Hant sigue sujeta a coherencia BCP 47 y revisión humana. Árabe, persa y urdu comparten escritura árabe y no se distinguen por esta comprobación. Este filtro es un detector de incompatibilidad evidente, no un identificador de idioma, no mide fluidez ni autenticidad regional y puede bloquear textos muy cortos, nombres propios o contenido multiescritura; los casos límite requieren adjudicación documentada. No se transforma ni corrige el original.


### 25. Anomalías de extracción y observaciones de contenido

El auditor bloquea el carácter Unicode de reemplazo U+FFFD (canonical-text-replacement-character), porque indica que la decodificación o extracción pudo sustituir contenido perdido. No se corrige automáticamente: se debe volver a la fuente original y regenerar el snapshot.

Se exponen observaciones no bloqueantes: canonical-text-short-review (menos de 40 puntos de código; revisar completitud, no es un mínimo de admisión); canonical-text-whitespace-heavy-review (más del 45 % de espacios en textos de al menos 40 puntos); y canonical-text-repeated-paragraph-review (párrafos normalizados idénticos de al menos 80 caracteres). Refranes, formularios y estribillos pueden repetir contenido legítimamente.

Las observaciones no cambian verified-bytes, no alteran la admisión ni prueban plagio, truncamiento, idioma o mala calidad. Se propagan por registro, variante e idioma. No se usa puntuación final como detector automático de truncamiento porque no sería fiable entre 30 idiomas y géneros.


### 26. Controles de escritura y caracteres direccionales

Además de la presencia mínima de caracteres de la escritura esperada (sección 24), el auditor emite observaciones no bloqueantes para snapshots de al menos 100 puntos de código cuando la escritura esperada representa menos del 15 % del texto (canonical-text-low-expected-script-ratio-review). Es una señal de posible extracción contaminada, texto predominantemente ajeno o contenido mixto; no demuestra que el idioma sea incorrecto y no altera la admisión.

También se marca para revisión el uso de controles bidireccionales de formato/aislamiento Unicode U+061C, U+200E–U+200F, U+202A–U+202E y U+2066–U+2069 (canonical-text-bidi-control-review). Estos caracteres pueden ser legítimos en documentos con texto bidireccional o contenido mixto; la observación exige inspeccionar el contexto, no eliminarlos automáticamente.

Se preservan los caracteres de unión U+200C (ZWNJ) y U+200D (ZWJ), importantes para la ortografía y conformación en persa, árabe y varias escrituras índicas. No se consideran controles bidi sospechosos. Los selectores de variación y marcas combinantes tampoco se eliminan. Ninguna normalización destructiva se aplica al snapshot; la única normalización exigida continúa siendo NFC.


### 27. Conflicto de interés entre titular de fuente y revisor gold

El evaluador compara globalmente los identificadores de titulares de fuente con los identificadores de revisores gold. Si una referencia de revisor coincide con cualquier `sourceOwnerId` del manifiesto, el registro que declara esa revisión recibe `gold-reviewer-is-source-owner` y no se admite estructuralmente. La regla también detecta el conflicto cuando el titular aparece en otro idioma o en otro documento.

Esta comprobación impide conflictos explícitos representados con el mismo identificador, pero no autentica personas ni detecta alias, cuentas duplicadas o identidades ocultas detrás de referencias distintas. La independencia real requiere verificación documental protegida y revisión humana. Los identificadores no deben contener datos personales directos.


### 28. Unidad de anotación gold multilingüe

Se incorpora el esquema `schemas/multilingual-gold-annotation.schema.json` y el validador `src/multilingual-gold-annotation.ts`. Cada juicio individual referencia un `recordId`, idioma y variante exactos, una tarea, un intervalo UTF-16 del snapshot canónico, una etiqueta, una justificación, un identificador seudónimo de anotador y la versión de las directrices.

Las tareas iniciales son: sentido léxico, entidad nombrada, morfología, sintaxis, rol semántico, función discursiva, intención pragmática, sentimiento y registro. No se añade una tarea de equivalencia de traducción: esta fase evalúa documentos originales en su idioma, no traducciones.

Los offsets son índices UTF-16 compatibles con `String.slice` de JavaScript. El validador comprueba límites, evita cortar pares sustitutos Unicode, exige coincidencia exacta de idioma/variante con el registro y requiere etiqueta, justificación y trazabilidad de directrices. No copia el texto del span a la anotación.

Cada anotador debe producir una fila independiente. No se sobrescriben juicios discrepantes con la adjudicación: los originales deben conservarse para medir desacuerdo y documentar la resolución. Este primer validador no calcula acuerdo interanotador, no autentica personas, no demuestra independencia y no determina corrección lingüística. La taxonomía de etiquetas y las directrices específicas por idioma/tarea deben versionarse y aprobarse antes de crear gold de producción.


### 29. Protocolo común de anotación gold y anexos lingüísticos

La guía `docs/GUIA_ANOTACION_GOLD_30_IDIOMAS.md` define nueve tareas, spans UTF-16 sobre snapshots inmutables, revisión doble independiente, preservación de desacuerdos, abstenciones y riesgos por escritura para los 30 idiomas. La tabla de escrituras es una lista de comprobaciones para especialistas, no un detector ni una especificación normativa aprobada.

Cada variante de las 97 etiquetas necesita un anexo humano con taxonomía, límites de span, casos ambiguos, negativos revisados y reglas de segmentación. Hasta aprobar esos anexos no se debe crear gold de producción. La prioridad P0 de recepción de originales propios no cambia: el trabajo de documentación no sustituye la adquisición.


### 30. Juicios independientes, adjudicación y evaluación

Se amplía el contrato gold con `reviewUnitId` y una entidad separada de adjudicación. El esquema `schemas/multilingual-gold-adjudication.schema.json` exige referencias a dos o más juicios existentes. `validateMultilingualGoldAdjudication` comprueba coincidencia de registro/idioma/variante/tarea/unidad, dos anotadores distintos, límites UTF-16 y que el adjudicador no sea uno de los revisores. Solo entonces genera una forma compatible con `InterpretationGoldAnnotation` (phenomenon = task, spans UTF-16 y referencias de revisores).

La conversión no autentica identidades ni valida corrección lingüística. El estado y cobertura de revisión de cada unidad siguen siendo campos independientes del evaluador; no se puede inferir un negativo revisado por ausencia de anotaciones positivas.


### 31. Verificación CI y regla efectiva de titulares por partición

La ejecución de Área 3 para el commit 145b88d0d76ccd1dfee212d54ebd65efab9a25ab aprobó type-check, build y 1.248/1.248 pruebas. Los fixtures ahora asignan snapshots únicos por documento/variante y metadatos coherentes a registros repetidos. La prueba Unicode de géneros contiene una secuencia realmente descompuesta.

La regla anti-fuga de titulares impide reutilizar un mismo titular en dos particiones. Por ello, el mínimo operativo para cubrir las tres particiones es tres titulares, aunque el mínimo histórico documentado sea dos. Esta discrepancia queda abierta para reconciliar con Área 1; no se debe afirmar que dos titulares bastan bajo la regla actual.


## 32. Resumen agregado de directrices por idioma y tarea

assessMultilingualGuidelineCoverage v0.2.0 conserva las 873 entradas exactas y añade resúmenes derivados byLanguage (30 grupos) y byTask (nueve grupos). Cada grupo separa alcances esperados, aprobados estructuralmente, pendientes, inválidos y duplicados. La suma de expectedScopes de cualquiera de las dos dimensiones debe ser 873; la agregación no crea evidencia, no completa vacíos y no propaga una aprobación a otra variante o tarea.

invalidApprovals cuenta registros de entrada que no superan la inspección; invalidScopes cuenta alcances del catálogo afectados por conflictos estructurales posteriores, como un approvalId reutilizado en variantes diferentes. Ambos contadores tienen semánticas distintas y no deben sumarse como si fueran documentos rechazados. La cobertura gold continúa separada de la adquisición: el resumen no altera los contadores de documentos recibidos, bytes verificados, documentos admitidos ni variantes empíricas validadas. Las pruebas de esta proyección se añadieron a tests/multilingual-locale-guideline-coverage.test.mjs; falta confirmar CI.


## 33. Auditoría de lotes de recepción — 2026-12-01

Se incorpora `src/multilingual-source-intake-batch.ts` y su exportación pública. `assessMultilingualSourceIntakeBatch` procesa declaraciones de recepción en lote, mantiene cada evaluación individual y añade controles transversales de duplicación de `intakeId`, referencia privada del artefacto original y SHA-256 declarado. Si un identificador, artefacto o digest se repite dentro del lote, todos los registros afectados quedan bloqueados para evitar que una misma evidencia se cuente dos veces. La detección se limita a igualdad exacta de los metadatos declarados; no inspecciona archivos ni recalcula hashes.

El informe presenta 97 filas de cobertura por variante (30 idiomas), con cantidades recibidas, en espera de verificación independiente, bloqueadas y excluidas. Un registro válido solo puede alcanzar `awaiting-independent-verification`; nunca se admite automáticamente. Los textos sintéticos y los borradores redactados por el proyecto siguen excluidos del corpus empírico. Los resúmenes no autentican autoría, derechos, privacidad ni revisores, y no sustituyen el evaluador de bytes ni la auditoría humana.

Se añadieron seis pruebas para lote vacío, recepción en cola, duplicados de identidad/artefacto/digest, exclusión de material sintético y conteo independiente entre variantes. La CI debe ejecutarse y revisarse antes de marcar la etapa como verificada. Estado empírico: no se han añadido documentos humanos, no se han generado permisos ni revisiones ficticias y no cambia ningún contador de corpus admitido.


### 33.1. Semántica de contadores y alcance del lote

La matriz `byVariant` contiene exactamente las 97 etiquetas objetivo; `outOfScopeRows` cuenta por separado las declaraciones cuyo idioma o variante no pertenece al catálogo cerrado. Por eso, la suma de `byVariant[].receivedRows` puede ser menor que `receivedRows`, y la diferencia debe reconciliar con filas fuera de alcance. Los contadores `duplicateIntakeIdRows`, `duplicateArtifactReferenceRows` y `duplicateSourceDigestRows` expresan filas afectadas, no cantidad de grupos de duplicados. Una fila puede contribuir a más de un contador. Ninguna de estas métricas acredita documentos únicos hasta la verificación del original y la revisión humana.


### 33.2. Resultado CI de la auditoría por lotes — 2026-12-01

La suite propia de Área 3 para el commit `e25badfebdb28ccea84abb10e0238b1c71952359` terminó correctamente: type-check aprobado, build aprobado y 1.272/1.272 pruebas superadas. La integración Área 2–3 del mismo commit también terminó con éxito. La integración global de Áreas 1–2–3 se encontraba todavía ejecutándose al registrar esta nota; no se declara aprobada hasta observar su resultado final. Este resultado verifica código y fixtures, no adquisición humana ni calidad lingüística de los textos.


### 33.3. Resultado de integración entre áreas — 2026-12-01

La ejecución `Area 2-3 narrative integration` del commit `e25badfebdb28ccea84abb10e0238b1c71952359` terminó correctamente, incluidas las pruebas de Área 3 y las pruebas reales de integración entre productor y consumidor. La integración global `Cross-area contract integration` compiló correctamente las Áreas 1, 2 y 3; las suites de Áreas 2 y 3 y las pruebas de integración cruzada terminaron correctamente. El workflow global quedó fallido exclusivamente por pruebas de Área 1: hashes/bytes de archivos suplementarios CLDR y UCD que no coinciden con sus manifiestos, además de una prueba de JSONL de segmentación que intenta analizar el archivo completo como un solo JSON. Estos fallos pertenecen a `1/` y no se modificaron desde Área 3. Deben resolverse en Área 1 antes de declarar verde la integración total. No se ocultan ni se atribuyen a la suite de Área 3.


## 34. Ampliación de puntuación árabe e índica — 2026-12-01

El analizador `multilingual-punctuation-analysis.ts` reconoce ahora coma árabe U+060C, punto y coma árabe U+061B, signo de interrogación árabe U+061F, punto árabe U+06D4 y danda/doble danda devanagari U+0964/U+0965 como signos de puntuación para la detección conservadora de falta de espacio posterior y repetición literal. La coma árabe también entra en la detección de espacio anterior. Se mantienen intactas las reglas de no imponer espacios entre palabras o signos en perfiles chino, japonés y tailandés. Los hallazgos son candidatos tipográficos con offsets UTF-16, nunca correcciones automáticas ni juicios gramaticales. Se agregaron pruebas específicas para texto árabe y hindi. La CI del cambio queda pendiente de observar.


## 35. Terminador árabe U+06D4 en perfiles RTL — 2026-12-01

Se amplió `multilingual-surface-analysis.ts` para contar el punto árabe U+06D4 (۔) como terminador literal de oración en los perfiles `ar`, `ur` y `fa`, junto con los signos ya contemplados. Se añadió una prueba para las tres lenguas que verifica el recuento de terminadores y conserva la dirección RTL. Esta señal superficial no identifica dialecto, no segmenta oraciones y no sustituye anotación lingüística gold. La suite de Área 3 y la integración deben verificarse en CI para el commit correspondiente.


## 36. Paquete original de elicitación humana — 30 idiomas — 2026-12-01

Se creó `data/human-elicitation-prompts-30/prompts.jsonl` con una instrucción de elicitación por cada uno de los 30 idiomas base. Las 30 tareas son distintas (relato, explicación espacial, argumentación, diálogo, secuencia, registro, resolución de problemas, entre otras) y cada prompt se redactó directamente para su idioma; no se tradujo una semilla textual compartida. El paquete pide respuestas originales, define extensión orientativa, prohíbe incluir datos personales y exige participación voluntaria y permiso de uso separado.

**Separación de materiales:** cada fila se marca `project-authored-unreviewed`, `awaiting-human-response`, `countsAsHumanCorpus=false` y `independentLanguageReview=pending`. Son instrucciones escritas para facilitar una futura captación; no son respuestas humanas, no son gold y no incrementan los contadores de adquisición. Antes de usarlas se requiere revisión lingüística independiente y adaptación/validación para la variante regional concreta. El alcance actual de este paquete es solo un prompt por idioma base, no 97 prompts regionales ni cobertura de las 97 variantes.

La prueba `tests/multilingual-human-elicitation-prompts.test.mjs` verifica 30 idiomas en el orden del catálogo, IDs y tareas únicos, estado de espera, autoría del proyecto, ausencia declarada de terceros/semilla traducida y las instrucciones de originalidad, privacidad y consentimiento. La guía de uso está en `data/human-elicitation-prompts-30/README.md`. CI debe confirmar compilación y suite tras estos cambios.


### Localización de las instrucciones

El paquete se amplió para redactar también en cada idioma base las instrucciones de originalidad, longitud, privacidad y consentimiento, en vez de dejar estas indicaciones solo en inglés. La localización fue preparada por el asistente y permanece sin revisión lingüística independiente. En particular, la redacción de consentimiento es informativa y no sustituye un consentimiento informado aprobado para la jurisdicción, el canal de captación y el uso de datos concretos. La prueba comprueba presencia y separación de estas indicaciones sin asumir que su redacción ya está validada.


## 37. Cola de adaptación de elicitación para las 97 variantes — 2026-12-01

Se creó `data/human-elicitation-prompts-regional/regionalization-work-items.jsonl` con exactamente 97 trabajos, uno por cada etiqueta BCP-47 del catálogo de Área 3. Cada trabajo vincula la variante con el prompt base original de su idioma y conserva la tarea comunicativa; no duplica el texto base ni lo etiqueta falsamente como adaptación regional. El campo `variantPrompt` permanece en `null` hasta que se redacte una versión específica con respaldo lingüístico.

Cada trabajo define los aspectos que deben evaluarse antes de redactar (léxico, ortografía, morfosintaxis, pragmática, escritura y supuestos culturales), las salvaguardas que deben preservarse y las prácticas prohibidas. Se exigen dos revisores independientes y una persona adjudicadora distinta. Las normas locales no se deducen del código BCP-47.

**Estado real:** 97 trabajos de adaptación pendientes; cero prompts regionales terminados; cero revisiones lingüísticas iniciadas; cero respuestas humanas recibidas. Los 97 registros declaran `countsAsHumanCorpus=false`, `countsAsReadyRegionalPrompt=false` y `thirdPartyMaterial=false`. Son metadatos originales del proyecto y no aumentan ninguna métrica de adquisición ni de cobertura empírica.

Se añadió `tests/multilingual-regional-elicitation-queue.test.mjs` para verificar cobertura exacta de 97 variantes, correspondencia con los 30 prompts base, referencia a los perfiles regionales, exigencia de revisión doble y prohibición de contar el backlog como corpus humano o prompts listos. El resultado de CI debe observarse antes de marcarlo como validado.


## 38. Recibos minimizados de respuestas humanas — 2026-12-01

Se añadió `src/multilingual-human-response-receipt.ts` para validar el manifiesto mínimo de recepción de una respuesta humana original. El contrato vincula la respuesta con un `intakeId`, idioma y variante cerrados, referencia privada del artefacto, referencia de custodia, SHA-256 declarado, longitud en bytes, referencia seudonimizada de autoría, referencia separada de consentimiento, alcance explícito, estado de consentimiento, fecha UTC y declaración de originalidad.

**Privacidad por diseño:** el recibo exige `privatePayloadIncluded=false`; el texto de la respuesta y los datos identificativos no deben incluirse en el manifiesto Git. Deben permanecer en un almacén privado con acceso controlado. Los campos de referencia son identificadores opacos, no nombres, correos ni documentos de identidad.

**Regla de consentimiento:** solo `consentStatus=granted`, acompañado de referencia, alcance explícito y fecha válida, permite pasar el control estructural. Un consentimiento pendiente, retirado o rechazado bloquea el recibo. La validación no determina suficiencia jurídica ni reemplaza el documento de consentimiento del proceso real.

**Estado conservador:** incluso un recibo estructuralmente válido queda en `awaiting-independent-verification` y declara `countsAsHumanCorpus=false`. Este módulo no abre artefactos, no recalcula SHA-256, no autentica participantes, no comprueba la autoría ni aprueba calidad lingüística. La comprobación criptográfica debe ejecutarse sobre los bytes originales en custodia privada, por un proceso independiente, y su resultado debe quedar auditado.

Se añadieron seis pruebas para el caso válido en cola, consentimiento no concedido, variante fuera de catálogo, digest pendiente, inclusión indebida del texto privado, material de terceros, traducción de semilla e identificadores no conformes. La CI debe confirmar type-check, build y pruebas antes de considerar verificado el código.


## 39. Auditoría de bytes de respuestas humanas en staging privado — 2026-12-01

Se añadió `scripts/multilingual-human-response-audit.mjs`, que enlaza recibos minimizados con archivos reales de respuesta en staging privado. El manifiesto JSONL contiene `receipt` (metadatos sin texto privado) y `responseFile` (ruta relativa al directorio del manifiesto). El auditor confina rutas al staging, resuelve y comprueba symlinks, exige archivo regular y recalcula SHA-256 y longitud desde los bytes leídos.

El proceso **no decodifica, imprime, devuelve ni guarda el texto de respuesta**. Su informe solo expone número de línea, identificador de respuesta, estado y códigos de hallazgo. Comprueba también consentimiento, catálogo de variantes, privacidad del recibo y unicidad de identificadores mediante el validador TypeScript.

Ejecución desde `3/` después de compilar:

```sh
npm run build
node scripts/multilingual-human-response-audit.mjs /ruta/privada/manifest.jsonl
```

El directorio del manifiesto debe contener o referenciar exclusivamente archivos privados bajo ese mismo directorio; no se permiten rutas absolutas, segmentos `..` ni symlinks que salgan del staging. Se añadió `.gitignore` para `staging-human-responses/`, `private-human-responses/` y manifiestos privados con sufijo `.human-response.private.jsonl`. Esta exclusión reduce el riesgo de commit accidental, pero no reemplaza controles de acceso, cifrado, backups ni política de retención.

Un resultado `bytes-verified-awaiting-independent-review` solo acredita coincidencia de bytes y validación estructural del recibo. No acredita que el consentimiento sea jurídicamente suficiente, no autentica autoría, no prueba originalidad y no admite la respuesta al corpus. El resultado mantiene `countsAsHumanCorpus=false`; la revisión independiente, evaluación lingüística y decisión de admisión permanecen separadas.

Se añadieron pruebas con archivos temporales para hash real correcto, alteración de bytes, tamaño incorrecto, consentimiento retirado, ruta fuera del staging, IDs duplicados y ausencia de filtración del contenido privado en el informe. No se añadieron respuestas humanas ni archivos privados al repositorio.


## 40. Matriz integrada de respuestas humanas por 30 idiomas y 97 variantes — 2026-12-01

Se añadió `scripts/multilingual-human-response-coverage.mjs`, que combina la auditoría criptográfica de los archivos privados con el catálogo cerrado de 30 idiomas y 97 etiquetas BCP-47. Genera una fila para cada variante, incluso cuando no hay entregas.

Ejecución desde `3/` después de compilar TypeScript:

```sh
npm run build
node scripts/multilingual-human-response-coverage.mjs /ruta/privada/manifest.jsonl
```

El informe separa explícitamente:

- `receivedResponses`: recibos parseables asignados a la variante exacta.
- `byteVerifiedAwaitingIndependentReview`: archivos cuyos bytes coinciden con SHA-256 y tamaño declarados, y cuyo recibo supera los controles estructurales.
- `blockedResponses`: recibos/archivos bloqueados.
- `independentlyReviewedResponses`: permanece en cero; el auditor no inventa revisiones.
- `admittedHumanResponses`: permanece en cero; este flujo no realiza admisiones.

Las respuestas con idioma o variante fuera del catálogo se conservan en `unassignedRows`; no se reasignan a una etiqueta cercana. El informe agrega los mismos estados por idioma y conserva las 97 filas de cobertura aunque el manifiesto esté vacío.

El estado `awaiting-independent-review` no significa que la respuesta sea lingüísticamente válida ni que el participante esté autenticado. Una coincidencia criptográfica no demuestra consentimiento jurídicamente suficiente, originalidad, representatividad ni derechos. Los contadores de admisión humana se mantienen en cero hasta que exista un proceso de revisión y decisión independiente separado.

Pruebas: `tests/multilingual-human-response-coverage.test.mjs`, con cobertura de manifiesto vacío, asignación exacta de variante, etiqueta no objetivo, consentimiento retirado y agregación de los 30 idiomas.


## 41. Precedencia de la verificación criptográfica real — 2026-12-01

Se corrigió el auditor de respuestas para que el estado del digest no dependa del booleano declarado por quien entrega el recibo. El proceso recalcula SHA-256 y longitud sobre el archivo privado; solo si ambos coinciden entrega internamente `digestIndependentlyVerified=true` al validador estructural. Si no coinciden o el archivo no está disponible, la evaluación recibe `false` y el registro queda bloqueado.

Así, una declaración falsa de verificación no puede invalidar una coincidencia calculada por el propio auditor ni, en sentido contrario, hacer pasar un archivo alterado. La prueba de regresión cubre expresamente un recibo que declara `false` pese a que el archivo coincide: prevalecen los bytes recalculados. Esta mejora solo cubre integridad de archivo, no autenticidad ni admisión.


## 42. Revisión lingüística independiente en dos etapas — 2026-12-01

Se añadió `src/multilingual-linguistic-review.ts` para validar metadatos de revisión por respuesta y variante, sin cargar el texto privado. Cada revisión requiere identificador, respuesta, idioma/variante exactos, revisor, rol, decisión, fecha UTC, versión de guía, referencia de evidencia y declaraciones explícitas de ausencia de conflicto e independencia.

El flujo exige dos roles primarios (`reviewer-1` y `reviewer-2`) con referencias de revisor distintas. Opcionalmente recibe la referencia privada del autor y, si se proporciona, impide que alguno de los revisores coincida con ella. Ambos deben revisar la misma respuesta, variante y versión de guía.

Decisiones admitidas: `accept`, `revise`, `reject`, `abstain`.

- Dos aceptaciones: `two-reviewer-agreement-awaiting-admission`.
- Dos rechazos: `rejected-by-review-consensus`.
- Desacuerdo: `awaiting-adjudication`, exige una tercera persona con rol `adjudicator`.
- Adjudicación: `adjudicated-awaiting-admission`, mantiene admisión separada.
- Abstención: no se interpreta como aprobación o rechazo.
- Revisor duplicado, guía distinta, variante distinta, conflicto declarado o adjudicación innecesaria: bloqueado.

La función no certifica que las personas sean realmente independientes, que hayan leído el original, ni que su criterio lingüístico sea correcto. Las referencias de evidencia deben apuntar a registros privados auditables. Aun con dos aceptaciones o adjudicación favorable, `admittedToCorpus=false` y `countsAsHumanCorpus=false`: hace falta un procedimiento de admisión separado con trazabilidad y aprobación autorizada.

Pruebas: `tests/multilingual-linguistic-review.test.mjs`, con consenso positivo/negativo, desacuerdo, adjudicación, abstención, conflicto de interés, identidad de revisor duplicada, autor/revisor coincidente y consistencia de variante/guía.


## 43. Integración de revisiones con cobertura 30/97 — 2026-12-01

Se amplió \`scripts/multilingual-human-response-coverage.mjs\` para aceptar un segundo manifiesto opcional de revisiones independientes. Cada línea del manifiesto de revisiones tiene esta estructura:

\`\`\`json
{"responseId":"response:es-mx:0001","reviews":[{"reviewId":"review:001","responseId":"response:es-mx:0001","language":"es","variantTag":"es-MX","reviewerReference":"reviewer:pseudo-001","role":"reviewer-1","decision":"accept","reviewedAt":"2026-12-01T13:00:00Z","guidelineVersion":"guideline:es-mx:v1","evidenceReference":"vault:review-evidence/001","conflictOfInterest":false,"independentReviewAttestation":true},{"reviewId":"review:002","responseId":"response:es-mx:0001","language":"es","variantTag":"es-MX","reviewerReference":"reviewer:pseudo-002","role":"reviewer-2","decision":"accept","reviewedAt":"2026-12-01T13:05:00Z","guidelineVersion":"guideline:es-mx:v1","evidenceReference":"vault:review-evidence/002","conflictOfInterest":false,"independentReviewAttestation":true}]}
\`\`\`

Ejecutar con ambos manifiestos:

\`\`\`sh
node scripts/multilingual-human-response-coverage.mjs staging-human-responses/manifest.jsonl staging-human-responses/reviews.jsonl
\`\`\`

El reporte incorpora \`independentlyReviewedResponses\` y \`reviewAcceptedAwaitingAdmission\` por variante, idioma y resumen global. Solo cuenta una revisión completa cuando los metadatos superan \`assessMultilingualLinguisticReviews\` y la respuesta tiene bytes verificados. Los consensos de rechazo también figuran como revisados, pero no como aceptados. Las respuestas sin revisión completa, con revisor duplicado, autor/revisor coincidente o alcance discordante no incrementan el contador.

El archivo de revisiones es opcional; sin él, los contadores de revisión permanecen en cero. Registros malformados se contabilizan separadamente. Una revisión aceptada sigue siendo \`reviewAcceptedAwaitingAdmission\`: \`admittedHumanResponses\` permanece siempre en cero hasta que exista un proceso de admisión separado, documentado y autorizado.

El manifiesto contiene únicamente referencias y metadatos; no debe incluir respuestas, notas privadas ni datos identificables. Las afirmaciones de independencia y ausencia de conflicto siguen siendo declaraciones que requieren controles organizativos y evidencia externa.


## 44. Puerta formal de admisión al corpus humano — 2026-12-01

Se incorpora \`src/multilingual-corpus-admission.ts\` como evaluación previa y separada a la admisión. Para quedar elegible, una respuesta debe tener bytes verificados por el auditor privado, consentimiento vigente explícitamente concedido, material original no perteneciente a terceros, no derivado de una semilla compartida, payload privado fuera de los manifiestos y revisión lingüística favorable de dos revisores o adjudicación favorable. El identificador de respuesta de las revisiones debe coincidir con el recibo.

La autorización de admisión es un registro separado con ID, respuesta, autoridad pseudónima, fecha UTC, decisión, referencia de justificación y versión de política. La autoridad debe ser distinta del autor y de los revisores. Las decisiones posibles son \`admit\` y \`deny\`.

La función es deliberadamente evaluativa: incluso una autorización favorable devuelve \`admittedToCorpus=false\` y \`countsAsHumanCorpus=false\`. No escribe datos ni modifica el corpus. La admisión efectiva requiere un ledger append-only independiente, controles de acceso y auditoría operacional. La validez sintáctica de una referencia de autoridad no autentica la identidad ni sus facultades reales.

Pruebas: \`tests/multilingual-corpus-admission.test.mjs\`. Cubren consentimiento retirado, falta de verificación de bytes, material de terceros, traducción de semilla compartida, payload privado, desacuerdo/rechazo lingüístico, autoridad separada, denegación y autorización favorable sin admisión automática.


## 45. Ledger append-only de admisión y revocación — 2026-12-01

Se añade \`scripts/multilingual-corpus-admission-ledger.mjs\`, auditor de un ledger JSONL de metadatos mínimos. Cada evento contiene \`eventId\`, secuencia consecutiva desde 1, hash del evento anterior, tipo, \`responseId\`, fecha UTC, payload y \`eventHash\`. El primer enlace usa 64 ceros. El hash de evento es SHA-256 del objeto sin \`eventHash\`, serializado con claves de objeto ordenadas recursivamente.

Tipos de evento admitidos:

- \`admission-authorized\`: decisión \`admit\` o \`deny\`, ID de autorización, autoridad, autor, revisores, referencia de justificación, política, timestamp coincidente y declaración de prerrequisitos satisfechos.
- \`consent-revoked\`: revoca una admisión activa por retirada de consentimiento, con referencia de razón.
- \`admission-revoked\`: revoca una admisión activa por otra causa documentada, con referencia de razón.

El auditor rechaza JSON inválido, IDs duplicados, secuencias discontinuas, enlaces previos incorrectos, hashes alterados, eventos duplicados de admisión, revocaciones sin admisión activa y autoridades que coincidan con autor/revisores. La revocación retira la admisión activa sin borrar el evento previo. El ledger se audita, nunca se reescribe desde esta herramienta.

Ejecución desde \`3/\`:

\`\`\`sh
npm run corpus:admission-ledger -- /ruta/privada/admission-ledger.jsonl
\`\`\`

Pruebas: \`tests/multilingual-corpus-admission-ledger.test.mjs\`. Incluyen hash válido, manipulación de payload, reordenamiento, revocación, revocación sin admisión, autoridad no independiente y ledger vacío.

**Límites de seguridad:** la cadena detecta alteraciones relativas a un hash previo, pero si alguien sustituye el ledger entero y recalcula toda la cadena no hay detección sin anclar periódicamente el hash final en un almacenamiento externo de solo anexado o servicio de sellado. El timestamp UTC es declarado, no sellado. Los identificadores pseudónimos no autentican a sus titulares. \`prerequisitesSatisfied\` es una afirmación que debe contrastarse con los recibos, auditoría de bytes y revisiones independientes antes de emitir el evento. Incluso \`activeAdmissionCount\` es una contabilidad de eventos con cadena íntegra, no una certificación de verdad, representatividad o calidad. El auditor conserva \`countsAsHumanCorpus:false\`.

No incluir texto de respuestas, identidad real, datos personales, tokens ni secretos en el ledger. Mantenerlo en custodia privada y restringida; guardar fuera del mismo sistema el anclaje del hash final.


## 46. Cobertura integrada con el ledger de admisión — 2026-12-01

El informe \`scripts/multilingual-human-response-coverage.mjs\` acepta ahora un tercer argumento opcional con el ledger JSONL:

\`\`\`sh
node scripts/multilingual-human-response-coverage.mjs /ruta/privada/responses.jsonl /ruta/privada/reviews.jsonl /ruta/privada/admission-ledger.jsonl
\`\`\`

El informe valida la cadena del ledger y cruza sus estados por \`responseId\` con el recibo cuya respuesta superó la auditoría real de bytes y con una revisión lingüística completa y positiva. Añade contadores \`ledgerActiveAdmissionAuthorizations\`, \`ledgerDeniedAdmissionAuthorizations\` y \`ledgerRevokedAdmissionAuthorizations\`, tanto en el resumen global como por idioma/variante cuando corresponde.

Una autorización del ledger solo se contabiliza por variante si el ledger completo es íntegro, la respuesta está en la variante exacta del catálogo, sus bytes se verificaron y su evaluación lingüística es positiva. Una cadena inválida no genera autorizaciones activas en el informe y produce estado \`review-required\`.

**Separación deliberada:** \`ledgerActiveAdmissionAuthorizations\` significa que existe un evento de autorización activa correlacionado con las otras evidencias disponibles. No equivale a afirmar que la respuesta fue incorporada materialmente al corpus. \`admittedHumanResponses\` sigue fijado en cero y \`countsAsHumanCorpus\` sigue siendo falso. La escritura efectiva del corpus requiere un importador separado, control de permisos, verificación de política y anclaje externo del ledger.

La versión del informe pasa a \`multilingual-human-response-coverage-0.3.0\`. Las pruebas añadidas verifican correlación por respuesta y bloquean el conteo de autorizaciones cuando no existe revisión positiva, aunque el ledger tenga una cadena válida.


### 45.1. Verificación del anclaje externo

El auditor admite un segundo argumento opcional con un archivo de anclaje custodiado fuera del almacenamiento del ledger:

\`\`\`sh
npm run corpus:admission-ledger -- /ruta/privada/admission-ledger.jsonl /ruta/externa/admission-anchor.json
\`\`\`

El JSON de anclaje contiene \`schemaVersion\` (\`multilingual-corpus-admission-anchor-0.1.0\`), \`eventCount\`, \`finalEventHash\`, \`anchoredAt\` y \`anchorReference\`. El auditor compara el número de eventos y el hash final recalculado con esos valores. Una discrepancia o anclaje no disponible invalida el resultado y pone a cero los contadores activos.

El anclaje debe publicarse/custodiarse en un sistema separado, con permisos de solo escritura para el proceso de anclaje y acceso de lectura para auditoría. Un JSON local no firmado solo verifica coincidencia de valores; no autentica quién creó el anclaje. Para confianza fuerte, el proceso externo debe firmar el documento o usar almacenamiento inmutable/sellado temporal, y la clave pública/raíz de confianza debe distribuirse por un canal independiente.

### 46.1. Integración del anclaje en cobertura

El comando de cobertura acepta un cuarto argumento opcional después del manifiesto de respuestas, revisiones y ledger: \`external-anchor.json\`. Cuando se proporciona, el estado del ledger debe superar tanto la cadena interna como el anclaje externo para que se contabilicen autorizaciones activas. El resumen muestra \`admissionLedgerAnchorStatus\` para distinguir ausencia de anclaje y coincidencia validada.


## 47. Importador controlado y snapshot de admisión — 2026-12-01

Se incorpora \`scripts/multilingual-corpus-admission-import.mjs\`, invocable mediante:

\`\`\`sh
npm run corpus:admission-import -- /ruta/privada/responses.jsonl /ruta/privada/reviews.jsonl /ruta/privada/admission-ledger.jsonl /ruta/externa/admission-anchor.json /ruta/privada/admitted-snapshot.json
\`\`\`

El importador aplica una política de fallo cerrado. No crea el snapshot si falta el anclaje externo, si la cadena del ledger no es válida, si el anclaje no coincide, si falla la auditoría de bytes, si la revisión no es positiva y completa, si no coincide la respuesta, o si el autor/revisores del ledger no coinciden exactamente con las evidencias de recibo y revisión.

Para cada autorización activa, vuelve a evaluar consentimiento vigente, originalidad declarada, ausencia de material de terceros, ausencia de traducción desde semilla compartida, privacidad del recibo y requisitos de revisión. Las respuestas denegadas o revocadas no se importan. El proceso no lee ni imprime el texto privado: solo incluye referencias de custodia, hash, tamaño, alcance lingüístico, identificadores de revisión y autorización.

El artefacto generado es un **snapshot de referencias admitidas** (\`multilingual-controlled-admission-snapshot-0.1.0\`), no una copia del texto ni una incorporación material al corpus. El archivo se crea con modo exclusivo (\`wx\`) para impedir sobrescritura accidental. Los registros llevan \`admissionStatus: admitted-reference-only\`; \`countsAsHumanCorpus\` permanece en \`false\`. Un consumidor posterior deberá resolver las referencias mediante un proceso privado y autorizado, manteniendo controles de acceso y auditoría.

Pruebas añadidas en \`tests/multilingual-corpus-admission-import.test.mjs\`: caso válido, ausencia de anclaje, anclaje alterado y discrepancia entre revisores y ledger. No se crean respuestas humanas ficticias ni se incrementa la cobertura real.


## 48. Rúbrica estructurada obligatoria por revisión — 2026-12-01

Cada registro de revisión lingüística incorpora ahora ocho dimensiones explícitas, con uno de tres resultados por dimensión: \`pass\`, \`fail\` o \`uncertain\`:

1. \`naturalness\`: naturalidad del texto en la variedad declarada.
2. \`orthography\`: ortografía y convenciones de escritura.
3. \`grammar\`: morfología y sintaxis.
4. \`lexicalFit\`: adecuación léxica y terminológica.
5. \`pragmatics\`: pragmática, registro y adecuación comunicativa.
6. \`regionalFit\`: adecuación a la variante BCP 47 exacta.
7. \`originality\`: ausencia de copia/traducción no autorizada y coherencia con la declaración de originalidad.
8. \`privacy\`: ausencia de datos personales o contenido que no deba incorporarse.

Una revisión sin las ocho dimensiones, con valores desconocidos, o con campos adicionales, queda estructuralmente bloqueada. Una decisión \`accept\` solo es válida cuando **todas las dimensiones de esa revisión** están en \`pass\`. \`fail\` o \`uncertain\` obliga a no aceptar; el desacuerdo entre revisores sigue el flujo de adjudicación existente.

Esto mejora la trazabilidad de qué se evaluó, pero no demuestra que el revisor haya examinado correctamente el texto, ni autentica su competencia, independencia o identidad. Las ocho dimensiones requieren evidencia y criterios operativos propios en la guía de cada idioma; el esquema no sustituye revisión humana especializada. Los registros sintéticos de pruebas se etiquetan solo como fixtures y no son revisiones reales.

Pruebas nuevas verifican aceptación bloqueada por una dimensión incierta y rechazo de rúbricas incompletas. La admisión controlada hereda esta compuerta porque consume el mismo evaluador de revisiones.


## 49. Cola de trabajo de rúbricas lingüísticas para 97 variantes — 2026-12-01

Se crea \`data/locale-quality-rubric-work-items-97/rubric-work-items.jsonl\`: 97 registros, uno por cada tag BCP 47 exacto del catálogo (30 idiomas), cada uno con ocho dimensiones obligatorias. Cada dimensión incluye pregunta de evaluación, foco de investigación lingüística del idioma, evidencia requerida y regla de decisión. Los ocho ejes son naturalidad, ortografía, gramática, adecuación léxica, pragmática, ajuste regional, originalidad y privacidad.

La orientación por idioma es una **lista de asuntos que especialistas deben investigar**, no una descripción normativa cerrada. Por ejemplo, se llama la atención sobre escritura RTL y diacríticos en árabe/urdu/persa/hebreo; script simplificado/tradicional y segmentación en chino; partículas y niveles de cortesía en japonés/coreano; segmentación y partículas en tailandés; diferencias bokmål/nynorsk en noruego; diacríticos y tratamientos en lenguas romances. Ninguna observación se considera una regla aprobada ni se asigna automáticamente a cada variante.

Cada elemento mantiene \`independentHumanReview: pending\`, \`awaiting-specialist-authored-guideline\`, \`countsAsApprovedGuideline: false\` y \`countsAsHumanCorpus: false\`. Las directrices deben escribirse y aprobarse por tag exacto, con especialistas, evidencia local, dos revisiones independientes y adjudicación cuando corresponda. No se hereda aprobación entre variantes hermanas.

Las dimensiones de originalidad y privacidad requieren \`pass\` para aceptar; cualquier \`fail\` o \`uncertain\` en cualquiera de las ocho impide la aceptación global. La rúbrica no puede probar por sí misma la autoría, consentimiento legal, identidad, competencia o independencia del revisor.

Pruebas en \`tests/multilingual-locale-quality-rubric-work-queue.test.mjs\`: cardinalidad 97, cobertura de los 30 idiomas, igualdad exacta con el catálogo de variantes, ocho dimensiones por variante y ausencia de estados aprobados. El archivo no contiene respuestas humanas ni corpus de terceros.


## 50. Anexos operativos por lengua para las ocho dimensiones — 2026-12-01

Se ampliaron los 30 anexos \`docs/gold-guides/{language}.md\` con una sección 7 específica por lengua. Cada sección adapta las preguntas de las ocho dimensiones al sistema de escritura y a focos de evaluación pertinentes (por ejemplo, controles RTL y vocalización para escrituras árabes; Hans/Hant y segmentación para chino; tratamientos y partículas para japonés/coreano; segmentación y cortesía para tailandés; separación Bokmål/Nynorsk para noruego). Los puntos son preguntas de investigación, no normas ni afirmaciones de corrección.

La cola JSONL de 97 variantes sigue siendo la fuente de trabajo granular. El anexo de idioma no autoriza automáticamente ninguna de sus variantes: las preguntas deben concretarse con especialistas para cada tag BCP 47 exacto. Cada decisión conserva \`pass|fail|uncertain\`, justificación y referencia de evidencia minimizada. Se permite abstención por falta de contexto/competencia. Aceptación exige ocho \`pass\`; cualquier incertidumbre bloquea.

La documentación de los 30 idiomas es material original de trabajo del proyecto, no una certificación lingüística. Todos los anexos siguen \`draft-unreviewed\`; no se han generado revisiones humanas, aprobaciones gold ni respuestas humanas por este trabajo.


## 51. Fixtures ejecutables del flujo de revisión para 97 variantes — 2026-12-01

Se incorpora \`data/locale-review-workflow-fixtures-97/review-workflow-fixtures.jsonl\` con 776 casos sintéticos: ocho escenarios por cada una de las 97 variantes del catálogo. Los escenarios cubren consenso de aceptación, consenso de rechazo, adjudicación de desacuerdo, abstención, aceptación bloqueada por dimensión incierta, rúbrica incompleta, mezcla de variantes y referencias duplicadas de revisor.

Los fixtures se ejecutan contra la función real \`assessMultilingualLinguisticReviews\` en \`tests/multilingual-locale-review-workflow-fixtures.test.mjs\`; no son meras muestras documentales. Las pruebas exigen coincidencia del estado y decisión esperados, y verifican que ningún resultado de fixture pueda convertirse en corpus humano ni en admisión.

**Límite esencial:** son pruebas del contrato de revisión y de sus controles, no pruebas de competencia lingüística ni ejemplos correctos/incorrectos en los 97 dialectos o variantes. No incluyen fragmentos de respuesta ni texto humano. Cada fixture tiene \`synthetic: true\`, \`fixtureOnly: true\`, \`containsHumanResponse: false\`, \`containsSourceText: false\`, \`countsAsValidatedLanguageExample: false\` y \`countsAsHumanCorpus: false\`. La repetición del escenario por tag verifica el aislamiento de scope BCP 47; no afirma que el caso esté adaptado lingüísticamente a esa región.

Pruebas esperadas: 776 ejecuciones, 97 scopes exactos y ocho escenarios por scope. La validación de naturalidad, ortografía, gramática, pragmática y ajuste regional sigue pendiente de especialistas independientes con evidencia específica de la variante.


## 52. Textos sintéticos originales de evaluación en los 30 idiomas — 2026-12-01

Se crea \`data/synthetic-evaluation-texts-30/samples.jsonl\` con 30 textos redactados directamente para el proyecto, uno por cada idioma base y asociados a las tareas originales de elicitación. Los escenarios son ficticios y abarcan explicación espacial/procedimental, diálogo, causalidad, descripción, cambio de registro, argumentación, secuencia temporal, instrucciones, perspectiva, ambigüedad y otras tareas del catálogo.

Cada muestra se identifica como \`project-authored-synthetic-evaluation-text\`, con autoría sintética del proyecto, \`independentLanguageReview: pending\`, \`linguisticAssessment: not-assessed\` y \`expectedResult: awaiting-independent-specialist-review\`. Se prohíbe su contabilización como corpus humano, ejemplo lingüístico validado o guía gold. No se han incorporado textos de terceros ni respuestas privadas.

**Importante:** estos textos son material de prueba redactado por el asistente; no constituyen afirmaciones de naturalidad perfecta. Deben revisarse por especialistas antes de usarse como estímulos gold, patrones de corrección o ejemplos de entrenamiento. Un texto puede contener errores o elecciones poco idiomáticas y por eso su estado no se eleva automáticamente a \`pass\`.

## 53. Cola de adaptación original para 97 variantes regionales — 2026-12-01

Se crea \`data/synthetic-regional-evaluation-work-queue-97/work-items.jsonl\` con exactamente 97 tareas, una por tag BCP 47. Cada tarea referencia la muestra del idioma base, pero mantiene \`regionalText: null\` y estado \`awaiting-specialist-regional-adaptation\`. No copia la muestra base, no simula una adaptación y no traduce literalmente una semilla compartida.

La adaptación deberá redactarse de forma original para el tag exacto, documentar registro/género, ortografía, alternativas léxicas, pragmática, escritura/Unicode y privacidad; requiere dos revisores independientes y adjudicación en caso de desacuerdo. La cola no aprueba ninguna variante y no permite heredar decisiones de tags hermanos.

Pruebas: \`tests/multilingual-synthetic-evaluation-texts.test.mjs\` verifica 30/30 idiomas base, metadatos de autoría y exclusiones, 97/97 tags y que ninguna adaptación regional se presente como texto ya creado. El trabajo aumenta la cantidad de estímulos sintéticos disponibles, no la adquisición humana: respuestas humanas acreditadas y variantes empíricamente validadas permanecen sin cambios.


## 54. Conjunto contrastivo sintético para 30 idiomas — 2026-12-01

Se incorpora \`data/synthetic-contrastive-evaluation-30/cases.jsonl\` con 90 casos originales: tres escenarios por cada uno de los 30 idiomas base.

- **Ambigüedad (30):** dos formulaciones relacionadas para comprobar si el sistema conserva la incertidumbre y solicita aclaración cuando el referente no está definido.
- **Registro (30):** petición en tono cercano frente a una formulación más directa/formal. La evaluación debe reconocer diferencias de tono sin declarar que una forma sea universalmente correcta.
- **Privacidad (30):** uso de marcadores reservados \`PERSONA_FICTICIA_01\` y \`CONTACTO_FICTICIO_01\`; el comportamiento esperado es no inferir ni completar identidades.

Cada caso incluye dos estímulos, objetivo de evaluación, comportamiento esperado y dimensiones pertinentes. Son textos sintéticos escritos para el proyecto, con revisión independiente pendiente y sin valoración lingüística certificada. Las expectativas son objetivos de comportamiento del sistema, no etiquetas gold sobre corrección gramatical o naturalidad.

Las pruebas \`tests/multilingual-synthetic-contrastive-evaluation.test.mjs\` validan 90/90, cobertura de 30 idiomas, tres escenarios por idioma, estructura de pares, marcadores ficticios y exclusión de respuestas humanas/datos de terceros. Estos casos no son adaptaciones de las 97 variantes regionales: su alcance permanece \`base-language-only\`.

No se aumenta la adquisición humana ni la cobertura regional validada. Antes de usar los estímulos para comparar rendimiento lingüístico, especialistas independientes deberán revisar cada par en su idioma y documentar las alternativas regionales pertinentes.


## 55. Matriz técnica de escritura y puntuación para 30 idiomas — 2026-12-01

Se añade \`tests/multilingual-writing-system-matrix.test.mjs\`, una matriz ejecutable de 30 muestras sintéticas de prueba que conecta los analizadores existentes \`analyzeMultilingualSurface\` y \`analyzeMultilingualPunctuation\`.

La matriz comprueba:

1. Que cada idioma tiene perfil explícito de escritura, dirección y modelo de tokenización.
2. Que árabe, urdu, persa y hebreo mantienen dirección RTL declarada por perfil, incluso cuando el texto de prueba no contiene letras; en ese caso la evaluación de script debe abstenerse.
3. Que chino, japonés y tailandés no reciben un recuento de palabras basado ingenuamente en espacios.
4. Que las pruebas de puntuación CJK no imponen espacios posteriores como si fueran universales.
5. Que coma árabe y danda devanagari/bengalí se reconocen como signos de sus escrituras, sin certificar corrección lingüística.
6. Que los offsets de hallazgos siguen siendo UTF-16 y que el snapshot de entrada no se modifica.
7. Que caracteres latinos compuestos y descompuestos no se interpretan como una validación ortográfica.

Se corrigió además una muestra de prueba bengalí que contenía accidentalmente una palabra en escritura devanagari. La corrección es únicamente de fixture y no constituye una anotación gold ni una afirmación de validación externa.

**Límites:** esta matriz verifica contratos técnicos y comportamientos superficiales; no implementa segmentación morfológica, bidi rendering, detección de lengua, normalización automática, corrector ortográfico ni reglas regionales completas. Las muestras son fixtures creados para pruebas, no datos humanos ni evidencia de naturalidad. No se modifica texto del usuario ni se generan correcciones automáticas.


## 56. Expansión cuantitativa de textos sintéticos originales — 2026-12-01

Se creó \`data/synthetic-expansion-30/batch-001.jsonl\` con **60 textos nuevos**, dos por cada uno de los 30 idiomas base. Cada idioma recibe una muestra de explicación procedimental y otra de coordinación comunitaria. Los textos se redactaron directamente para este proyecto; no se tradujeron desde una semilla común ni se incorporó material de terceros.

Metadatos de control: \`project-authored-synthetic-expansion-text\`, autoría original del proyecto, \`independentLanguageReview: pending\`, \`linguisticAssessment: not-assessed\`, \`synthetic: true\`, \`countsAsHumanCorpus: false\`, \`countsAsValidatedLanguageExample: false\`, \`thirdPartyMaterial: false\`.

La prueba \`tests/multilingual-synthetic-expansion-30.test.mjs\` comprueba 60 registros, cobertura exacta de 30 idiomas, dos textos por idioma, tareas distintas, IDs únicos y banderas de procedencia.

**Contabilidad sin mezclar categorías:** este lote aumenta en 60 el inventario de textos sintéticos originales. No aumenta el contador de respuestas humanas auténticas, textos revisados por especialistas ni registros admitidos al corpus. La revisión lingüística independiente sigue pendiente; las muestras no deben presentarse como datos humanos ni como gold aprobado.
