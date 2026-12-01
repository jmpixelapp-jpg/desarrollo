# Regla permanente de creación propia y trazabilidad de datos — AUT-DATA-30

**Ámbito:** Área 1, adquisición/preparación de datos en los 30 idiomas y 97 variantes objetivo.  
**Fecha de adopción:** 2026-12-01.  
**Origen:** instrucción expresa del propietario: «cualquier cosa que necesites la creas tu; deja esto bien documentado».  
**Alineación:** PROPIO-01 y G-DATA-30.  
**Estado:** regla operativa vigente; no modifica por sí sola los criterios de aprobación de los paquetes.

## 1. Orden permanente del propietario

Cuando falte un texto, ejemplo, muestra, catálogo, fixture, archivo de referencia propio, esquema, generador, test, verificador o documento necesario para avanzar, el responsable de esta carpeta debe **crearlo directamente** dentro de `1/`, en vez de detener el trabajo para pedir al usuario que aporte ese material.

La orden autoriza a redactar y desarrollar material original para el proyecto en los 30 idiomas y sus variantes, y a construir el código propio necesario para prepararlo, validarlo, preservarlo y documentarlo. No se debe convertir esta autorización en una excusa para esperar corpus externos, ni volver a pedir al usuario los mismos datos ya definidos en el repositorio.

## 2. Restricción de originalidad

- Crear texto y datos nuevos para el Motor Literario; no copiar, raspar, importar ni traducir contenido de corpus, diccionarios, libros, sitios, datasets o bases de terceros.
- No usar software, bibliotecas, modelos preentrenados, SDK, servicios, APIs ni binarios de terceros como capacidad del producto.
- No declarar que un texto es traducción de una fuente inexistente. Los textos nuevos deben llevar `translatedFrom: null` y `externalTextCopied: false`.
- No atribuir material a personas, editoriales, instituciones, hablantes, comunidades o fuentes que no lo hayan creado realmente.
- No inventar contratos, cesiones, titulares independientes, fechas de adquisición, licencias, revisores, adjudicaciones, permisos de privacidad ni pruebas de custodia.
- Mantener toda la producción y documentación bajo `1/`; los datos nuevos se crean en `data/own-language-packs/drafts/` hasta que cumplan el intake y los criterios de aceptación.

## 3. Procedencia obligatoria del material creado por IA

Cada lote debe registrar, como mínimo:
- ID estable y versión de lote.
- Código base y etiqueta BCP 47 exacta de la variante.
- Script ISO 15924 y dirección declarados como candidatos, no como detección automática.
- Familia y clase de dato.
- Contenido original y fecha de redacción.
- `authorship.status = assistant-authored-original-draft` (o el estado equivalente definido por su contrato).
- Declaración de que se escribió específicamente para Motor Literario, no se copió de una fuente externa y no se tradujo desde otra obra.
- Estado separado de revisión lingüística, regional, derechos, privacidad, gold y aptitud empírica.
- ByteLength y SHA-256 calculados sobre los bytes exactos del archivo, más verificador y pruebas cuando proceda.

La procedencia describe lo que ocurrió realmente. No reemplazarla por etiquetas como `human-authored`, `empirical`, `licensed` o `approved` si no existe evidencia para ellas.

## 4. Cuatro clases que nunca se deben confundir

| Clase | Qué es | Qué permite afirmar |
|---|---|---|
| Borrador original asistido | Texto creado expresamente por el asistente para el proyecto | Existe contenido original candidato; requiere revisión |
| Recurso propio revisado | Material creado para el proyecto y posteriormente revisado con evidencia competente | Puede aspirar a integrarse como recurso funcional según su contrato |
| Corpus empírico humano | Documentos auténticos de fuentes humanas independientes, con custodia y permisos demostrados | Puede satisfacer requisitos empíricos cuando cumple sus mínimos |
| Gold adjudicado | Anotaciones de evaluación revisadas por las personas exigidas y con adjudicación trazable | Puede servir como referencia gold tras aprobar su contrato |

Un texto generado por IA es contenido original redactado, no un documento humano independiente ni evidencia de uso social real. No debe contarse como corpus empírico, gold adjudicado ni muestra representativa de dialecto por el mero hecho de estar escrito en esa lengua.

## 5. Revisión, derechos y privacidad

La IA autora puede ejecutar controles mecánicos sobre JSONL, Unicode, códigos, scripts declarados, IDs, duplicados, longitudes, hashes, integridad, estructura, cobertura de etiquetas y consistencia interna. También puede señalar dudas lingüísticas para revisión.

La IA autora no puede:
- presentarse a sí misma como dos revisores humanos independientes;
- acreditar competencia nativa de personas no consultadas;
- fabricar evidencia jurídica o de titularidad;
- certificar que una variante dialectal representa a una comunidad;
- dar por adjudicado un gold que no tuvo revisión independiente.

Por defecto, el material asistido conserva revisión nativa/regional pendiente, derechos pendientes de confirmación del propietario y privacidad pendiente hasta que el proceso correspondiente tenga evidencia. La instrucción de crear contenido es autorización operativa de producción, pero no inventa contratos ni sustituye comprobaciones legales aplicables.

## 6. Relación con G-DATA-30

AUT-DATA-30 elimina la espera innecesaria para producir material original; **no rebaja G-DATA-30**. No se promueven borradores al manifiesto funcional si no satisfacen el contrato de su familia. No se eliminan los mínimos por variante, las comprobaciones de integridad, los controles de privacidad ni las condiciones de gold/corpus.

El progreso debe informar dos contadores distintos:
1. producción original creada y verificada mecánicamente;
2. recursos aprobados para uso offline y paquetes READY_OFFLINE.

Nunca sumar el primero al segundo. No iniciar LNG-012 como prioridad hasta cerrar formalmente G-DATA-30.

## 7. Cobertura por idioma y variante

Crear primero por etiqueta objetivo, no solo por código base. El catálogo operativo vigente exige 30 idiomas y 97 etiquetas de variante. Un dato del tag base no cubre automáticamente sus variantes; cada archivo indica explícitamente qué tags representa. Mantener separadas escrituras y direcciones diferentes: Hans/Hant, japonés, Hangul, Devanagari, Bengali, árabe/urdu/persa, hebreo, tailandés, tamil y textos mixtos.

Si una diferencia regional no puede redactarse con seguridad, crear un candidato y escribir la limitación; no afirmar que es una norma regional confirmada.

## 8. Procedimiento de cada entrega

1. Consultar instrucciones, prioridad, manifiestos y cobertura en el HEAD actual de `main`.
2. Identificar la primera brecha P0 sin datos.
3. Redactar/crear el lote original, dentro de `drafts/`.
4. Registrar procedencia, estado pendiente y límites.
5. Añadir verificador determinista y pruebas positivas/negativas.
6. Ejecutar typecheck/build/pruebas disponibles; registrar fallos preexistentes por separado.
7. Documentar el lote en guía, README, estado, plan y bitácora.
8. Publicar solo rutas `1/**` en `main`, integrando primero cualquier commit concurrente.
9. No atribuir a un commit pruebas que no se ejecutaron sobre ese commit.

## 9. Primera aplicación

La instrucción se aplica desde LNG-011B.18. Se creó un texto candidato original por cada una de las 67 variantes regionales adicionales, separado de los 30 códigos base, con revisión pendiente. Lote y auditoría: `data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl`, `scripts/verify-own-regional-variant-seeds.mjs` y `tests/own-regional-variant-seeds.test.mjs`.

**Estado de primera aplicación:** 67/67 variantes adicionales representadas en borrador; no son corpus empírico, no se registran en manifiestos y no abren G-DATA-30.


## Tercera clase de lote — ampliación de variantes

LNG-011B.19 añadió micro-narrativa y diálogo para cada una de las 67 variantes regionales adicionales, sobre el párrafo creado en LNG-011B.18. La colección base y regional suma 291 borradores para 97 tags. Esta cantidad indica producción original asistida, no independencia documental, corpus empírico ni aprobación lingüística. Todos los estados de revisión siguen pendientes.


## Tercera aplicación AUT-DATA-30 — sondas de grafemas

LNG-011B.21 incorpora 402 sondas originales asistidas para `grapheme-segmentation`, seis clases por cada una de las 67 variantes regionales adicionales. Cada fila registra texto, clusters candidatos y offsets UTF-16. El material permanece `assistant-authored-original-draft`, con revisión pendiente, `goldStatus=not-gold` y `empiricalCorpusStatus=not-empirical-corpus`.

Los controles estructurales no demuestran que los límites sean normativos; no se deben presentar como gold ni usar para declarar un segmentador validado. El lote no se incorpora a manifiestos ni modifica G-DATA-30.
