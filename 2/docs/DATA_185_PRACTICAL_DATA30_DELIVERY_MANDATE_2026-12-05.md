# DATA-185 — mandato vinculante de desarrollo práctico DATA-30

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Política de permisos:** `OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05`  
**Prioridad:** implementación ejecutable, adquisición de material humano real y producción de datos preparados.

## Mandato inequívoco

**DATA-30 se está desarrollando en su parte práctica. El producto que debe construirse es un sistema real, ejecutable y reproducible de corpus, adquisición, preparación, calidad, trazabilidad y validación de escritos en 30 idiomas base y 97 variantes/tags.** No basta con describir procesos, declarar objetivos, ampliar matrices, ejecutar pruebas vacías ni comprobar repetidamente permisos o workflows.

Los seis componentes siguientes son el alcance obligatorio:

1. **Corpus:** escritos originales del proyecto en los 30 idiomas y 97 variantes. Cada documento conserva origen, idioma original, tag BCP 47, autoría y estado de revisión. Los originales humanos propios no se sustituyen por textos sintéticos, traducciones ni obras externas.
2. **Adquisición:** mecanismos ejecutables para recibir, identificar y preparar escritos desde archivos/JSONL y fuentes humanas externas autorizadas. Deben operar sobre documentos reales; crear workspaces vacíos o mostrar catálogos no cuenta como adquisición.
3. **Preparación:** procesamiento verificable de UTF-8, Unicode, estructura documental, párrafos, diálogos, puntuación y segmentación. Se preservan los bytes originales y se producen vistas derivadas versionadas; nunca se normaliza silenciosamente la fuente.
4. **Calidad:** controles funcionales de integridad, duplicados, documentos incompletos, advertencias y diagnósticos lingüísticos. Los diagnósticos identifican el documento/tag y explican sus límites; detectar una escritura no demuestra por sí solo la lengua o variante.
5. **Trazabilidad:** procedencia, idioma, variante, autoría, versiones, metadatos, transformaciones y hashes SHA-256 ligados a cada documento y artefacto preparado.
6. **Validación real:** pruebas automatizadas, compilación y workflows de GitHub Actions que ejerciten adquisición y procesamiento con material real autorizado. Las fixtures sintéticas sirven para regresiones, no acreditan corpus. Los workflows no deben limitarse a checks de política.

## Separación obligatoria de materiales

- **Corpus original humano propio:** escritos creados originalmente por autores del proyecto, con declaración de autoría, derechos y privacidad, recibidos por DATA-178/179/180. Solo estos documentos pueden contarse como corpus humano original propio.
- **Corpus humano externo autorizado:** obras de terceros PD/CC0 o con licencia compatible, adquiridas dentro del alcance autorizado. Conservan procedencia y derechos, se mantienen en staging privado cuando corresponda y no cuentan como autoría propia.
- **Material asistido por IA y fixtures sintéticos:** inventarios separados; no cuentan como corpus humano original ni como evidencia lingüística nativa.

La autorización general del propietario para adquirir material humano externo ya existe. No volver a solicitarla. Revisar cada obra, edición, traducción/transcripción, compilación, licencia, jurisdicción, privacidad y términos de acceso. Si una fuente concreta falla, retener esa fuente y avanzar con otras; no detener DATA-30 completo.

## Qué se considera avance práctico

Cada incremento debe entregar una mejora tangible en los componentes 1–5: un adaptador que descarga/recibe documentos; un intake que persiste documentos; un transformador que prepara contenido; un detector de calidad que produce diagnósticos accionables; o un mecanismo de trazabilidad que guarda manifiestos, hashes y versiones. Incluir pruebas/build/workflow cuando corresponda.

**No registrar como avance principal** una tanda dedicada únicamente a comprobar permisos, cambiar expectativas de tests, repetir auditorías sin nuevos datos, ejecutar CI sin operaciones de adquisición, regenerar matrices o crear documentación sin modificar una capacidad ejecutable. La documentación acompaña cada entrega práctica; no la reemplaza.

## Estado concreto al 5 de diciembre de 2026

- Existe intake propio JSONL mediante `ingest:source-corpus-jsonl`, con validación de manifiesto, UTF-8, bytes, SHA-256, procedencia, tag, particiones, estructura y observaciones del texto. La persistencia privada exige controles de autoría del intake.
- El inventario local de 1.940 escritos en 30 idiomas/97 tags está clasificado explícitamente como **asistido por IA**, no humano; es útil para regresión de software, pero no acredita corpus humano original propio.
- DATA-163 contiene actualmente **27 obras humanas externas aprobadas para pruebas privadas en 27 idiomas base**: ar, bn, cs, de, el, en, es, fa, fr, he, hi, it, ja, ko, nl, no, pl, pt, ru, sv, ta, th, tr, uk, ur, vi y zh. Los 25 registros de GitHub se fijan al commit `9b46e42725b2a7409d057eed93498682a3801099`; además hay una fuente Tamil Wikisource y una sueca Litteraturbanken. Cada obra conserva autoría, edición, fuente, idioma original y revisión de derechos. En todas se cuenta solo el código base; por ejemplo, de-DE se contabiliza como de y zh-Hans como zh.
- **Faltan tres idiomas base en el lote externo actual: da, id y ro.** Las 67 variantes regionales aún requieren fuentes/escritos con evidencia específica; no se acreditan por inferencia desde una obra del idioma base.
- El comando `npm --prefix 2 run acquire:human-test-batch -- --sample all` ejecuta los adaptadores reales del catálogo (27 recursos), con workspace privado por obra, manifiesto y hash; después ejecuta `prepare:human-test-corpus`.
- La preparación crea `prepared/data30-prepared-v1.jsonl`: NFC/LF derivado, párrafos, candidatos de oración, spans citados, posibles marcadores de diálogo sin atribuir hablantes, citas abiertas/cierres sin pareja, párrafos duplicados, finales incompletos, métricas Unicode/grafemas/unidades/puntuación, advertencias y hashes de fuente/derivado. El original no se sobrescribe.
- **No se afirma que el lote de 27 haya sido ejecutado ni que las obras estén descargadas en esta sesión.** La limitación de red de este entorno impide hacer la primera ejecución de adquisición aquí. Tampoco se afirma cobertura humana propia 30/30, cobertura regional 97/97, ni aceptación gold.

## Entregas inmediatas

### A. Adquisición real y ampliación de cobertura

1. Ejecutar `npm --prefix 2 run acquire:human-test-batch -- --sample all`.
2. Conservar las obras en `2/.private-human-test-corpus/` o en el directorio privado indicado; cada muestra tiene staging independiente.
3. Corregir en los adaptadores cualquier fallo real de descarga, extracción o preparación.
4. Ampliar el catálogo con obras aprobadas para los 23 idiomas base restantes y, después, con las 97 variantes exactas cuando exista evidencia lingüística/regional. No asignar tags por geografía ni por etiquetas ambiguas.

### B. Documentos propios y procesamiento

1. Recibir originales propios reales en JSONL mediante `ingest:source-corpus-jsonl` y el intake firmado.
2. Preparar vistas derivadas sin alterar bytes de origen: UTF-8/Unicode, estructura, párrafos, diálogos, puntuación y segmentación.
3. Persistir recibos y manifiestos con procedencia, versiones y hashes.
4. Hacer que los diagnósticos de calidad identifiquen documento/tag, advertencias, omisiones y causas concretas de estado completo/parcial.

### C. Validación que sirve al producto

1. El workflow de adquisición ejecuta los adaptadores y produce informe agregado sin texto fuente.
2. Los workflows de PR ejecutan build y regresiones de componentes; no sustituyen la adquisición.
3. Cada workflow distingue `acquired`, `prepared`, `partial`, `failed` y `not-run`; un paso skipped no es una adquisición exitosa.
4. Informar por separado idiomas con descargas reales, tags con evidencia propia, documentos adquiridos/preparados, completos/parciales, duplicados, fallos y revisión humana pendiente.

## Comandos operativos

```bash
npm --prefix 2 run acquire:human-test-batch -- --sample all
npm --prefix 2 run acquire:human-test-batch -- --sample ta-arignan-cc0
npm --prefix 2 run ingest:source-corpus-jsonl -- --manifest ./mi-recurso.json --input ./mis-originales.jsonl --pretty
npm --prefix 2 run prepare:original-intake
npm --prefix 2 run audit:original-intake -- --project-id DATA30-INTAKE-LOCAL
```

Los textos externos permanecen separados del corpus original propio. Ningún ejemplo operativo inventa autor, declaración, firma ni revisión.

## Bitácora obligatoria

Registrar en `BITACORA_DE_DESARROLLO.md`, `INDICE_OPERATIVO.md` y esta ficha: commit, scripts/datos afectados, documentos realmente recibidos, idiomas/tags cubiertos, preparación aplicada, manifiestos/hashes, advertencias/fallos, comandos ejecutados, resultado exacto y siguiente entrega práctica. No reemplazar conteos de documentos reales por conteos de tests o slots configurados.

## Referencias

- [DATA-178 — procedimiento de adquisición y preparación](DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md)
- [DATA-184 — corrección de permisos](DATA_184_OWNER_AUTHORIZED_HUMAN_CORPUS_POLICY_ALIGNMENT_2026-12-05.md)
- [DATA-163 — corpus humano externo privado](DATA_163_OWNER_AUTHORIZED_PD_CC0_HUMAN_TEST_CORPUS.md)
- [Matriz de cobertura 30/97](MATRIZ_COBERTURA_30_IDIOMAS.md)
