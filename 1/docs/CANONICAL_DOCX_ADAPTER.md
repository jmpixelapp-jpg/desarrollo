# Adaptador DOCX al modelo canónico

Módulo: src/canonical-docx-adapter.ts
API pública: buildCanonicalDocxImport(input)
Esquema del adaptador 1.2.0 cuando se recibe `auxiliaryStories` (1.1.0 retrocompatible sin ese campo); contrato común 1.0.0.
Estado: consumidor/validador DOCX 1.2.0 VALIDADO por CI integrada #46497860157; el productor de historias en el lector anfitrión todavía está pendiente.

## Propósito

Conectar el lector DOCX existente con los modelos canónicos de documento y libro. El adaptador no reabre ZIP, no vuelve a analizar OOXML y no duplica el parser de estilos. Recibe la salida ya extraída por el anfitrión y la valida antes de componer referencias y estructura serializable.

## Estructura preservada

- Párrafos y su orden, texto literal, offsets UTF-16 y separadores exactos de dos saltos LF.
- Estilo, ID/nombre del estilo y nivel de encabezado.
- Contenedor del párrafo: cuerpo o celda de tabla.
- Índices de tabla, fila y celda.
- Ruta OOXML del documento principal, índice de párrafo y rangos de marcado UTF-16.
- Saltos de página explícitos, saltos renderizados y propiedad page-break-before.

Los encabezados se exponen como style-backed-candidate; no se confirman como capítulo ni se crean contenedores chapter automáticamente. Cada candidato conserva dos rangos distintos: el rango UTF-16 del párrafo que contiene el título y el intervalo lineal que el lector asoció desde ese encabezado hasta el siguiente encabezado reconocido. Este segundo intervalo incluye el encabezado y el texto intermedio; no representa una jerarquía semántica ni confirma que el contenido sea un capítulo. Los metadatos de esos intervalos se contrastan uno a uno con los párrafos, títulos, niveles, orden y límites UTF-16. Si no hay estilos de encabezado, se valida el registro único de cobertura documental y no se crea un candidato. Los saltos marcan flujo/paginación declarada en el XML, no números de página fijos: la paginación visual depende del renderizador, fuentes y layout.

## Identidad y fuentes

La salida crea un documento derivado TXT por cuerpo DOCX con ID determinista <documentId>:body. Se conserva el byteLength del DOCX comprimido por separado del byteLength UTF-8 del texto derivado. El documento derivado debe ser UTF-8 sin BOM y mantener exactamente el texto que extrajo el lector.

Los offsets de texto son UTF-16 locales al snapshot derivado. Los offsets de marcado son UTF-16 sobre el XML fuente de word/document.xml o la ruta que haya entregado el lector; el adaptador los etiqueta explícitamente y no los mezcla con offsets de texto.

## Omisiones y estado parcial

El lector informa si omitió notas al pie, notas finales, encabezados, pies o comentarios. Si cualquiera está omitido, el resultado se marca `partial` y añade una advertencia por cada categoría. El adaptador no incorpora silenciosamente esos contenidos al cuerpo ni los descarta sin indicarlo.

La salida 1.1.0 conserva `omitted` y añade `auxiliaryCoverage` basado en los cinco indicadores heredados. En 1.2.0, si el lector entrega `source.auxiliaryStories`, el adaptador valida historias, bloques, IDs, rutas, offsets locales, anclas y estado por categoría; el resultado incorpora un sidecar `auxiliaryContent` separado del cuerpo. `not-reported` no demuestra ausencia. El contrato y los límites están documentados en [CANONICAL_DOCX_AUXILIARY.md](./CANONICAL_DOCX_AUXILIARY.md).

La auditoría del lector propietario y la propuesta para extraer estas historias sin duplicar OOXML se documentan en [PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md](./PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md).

## Validaciones y límites

Se comprueban tamaño del archivo, texto, párrafos, saltos de página y bytes de salida; identidad de proyecto/documento/revisión; snapshot derivado; texto y longitudes; pares sustitutos UTF-16; gaps y orden de párrafos; referencias uno-a-uno; rutas consistentes; geometría de tablas; rangos de saltos y monotonicidad; correspondencia exacta entre candidatos de encabezado e intervalos de lectura del lector. Entradas malformadas se rechazan mediante resultado tipado, sin excepciones accidentales.

- DOCX comprimido: máximo 20.000.000 bytes.
- Texto leído: máximo 100.000.000 unidades UTF-16.
- Párrafos: máximo 250.000.
- Saltos de página: máximo 100.000.
- Snapshot TXT derivado: máximo 64 MiB UTF-16 y 64 MiB UTF-8.

## Pruebas

42 escenarios propios positivos/adversos cubren identidad/revisión, salida de documento y libro, párrafos, estilos, encabezados candidatos y sus intervalos de lectura, tablas/celdas, referencias OOXML, offsets locales, saltos, archivos/bytes derivados, cada categoría de omisión, cobertura explícita, parcialidad, entradas malformadas, límites e inmutabilidad.

Evidencia histórica local del harness parcial: Node 22.16.0 y TypeScript 5.8.3; 113/113 casos combinados del snapshot anterior. No representa el checkout íntegro ni verifica TypeScript ^5.9.3. La validación vigente de ING-027 es la CI integrada descrita al final de este documento.

## Validación CI de ING-023 — 2026-11-30

CI integrada: [#46464335369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464335369), snapshot `24bde48eb997cff97b7c670ef72bf6b5be531ff1`. Typecheck/build de las áreas 1, 2 y 3: aprobados; suite de Área 1: aprobada; suite de Área 2: aprobada; integración real cruzada: aprobada. La ejecución global terminó en `failure` porque el paso de pruebas unitarias de Área 3 falló. Por ello, ING-023 queda validada en su área propietaria, pero no se presenta el workflow completo como verde.


## Evidencia de CI de esquema 1.1.0 — validación parcial

El workflow [#46468704593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46468704593), sobre el commit `aaec803896dc04d193e104af573f6119f0ed8af8`, completó typecheck y build de Área 1 y Área 2. La compilación de Área 3 falló por errores TypeScript ajenos a DOCX (`setupById` frente a `setupsById` en dos referencias y una clave ausente en el mapa de tipos). Como la CI condiciona las suites a que las tres áreas compilen, las pruebas unitarias de Área 1 y la integración cruzada fueron omitidas. La extensión 1.1.0 no queda validada hasta repetir suite y CI completa.


## Resultado de validación del esquema 1.1.0

La CI [#46469157319](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469157319) terminó `success` sobre el snapshot `aefcabf18b28d62cf59bfc266952d3821c3515d9`. Typecheck/build 1/2/3 aprobaron; suites: Área 1 543/543 (incluye las cinco regresiones auxiliares nuevas), Área 2 495/495, Área 3 890/890; integración 20/20. Los detalles de los benchmarks y la distinción entre el adaptador validado y la extracción auxiliar pendiente están en el estado y bitácora de Área 1.

## Validación integrada más reciente — CI #46469633686

- **Snapshot:** `5ad3a6a874555890370c23866441323ac7b70029`; workflow [Cross-area contract integration #46469633686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469633686), resultado **success**.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **543/543**; Área 2 **495/495**; Área 3 **895/895**; integración real **20/20**.
- **Regresiones DOCX:** casos 120–124 (footnotes, endnotes, headers, footers y comments) y caso 125 (cobertura `not-reported`) aprobados.
- **Benchmarks Área 1 en ese runner:** ASCII 16 MiB **15,22 MiB/s**; ASCII 64 MiB **16,41 MiB/s**; UTF-8 mixto 16 MiB **63,79 MiB/s**; consumidor lento 1 MiB **10,64 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque pendiente y cero al final. Son cifras del runner, no garantías universales.
- **Resultado:** la extensión DOCX 1.1.0 permanece VALIDADA. La extracción efectiva de historias auxiliares sigue siendo una dependencia distinta del lector anfitrión.


## ING-027 — historias auxiliares DOCX como sidecar (esquema 1.2.0)

El adaptador acepta opcionalmente \`source.auxiliaryStories\` con cinco categorías y estados \`extracted\`, \`partial\`, \`not-present\`, \`omitted\` y \`not-reported\`. El esquema común permanece 1.0.0. Sin la propiedad opcional se mantiene el resultado 1.1.0; con ella, el resultado pasa a 1.2.0 e incluye \`auxiliaryContent\`.

El validador conserva notas, notas finales, encabezados, pies y comentarios fuera de \`document.text\`. Cada historia tiene ID, orden, parte, relación opcional, texto, bloques y anclas tipadas. Los offsets de bloques son locales al XML de la historia; las anclas del cuerpo apuntan al texto y al XML principal; los encabezados/pies apuntan a sección, variante y herencia.

La extensión no extrae XML ni modifica el lector anfitrión. El productor del sidecar sigue pendiente de la coordinación documentada en \`PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md\`.


## Validación CI de ING-027 — 2026-11-30

CI [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), commit de implementación \`a0b599141c5cabd15c2db1b3c17ce29f6009280c\`, resultado **SUCCESS**.

- Type-check y build de las áreas 1/2/3: aprobados.
- Área 1: **611/611**; incluye la suite DOCX de **42/42** y la suite del puente de **18/18**.
- Área 2: **546/546**.
- Área 3: **989/989**.
- Integración real entre áreas: **21/21**.
- Resultado: ING-027 VALIDADA para el consumidor DOCX 1.2.0, sidecar normalizado, cobertura, offsets, anclas y límites con fixtures serializables.

**Límite:** la CI valida el contrato consumidor de Área 1. No ejecuta el parser propietario ni demuestra que \`readNarrativeDocxFile\` ya emita \`source.auxiliaryStories\`. La producción de historias desde relaciones/partes OOXML permanece pendiente de coordinación con el propietario del lector.
