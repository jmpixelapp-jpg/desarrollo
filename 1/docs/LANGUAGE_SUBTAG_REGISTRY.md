# Validación de etiquetas BCP 47 con IANA — LNG-001B

**Área:** 1 — Ingesta y adquisición  
**ID:** LNG-001B  
**Módulo:** src/language-subtag-registry.ts  
**API:** parseIanaLanguageSubtagRegistry, validateLanguageTagAgainstRegistry  
**Versión del esquema normalizado:** 1.0.0

## Objetivo

Complementar el parser sintáctico LNG-001 1.1.0 con comprobaciones de pertenencia al IANA Language Subtag Registry y de las restricciones Prefix de los registros extlang y variant. La sintaxis RFC 5646 y la validez contra un snapshot IANA son etapas distintas.

La nueva API recibe el texto del registro de forma explícita. No obtiene URLs, no consulta Internet, no añade dependencias y no guarda el contenido del registro en el manuscrito. La aplicación anfitriona decide cómo obtiene, verifica, versiona y actualiza el snapshot.

## Flujo de uso

1. Obtener por un canal controlado una copia del registro de IANA y verificar su procedencia según la política del anfitrión.
2. Entregar el contenido de texto a parseIanaLanguageSubtagRegistry.
3. Conservar el objeto inmutable que devuelve el parser en memoria.
4. Enviar la etiqueta junto con ese mismo objeto a validateLanguageTagAgainstRegistry.
5. Registrar File-Date, SHA-256, estado, diagnósticos y Preferred-Value sin sustituir automáticamente la entrada.

Ejemplo conceptual:

    const parsed = parseIanaLanguageSubtagRegistry(registryText);
    if (parsed.status === "parsed") {
      const report = validateLanguageTagAgainstRegistry("pt-BR", parsed.registry);
      // report.status: valid | partial | deprecated | invalid
    }

## Formato y límites del parser

El parser reconoce la estructura de texto del registro IANA:
- Cabecera File-Date: YYYY-MM-DD.
- Separadores de registro %%.
- Campos Name: value.
- Campos repetibles Description, Prefix y Comments.
- Continuación de línea mediante un espacio inicial.
- Tipos language, extlang, script, region, variant, grandfathered y redundant.

Se retienen los campos no conocidos para tolerar ampliaciones del formato sin perder información. Se admiten explícitamente los registros de rango IANA `qaa..qtz` (language), `Qaaa..Qabx` (script), `QM..QZ` y `XA..XZ` (region). Son claves de rango, no subtags individuales ni etiquetas literales. Los campos únicos duplicados, fechas inválidas, claves repetidas, Prefix malformados y registros incompletos se rechazan. Los nombres de campo y los identificadores estructurales se validan con sus gramáticas ASCII; los valores textuales (por ejemplo Description y Comments) pueden contener Unicode UTF-8. El parser no intenta reparar un snapshot defectuoso.

Límites: 16 Mi unidades UTF-16, 100.000 registros, 128 nombres de campo por registro, 8.192 unidades por valor y 16.384 unidades por línea. La salida y todos sus arrays/campos son inmutables. El digest SHA-256 se calcula sobre los bytes UTF-8 del texto exacto recibido, incluidas las descripciones Unicode; no se normalizan ni se transliteran.

El validador acepta únicamente la instancia inmutable producida directamente por el parser. Una copia JSON rehidratada no conserva el índice privado; se debe volver a parsear el texto fuente para reconstruirlo.

## Reglas de validación

- language: comprueba que el idioma primario existe, salvo el rango qaa–qtz (reservado para uso privado por RFC 5646 §2.2.1), que se admite sin registro y genera un diagnóstico informativo.
- extlang: comprueba existencia y que el registro declare exactamente un Prefix. RFC 5646 recomienda (SHOULD) que la etiqueta coincida con el Prefix mediante Extended Filtering RFC 4647; una discrepancia genera una advertencia, no invalida la etiqueta por sí sola. Suppress-Script puede aparecer en registros language o extlang.
- script: comprueba el subtag de escritura, salvo Qaaa–Qabx (reservado para uso privado por RFC 5646 §2.2.3), que se admite sin registro y genera un diagnóstico informativo.
- region: comprueba la región alfabética o numérica, salvo AA, QM–QZ, XA–XZ y ZZ (rangos privados de RFC 5646 §2.2.4), que se admiten sin registro y generan diagnóstico informativo.
- variant: comprueba existencia y, si el registro declara uno o más Prefix, recomienda que al menos uno coincida mediante Extended Filtering RFC 4647 con la secuencia anterior a esa variante. La discrepancia produce una advertencia porque RFC 5646 usa SHOULD, no MUST. Puede haber variantes genéricas sin Prefix; en ese caso no se impone restricción de prefijo. El orden de variantes importa.
- grandfathered: exige el registro de etiqueta completa, sin reinterpretarla como idioma primario.
- redundant: consulta el registro de etiqueta redundante exacta cuando exista.
- Deprecated: genera advertencia y, si existe, devuelve Preferred-Value como recomendación explícita. No reescribe, no elimina extensiones y no presupone que reemplazar un subtag preserve el significado.
- private-use: la gramática se valida, pero el contenido después de x no se busca ni se puede certificar en el registro. También se admiten los rangos privados de idioma, script y región definidos por RFC 5646; se reportan como información, no como subtags IANA registrados.
- Extensiones: la estructura sintáctica se analiza, pero se devuelve estado partial con advertencia porque cada singleton de extensión tiene su propio procedimiento/registro. El Language Subtag Registry no valida su semántica.

## Estados

| Estado | Significado |
|---|---|
| valid | La sintaxis y los componentes comprobados son válidos/registrados. Puede incluir advertencias sobre recomendaciones Prefix incumplidas (SHOULD), que no convierten por sí solas la etiqueta en inválida. |
| partial | Componentes registrados, pero hay extensiones cuya semántica requiere otro registro. |
| deprecated | Hay un componente o etiqueta deprecated; se exponen Preferred-Value disponibles y no se aplica automáticamente. |
| invalid | Error de sintaxis, componente ausente, Prefix incompatible o instancia de registro no válida. |

Un estado valid solo acredita la sintaxis y pertenencia a los registros comprobados contra el snapshot recibido y sus reglas implementadas; las advertencias Prefix conservan por separado las recomendaciones de uso. No demuestra que el snapshot sea auténtico o el más reciente: el llamador debe verificar procedencia y actualización. Tampoco detecta el idioma del texto ni demuestra soporte de lectura, OCR, segmentación o traducción.

## Pruebas

tests/language-subtag-registry.test.mjs incluye fixtures IANA sintéticos y casos de rangos privados qaa–qtz/Qaaa–Qabx/AA/QM–QZ/XA–XZ/ZZ, además de parsing LF/CRLF; contadores y digest; fields/continuations; duplicados y campos malformados; fechas/estructura/UTF-8 Unicode/límites; membership de language/script/region; extlang/variant Prefix; deprecated y grandfathered; extension/private-use; instancias falsificadas e inmutabilidad.

Los fixtures no sustituyen un snapshot completo, corpus lingüístico ni revisión de conformidad independiente.

## Fuente y actualización

Formato de referencia: https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry, con estructura definida en https://www.rfc-editor.org/rfc/rfc5646.html. En la inspección que motivó LNG-001B, el registro consultado declaraba File-Date: 2026-11-18. Ese dato documenta la copia consultada, no fija la versión que el producto utilizará. El anfitrión debe actualizar y verificar el snapshot por una vía explícita y reproducible.


## Validación técnica inicial del snapshot anterior

**CI:** [Cross-area contract integration #46527863972](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46527863972) — **SUCCESS** sobre commit `cfd3448bf0595ba6f541b9cca1950bbb2aa5f118` (implementación `2243cae`, corrección de test `cfd3448`).

- Typecheck y build de áreas 1, 2 y 3: aprobados.
- Área 1: 830/830; Área 2: 604/604; Área 3: 1046/1046; integración real: 21/21; fallos: 0.
- La suite añade 17 escenarios específicos del parser y validador LNG-001B.
- Se corrige una aserción inicial: la variante `hepburn` sí existe y el caso `en-Latn-hepburn` corresponde a un `Prefix` incompatible; `en-unknown` es el caso de variante no registrada. No se cambia lógica productiva.

Esta validación acredita typecheck/build y los contratos de tests del snapshot. **No** es una prueba de conformidad exhaustiva sobre el registro IANA completo ni una auditoría de autenticidad/actualización del snapshot. Las extensiones y el contenido private-use mantienen los límites descritos arriba; tampoco se demuestra detección de idioma ni soporte operativo de 30 idiomas.


## Corrección de conformidad RFC 5646/RFC 4647

Una revisión normativa posterior corrigió cuatro reglas: los Prefix deben compararse mediante Extended Filtering (RFC 5646 §3.1.8 / RFC 4647 §3.3.2), que permite subtags intermedios siempre que la secuencia del Prefix aparezca en orden; registros variant pueden no tener Prefix; registros extlang deben contener exactamente uno; Suppress-Script se permite en records language y extlang (RFC 5646 §3.1.9). Se añadieron tests para `de-Latn-CH-1901`, `de-DE-1901`, la variante genérica `fonipa`, extlang con Prefix duplicado y Suppress-Script en extlang. Referencias normativas: https://www.rfc-editor.org/rfc/rfc5646.html#section-3.1.8, https://www.rfc-editor.org/rfc/rfc5646.html#section-3.1.9 y https://www.rfc-editor.org/rfc/rfc4647.html#section-3.3.2.

**Estado al corte de esta nota:** la aprobación anterior (#46527863972) no se atribuyó a esta corrección; la revalidación nueva estaba pendiente. El resultado final de commit/CI se documenta en «Validación final de la corrección — CI #46529314792».


### Rangos reservados para uso privado

La validación no exige registro IANA para los rangos reservados expresamente por RFC 5646: idioma primario `qaa–qtz` (§2.2.1), escritura `Qaaa–Qabx` (§2.2.3) y región `AA`, `QM–QZ`, `XA–XZ`, `ZZ` (§2.2.4). La salida conserva el estado `valid` y agrega un issue informativo `private-use-not-registered`; no confunde estos rangos con una asignación IANA ni con el mecanismo `x-` de private use.


### Registro de rango de idioma qaa..qtz

El snapshot IANA contiene entradas especiales para los rangos reservados: `Type: language`, `Subtag: qaa..qtz`, `Scope: private-use`; `Type: script`, `Subtag: Qaaa..Qabx`; y `Type: region`, `Subtag: QM..QZ` y `XA..XZ`. El parser conserva esas entradas solo bajo el tipo correcto; no las trata como subtags de etiquetas. La validación de una etiqueta que usa un miembro concreto de estos rangos sigue las reglas privadas de RFC 5646 §2.2.1, §2.2.3 y §2.2.4.

Referencias: registro oficial IANA, File-Date 2026-11-18, y RFC 5645: https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry y https://www.rfc-editor.org/rfc/rfc5645.html.


## LNG-001C — validación semántica de metadatos IANA

API pública: \`validateIanaLanguageSubtagRegistryMetadata(registry)\`. Es una segunda fase, separada del parser estructural LNG-001B. Solo acepta la instancia inmutable producida por \`parseIanaLanguageSubtagRegistry\`; no descarga, modifica ni reescribe el snapshot.

**Campos y reglas comprobados (RFC 5646 §3.1.2–§3.1.11):**
- \`Added\` es obligatorio. \`Added\`, \`Changed\` y \`Deprecated\` deben ser fechas calendario reales y no posteriores a \`File-Date\`. Una fecha \`Deprecated\` puede anteceder a \`Added\` en registros históricos.
- \`Scope\` solo aparece en language/extlang y acepta macrolanguage, collection, special o private-use. Su ausencia significa individual; no se acepta el literal \`individual\`.
- \`Macrolanguage\` solo aparece en language/extlang, debe ser un código de idioma primario y resolver a un registro language del mismo snapshot.
- \`Suppress-Script\` solo aparece en language/extlang, debe ser un script de cuatro letras correctamente escrito y resolver a un registro script del snapshot.
- \`Preferred-Value\` tiene forma dependiente del tipo: language usa idioma primario; script/region/variant usan subtag del mismo tipo; extlang/grandfathered/redundant usan extended language range (RFC 4647 §2.2), incluidos los subtags singleton de extensiones/private-use. Todo registro extlang necesita Preferred-Value idéntico a Subtag y su correspondiente registro language; todo Preferred-Value no-extlang necesita Deprecated. Las referencias simples se resuelven contra el registro completo.
- \`Prefix\` se verifica por sintaxis y contra los componentes registrados, con cardinalidad exactamente uno para extlang y opcional/múltiple para variant.
- Las descripciones son únicas dentro de un registro; las coincidencias entre registros del mismo tipo solo se admiten conforme a la regla de equivalencia/deprecación de RFC 5646 §3.1.5.
- Los campos futuros desconocidos se conservan e ignoran, conforme a RFC 5646 §3.1.2.

La salida incluye estados valid/valid-with-warnings/invalid, SHA-256/File-Date, cantidad de registros, recuento normalizado de Scope, contadores de errores/advertencias e issues por registro/campo. No sustituye la comprobación de procedencia/autenticidad del snapshot ni la validación del contenido lingüístico.

**Pruebas:** \`tests/language-subtag-registry-metadata.test.mjs\` usa una fixture sintética basada en entradas oficiales del registro con File-Date 2026-11-18 y referencias adelantadas. Cubre Scope, fechas, Macrolanguage, Suppress-Script, Preferred-Value, extlang, descripciones duplicadas, campos futuros y objetos falsificados. La conformidad con el registro oficial completo se mantiene como tarea de CI/release independiente.

**Referencias normativas:** RFC 5646 §§3.1.2–3.1.11 y el registro IANA con File-Date 2026-11-18.


## Cierre técnico LNG-001C — CI #46536089437

**Estado:** VALIDADA TÉCNICAMENTE EN CI para el alcance implementado.

**Commit de código y pruebas:** \`0698abdd6662032c47b0a2c42e495f3eeb3722ae\` (API, exports, 10 grupos de pruebas, documentación inicial); corrección de typing: \`a98f3b8216b0a778574aba3a56a1bf6711cfaa6a\`; ajustes finales de tests: \`a256a3e864218b87b1ddfc848c5ecff25dda5a8f\`.

**Workflow:** [Cross-area contract integration #46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437) — **SUCCESS**, ejecutado sobre \`a256a3e864218b87b1ddfc848c5ecff25dda5a8f\`.

- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Área 1: **842/842**; Área 2: **635/635**; Área 3: **1054/1054**.
- Integración real entre áreas: **21/21**.
- Fallos: **0**.
- Los 10 grupos nuevos de \`language-subtag-registry-metadata.test.mjs\` pasan dentro de la suite de Área 1.

**Límites explícitos:** los tests usan fixtures sintéticas, no una validación exhaustiva de las 49.334 líneas del snapshot oficial. No se ha autenticado ni fijado criptográficamente el origen del registro descargado, no se ha implementado autoactualización, ni se ha auditado cada campo y referencia de cada registro oficial. La validación no implementa detección de idioma, extracción lingüística, traducción ni cobertura operativa de 30 idiomas/870 direcciones. El benchmark de esta ejecución es el benchmark general del lector streaming y no mide el parser IANA.

**Próxima tarea:** ingestión controlada de un snapshot IANA oficial con hash/procedencia verificables, validación en modo auditoría del snapshot completo y reporte de excepciones por registro, sin que el parser adquiera acceso de red.


## LNG-001D — verificación contra un ancla confiable de snapshot

API pública: \`verifyIanaLanguageSubtagRegistrySnapshot(registryText, trustAnchor)\`. Comprueba el contenido recibido contra una referencia de confianza externa que fija URL canónica de IANA, File-Date, SHA-256 y cantidad total de registros. Después ejecuta LNG-001B y LNG-001C; solo devuelve estado \`matched\` y la instancia reutilizable del registro cuando coinciden todos los valores y la validación semántica es válida.

Estados:
- \`matched\`: texto parseable, File-Date/SHA-256/count coinciden exactamente con el ancla y metadata validation resulta válida.
- \`mismatch\`: el contenido parsea, pero File-Date, SHA-256 o recordCount no coinciden.
- \`rejected\`: ancla malformada/no oficial, estructura inválida o metadatos semánticamente inválidos.

**Límite de seguridad esencial:** el hash solo demuestra igualdad con el ancla recibida. El host debe obtener ese ancla desde configuración confiable, una versión firmada o un canal autenticado independiente. Calcular un hash del mismo texto no autentica su procedencia. La biblioteca no realiza HTTP, no sigue redirecciones, no descarga ni actualiza el snapshot y no confía en un \`sourceUrl\` arbitrario.

**Pruebas:** \`tests/language-subtag-registry-snapshot.test.mjs\` contiene 8 grupos con SHA-256 independiente vía Node crypto, igualdad, bytes alterados, File-Date/count distintos, origen no admitido, ancla inválida, parser rechazado y metadata inválida. CI pendiente.


## Cierre técnico LNG-001D — CI #46536733800

**Estado:** VALIDADA TÉCNICAMENTE EN CI para la comparación contra un ancla externa.

**Workflow:** [Cross-area contract integration #46536733800](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536733800) — **SUCCESS**, sobre commit \`47b2f916034e98ea72d21e7eb63bfe27b05214ed\`.

- Typecheck y build de áreas 1, 2 y 3: aprobados.
- Área 1: **850/850**; Área 2: **635/635**; Área 3: **1054/1054**.
- Integración real: **21/21**; fallos: **0**.
- Ocho grupos nuevos de \`language-subtag-registry-snapshot.test.mjs\` aprobados.

**Qué demuestra:** que el texto recibido coincide exactamente con un ancla externa en URL canónica, File-Date, SHA-256 UTF-8 y recordCount; que parser y validador de metadatos aceptan el snapshot; y que solo se expone la instancia reutilizable cuando todo coincide.

**Qué no demuestra:** no descarga ni verifica la conexión HTTP, la cadena TLS, los redirects ni la firma del ancla. La autenticidad depende de que el host proteja el ancla mediante configuración de build confiable, manifiesto firmado o canal autenticado independiente. No se ha fijado todavía un SHA oficial dentro del repositorio ni se ha procesado la copia oficial completa como fixture de conformidad. El benchmark de CI es el del lector streaming, no del verificador IANA.

**Siguiente tramo:** adquirir y fijar mediante proceso externo autenticado un manifest real para la versión oficial, ejecutar un audit completo sobre todos los registros y conservar el informe de excepciones; no introducir acceso de red dentro de esta API.


### Ajuste de Extended Language Range — RFC 4647 §2.2

La validación de \`Preferred-Value\` en registros \`grandfathered\` y \`redundant\` acepta componentes posteriores de 1 a 8 caracteres alfanuméricos, además de \`*\`, según RFC 4647 §2.2. Los componentes de un carácter permiten representar correctamente los singleton de extensión y el introductor \`x\` de private-use en una etiqueta completa. Se añade prueba de \`Tag: en-u-ca\` y \`Preferred-Value: en-u-ca\`.


## Revalidación LNG-001C — RFC 4647 §2.2

Se corrigió \`isIanaExtendedLanguageRange\`: los subtags posteriores al primer guion aceptan de 1 a 8 caracteres alfanuméricos o wildcard, no de 2 a 8. La regla corresponde a RFC 4647 §2.2 y cubre singleton como \`u\` y \`x\` en valores completos de registros \`grandfathered\`/\`redundant\`. Se añadió prueba sintética con \`Tag: en-u-ca\` y \`Preferred-Value: en-u-ca\`.

**CI:** [#46538259738](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538259738) — **SUCCESS**, commit \`e58ae9a9e28b129ad13c8494921b6d0f4f670aca\`. Typecheck/build de áreas 1/2/3 aprobados; Área 1 **851/851**, Área 2 **638/638**, Área 3 **1058/1058**, integración **21/21**, fallos 0.

La corrección mantiene el resto de los límites: el verificador de snapshot no descarga ni autentica el ancla; fixtures sintéticos no son auditoría exhaustiva de las 49.334 líneas del registro oficial.


## LNG-001E — CLI local de auditoría de snapshots

Se incorpora \`scripts/audit-iana-language-subtag-registry.mjs\` y el comando \`npm run audit:iana\`. La herramienta lee un snapshot UTF-8 local y un JSON de ancla externa, invoca \`verifyIanaLanguageSubtagRegistrySnapshot\` y emite un informe JSON sin incluir el contenido del registro.

Uso:

\`\`\`sh
npm run audit:iana -- ./data/language-subtag-registry.txt ./trust/iana-trust-anchor.json --report ./reports/iana-audit.json
\`\`\`

Formato del ancla (valores ilustrativos; no copiar el hash de ejemplo):

\`\`\`json
{
  "sourceUrl": "https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry",
  "fileDate": "YYYY-MM-DD",
  "sha256": "<64 hexadecimales>",
  "recordCount": 1
}
\`\`\`

El comando distingue éxito \`0\`, mismatch \`2\`, rechazo \`3\`, uso incorrecto \`64\`, JSON de ancla inválido \`65\`, archivo de entrada no disponible \`66\` y fallo al escribir informe \`73\`. El informe opcional se crea sin sobrescribir un archivo existente.

**Seguridad y procedencia:** la CLI no hace HTTP, no descarga ni actualiza el registro y rechaza UTF-8 inválido. No valida firmas digitales del manifiesto: el archivo de ancla debe llegar al host por configuración confiable, firma/canal autenticado o release controlada. Calcular un SHA del mismo snapshot no demuestra autenticidad. La herramienta ejecuta una validación completa en memoria y puede requerir memoria proporcional al límite del parser (16 Mi UTF-16 + objetos indexados); no es un streaming parser.

**Pruebas:** \`tests/language-subtag-registry-audit-cli.test.mjs\` contiene 5 grupos con Node built-ins únicamente. Estado de CI pendiente.


## Cierre LNG-001E — CI #46539262907

**Estado:** VALIDADA TÉCNICAMENTE EN CI.

**Commit funcional:** \`7c475508dda4f40d777de2785d6b0953f3f69116\`.  
**Workflow:** [Cross-area contract integration #46539262907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46539262907) — **SUCCESS**.

- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: **856/856**; Área 2: **638/638**; Área 3: **1061/1061**.
- Integración cruzada: **21/21**; fallos: **0**.
- Los cinco grupos de \`language-subtag-registry-audit-cli.test.mjs\` están incluidos en la suite de Área 1.

La CLI lee snapshot y ancla locales, valida UTF-8 estricto, ejecuta LNG-001D, emite informe JSON y puede escribirlo en una ruta nueva. No hace HTTP, no descarga, no actualiza ni verifica firmas. La herramienta no autentica la procedencia del ancla; esa obligación sigue en el proceso anfitrión. Aún no se ha ejecutado sobre una copia completa del snapshot IANA oficial con un manifest firmado.


## LNG-001F — auditoría íntegra del snapshot IANA 2026-11-18

Se añade un fixture completo congelado del Language Subtag Registry y una prueba offline que ejecuta el CLI real. La prueba exige coincidencia de File-Date, SHA-256 UTF-8, tamaño binario, total de registros, desglose de siete tipos, conteos Scope y cero incidencias de validación semántica. Los datos IANA se usan bajo CC0 1.0; el fixture no incorpora código ni dependencias de terceros y no forma parte del runtime.

**Procedencia:** el texto se materializó desde una copia espejo inmutable que declara origen IANA sin modificaciones; se contrastaron cabecera, registros de control y cierre contra el endpoint canónico en vivo. Esta corroboración no equivale a una firma digital ni autentica criptográficamente la adquisición. El pin versionado es un ancla de conformidad del test, no un manifiesto autenticado de producción.

**Archivos:** `fixtures/iana/2026-11-18/language-subtag-registry.txt`, `trust-anchor.json`, `SOURCE.md`, `tests/language-subtag-registry-official-snapshot.test.mjs`; el informe de la CLI incorpora `recordTypeCounts`.

**Cobertura esperada:** 9.298 registros — language 8.276, extlang 258, script 225, region 305, variant 141, grandfathered 26, redundant 67. Scope: individual 8.349, macrolanguage 63, collection 117, special 4, private-use 1. Bytes UTF-8: 732.254. SHA-256: `8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b`.

**Estado inicial:** IMPLEMENTADA_SIN_VALIDAR. La CI debe demostrar parseo y validación de todos los registros antes de promover LNG-001F.


## LNG-001F — clasificación explícita de advertencias del snapshot oficial

La primera auditoría completa permitió parsear los 9.298 registros, pero el validador detectó colisiones históricas de `Description`. La revisión de RFC 5646 §§3.1.5–3.1.6 distingue las colisiones de alias con sustitución de los registros deprecated que declaran expresamente que no tienen `Preferred-Value`: estos últimos no tienen mapeo de reemplazo y el motor no debe inventarlo. Además, las designaciones `AA`, `ZZ`, `QM..QZ` y `XA..XZ` comparten intencionalmente la descripción `Private use`, al estar reservadas para uso privado como regiones.

La API separa ahora:
- `valid`: cero errores y cero advertencias.
- `valid-with-warnings`: cero errores; todas las excepciones permanecen listadas y tipificadas.
- `invalid`: al menos un error estructural o de metadatos.

El informe conserva `issueCount` e incorpora `errorCount` y `warningCount`. El verificador de snapshot puede devolver `matched` si la huella/fecha/recuento coinciden y el validador queda en `valid` o `valid-with-warnings`; nunca acepta `invalid`.

**Advertencias conocidas en File-Date 2026-11-18:** 23 registros de idioma deprecated sin `Preferred-Value` que comparten descripción con el código vigente (agp, baz, bjq, daf, djl, duj, gji, kpp, kxu, lno, nbf, nlr, rmr, sap, sdm, sul, wgw, wiw, wit, wya, yen, yiy, zua); y cuatro designaciones regionales de uso privado (AA, ZZ, QM..QZ, XA..XZ). Total esperado: 27 advertencias, cero errores. No se generan sustituciones automáticas para los 23 idiomas sin Preferred-Value. Las colisiones con dos códigos activos o con Preferred-Value incompatibles siguen siendo errores.

**Pruebas:** se incorporan escenarios sintéticos para la advertencia por ausencia explícita de reemplazo, las cuatro regiones privadas y una colisión real de Preferred-Value que continúa siendo error. La prueba del snapshot completo exige 9.298 registros, las siete categorías, conteos Scope, 23+4 advertencias y cero errores. Typecheck/build y CI integrada del snapshot actualizado: pendientes hasta el resultado del commit más reciente.

**Interpretación:** `valid-with-warnings` no equivale a afirmar conformidad normativa perfecta de cada dato editorial del registro. Significa que la estructura y las reglas bloqueantes implementadas pasan, mientras las excepciones del origen permanecen visibles, reproducibles y sin canonización inventada.

## Cierre LNG-001F — snapshot IANA completo auditado en CI

**Estado:** VALIDADA TÉCNICAMENTE EN CI para el snapshot fijado 2026-11-18.

**Commit de test:** c92b741cb63deab47d4570d15b5fb8a6803b29ed.
**Workflow:** [#46542746088](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46542746088) — SUCCESS, sobre el snapshot documental 37e8043e837e015f13931cdabf2a294d985e85ee.

- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: 861/861; Área 2: 656/656; Área 3: 1075/1075.
- Integración real: 21/21; fallos: 0.
- El CLI se ejecutó sobre el fixture íntegro y confirmó File-Date 2026-11-18, SHA-256 8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b, 732.254 bytes UTF-8 y 9.298 registros.
- La auditoría de metadatos registró 0 errores y 27 advertencias: 23 registros de idioma deprecated sin Preferred-Value (no hay sustitución automática) y cuatro designaciones regionales reservadas para uso privado. Estado valid-with-warnings, verificación matched y contadores errorCount/warningCount en la CLI. Las colisiones de Preferred-Value incompatibles siguen siendo errores.
- Se añadieron regresiones para Preferred-Value de tipo variant (heploc -> alalc97), deprecated sin reemplazo, regiones privadas y colisiones incompatibles.

**Límite de confianza:** el test prueba igualdad con el pin del fixture; no autentica por firma la adquisición del snapshot ni convierte ese pin en trust anchor de producción. El host deberá obtener el snapshot por HTTPS con TLS validado y proteger su manifiesto mediante firma/configuración confiable. La validación no promueve detector de idioma, segmentadores específicos ni cobertura operativa de los 30 idiomas/870 direcciones.
