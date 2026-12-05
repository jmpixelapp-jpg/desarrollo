> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan simultáneamente. Ningún gate de una carpeta impide iniciar o continuar el desarrollo independiente de otra. Los gates condicionan únicamente la aceptación de cada área y las integraciones que necesiten entradas concretas. Las instrucciones históricas secuenciales de este documento quedan sustituidas. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

# Guía maestra de documentación y continuidad — Carpeta 1

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Ruta:** `1/GUIA_MAESTRA_DOCUMENTACION.md`  
**Área:** 1 — ingesta, lectura y comprensión estructural (`ingestion`)  
**Rama de trabajo:** `main`  
**Última consolidación:** 2026-12-01 (fecha local de referencia del proyecto; GitHub puede mostrar marcas UTC del día siguiente).  
**Implementación:** TypeScript / JavaScript ESM.  
**Alcance de este documento:** índice operativo y estado de continuidad. No reemplaza especificaciones técnicas ni acredita capacidades por sí solo.

---

## 1. Propósito y regla de verdad

Este documento permite que una sesión nueva —humana o de IA— pueda retomar el trabajo sin reconstruir decisiones desde conversaciones anteriores. Reúne el orden de lectura, la ubicación de las fuentes de verdad, el estado de adquisición lingüística, el mapa del código, las evidencias de validación y el siguiente paso obligatorio.

**Regla principal:** un estado solo se considera completado cuando existen el recurso o código correspondiente, sus metadatos y procedencia, las pruebas pertinentes y una evidencia verificable de validación. Un inventario de candidatos no es una adquisición; un test sintético no es un corpus real; una compilación no prueba calidad lingüística; una CI exitosa no demuestra cobertura de los 30 idiomas si esa cobertura no forma parte de la prueba.

Los registros son acumulativos. No borrar ni reescribir hitos anteriores para hacer que el historial parezca más avanzado. Cuando una auditoría corrige un dato, conservar el antecedente y añadir la corrección con fecha, alcance y evidencia.

## 2. Orden de lectura al entrar en la carpeta

Leer siempre en este orden:

1. `INSTRUCCIONES_IA.md`: mandato obligatorio de cada sesión.
2. `docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md`: qué contenido debe producirse ahora y cómo medirlo.
3. Este archivo: mapa documental, estado vigente y continuidad.
4. `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`: lista de 30 idiomas, 97 variantes, familias y gates.
5. `data/own-language-packs/README.md` y `data/own-language-packs/drafts/README.md`: contenido existente y reglas de producción.
6. `docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md`: contrato de recurso y criterios para integrarlo/aprobarlo.
7. `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`: referencia histórica de fuentes candidatas; no es la tarea automática de una nueva sesión.
8. `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md` y `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`: catálogo oficial y cobertura.
9. `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`: contexto técnico, no prioridad de contenido.
9. `ESTADO_Y_PROGRESO.md` y `PLAN_DE_TRABAJO.md`: situación operativa y siguiente tarea.
10. `BITACORA_DE_DESARROLLO.md`: historial cronológico y evidencias anteriores.
11. Solo después, leer el documento técnico de la capacidad y el código/pruebas directamente relacionados con la tarea elegida.

Si un resumen contradice la especificación de prioridad o una evidencia de CI, no asumir: comprobar el commit, el archivo y el alcance de la prueba; después documentar la resolución.

## 3. Prioridad absoluta vigente: obtener primero los datos de 30 idiomas

El mandato del usuario tiene este orden inalterable:

- **Primero:** completar la adquisición, revisión de derechos, verificación, normalización no destructiva, empaquetado y documentación de datos para los 30 idiomas.
- **Después:** una vez que los 30 paquetes superen G-DATA-30, empezar la fase de interpretación lingüística correcta de esos mismos idiomas.

La lista oficial y su orden se mantienen en `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md` y `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md`. Esas dos referencias son la fuente de verdad; no copiar una lista distinta ni cambiar denominaciones, códigos u orden en documentos secundarios.

### Estado de corte documental

| Indicador | Estado acreditado | Qué significa |
|---|---:|---|
| Idiomas del catálogo | 30/30 | Identificadores base registrados; no significa que existan datos reales completos. |
| Treebanks candidatos en UD 2.19 | 30/30 | Hay al menos una ruta candidata por idioma; falta auditar cada repositorio y sus derechos. |
| Paquetes lingüísticos completos, locales y aprobados | **0/30** | Ningún paquete ha superado el proceso de adquisición y aprobación. |
| Recursos con derechos definitivos aprobados para este proyecto | **0 acreditados** | La disponibilidad pública o gratuita no prueba permiso de uso/redistribución. |
| Corpus reales con gold revisado e incorporados | **0 acreditados** | Los fixtures sintéticos actuales solo prueban contratos e integridad técnica. |
| Gate G-DATA-30 | **BLOQUEADO** | No se puede promover la fase de interpretación. |
| LNG-012 — interpretación multilingüe | **Desarrollo paralelo; aceptación pendiente** | Desarrollar en Carpeta 3 con contratos disponibles; integrar progresivamente cuando existan entradas reales. |

Este conteo es deliberadamente conservador. No contar como adquisición los códigos BCP 47, perfiles `metadata-only`, etiquetas de escritura, `Intl.Segmenter`, listas pequeñas de palabras, reglas manuales, fixtures sintéticos ni manifiestos que describen datasets todavía ausentes.

### Fases y criterio de avance

| Fase | Alcance | Estado al corte | Condición para avanzar |
|---|---|---|---|
| LNG-011A | Inventario de fuentes, licencias, variantes y brechas | **Parcial**: reconocimiento inicial documentado | Auditoría individual de cada repositorio/dataset, licencia de anotación y texto fuente, tamaño, particiones y variante. |
| LNG-011B | Adquisición local y empaquetado | **No iniciada como adquisición aprobada** | Solo incorporar componentes cuyo uso, almacenamiento y distribución estén autorizados; conservar original, manifestar transformaciones y calcular SHA-256. |
| LNG-011C | Corpus reales, gold y evaluación | **No acreditada** | Datos representativos por idioma/variante, anotación revisada, derechos confirmados y particiones sin fuga. |
| LNG-011D | Auditoría total y cierre G-DATA-30 | **Bloqueada** | Evidencia reproducible de que cada una de las 30 fichas cumple todos los criterios. |
| LNG-012 | Interpretación lingüística correcta | **Desarrollo en paralelo** | Aceptación integrada según evidencia por idioma y fenómeno; no esperar para desarrollar. |

**Siguiente tarea concreta:** producción de contenido nuevo para los idiomas según AUT-DATA-30: cuatro textos nuevos por cada uno de los 30 idiomas base (120 filas), luego ampliación específica para las 67 variantes y recursos de morfología/sintaxis. LNG-011A.2 queda como antecedente del inventario externo, no como tarea a repetir al recibir «continúa».

## 4. Familias de datos que deben cubrirse

La adquisición completa no se reduce a un corpus sintáctico. La matriz debe registrar, cuando corresponda y con cobertura explícita por idioma y variante:

1. Identidad del idioma, etiquetas BCP 47, locales y variantes.
2. Escritura, ortografía, inventarios de caracteres, diacríticos y formas Unicode.
3. Segmentación de grafemas, palabras, oraciones y estructuras pertinentes, incluyendo escritura sin espacios.
4. Léxico: lemas, formas flexionadas, expresiones multipalabra, locuciones, colocaciones e idiomatismos.
5. Morfología: categorías, rasgos, paradigmas, flexión y derivación.
6. Sintaxis: gramáticas descriptivas, POS y estructuras anotadas según disponibilidad.
7. Puntuación, tipografía, números, fechas y convenciones regionales.
8. Nombres propios, transliteración y conservación de formas originales.
9. Variación geográfica, social, histórica y de registro, sin fusionar variantes incompatibles.
10. Corpus representativos de narrativa, diálogo, prosa general, no ficción y otros géneros definidos.
11. Gold para evaluación con anotaciones revisadas y particiones sin fuga.
12. OCR/texto visual cuando sea necesario, con imágenes y transcripciones de referencia autorizadas.
13. Procedencia, licencia, atribución, versión, fecha, checksum, formato, tamaño, cobertura y limitaciones.

Cada familia debe distinguir: disponible, candidata, aprobada, adquirida, validada, parcial o ausente. “No existe”, “no se encontró” y “no se permite usar” son resultados documentables, no motivos para inventar datos ni marcar cobertura completa.

## 5. Inventario de fuentes y límites ya documentados

El archivo `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md` contiene la tabla de treebanks UD 2.19 por cada idioma. La revisión inicial también registra fuentes candidatas de otras familias:

- **Universal Dependencies 2.19:** candidata para POS, rasgos morfológicos y dependencias. Cada treebank es independiente; las licencias son heterogéneas y los derechos del texto fuente pueden diferir de los de las anotaciones.
- **Unicode CLDR 49:** candidata para locales y convenciones de internacionalización; cobertura variable por ruta/locale. No sustituye léxicos o corpus gramaticales.
- **Open Multilingual Wordnet:** candidata para recursos léxico-semánticos; cobertura y licencia deben auditarse por componente y proyecto de origen.
- **OPUS-100:** recurso paralelo de apoyo, inglés-céntrico y no balanceado; no cubre por sí solo los 870 pares direccionales ni constituye corpus monolingüe completo.
- **Mozilla Common Voice:** posible recurso suplementario de voz/transcripción; no equivale a prosa literaria y la licencia debe verificarse en el dataset concreto.

**Conclusión vigente:** son pistas para una auditoría, no fuentes aprobadas. El reconocimiento inicial no descargó ni incorporó datasets, no calculó checksums de paquetes locales ni aprobó derechos finales. Cualquier cambio en esos contadores exige evidencia nueva y registro por recurso e idioma.

## 6. Mapa del código y de las pruebas en esta carpeta

La implementación de producto está en `src/`, en TypeScript estricto y ESM:

- **Entrada y contrato público:** `src/index.ts`.
- **Lectura de texto y streaming:** `text-document-reader.ts`, `text-document-stream-reader.ts`, `byte-utf16-offset-map.ts`.
- **Integridad y segmentación estructural:** `extraction-integrity-audit.ts`, `structural-segmenter.ts`.
- **Modelos canónicos y composición:** `canonical-document-model.ts`, `canonical-book-model.ts`, adaptadores de EPUB/DOCX/PDF y puente del lector anfitrión.
- **Unicode y escritura:** normalización reversible, auditoría de grafemas, perfil de script/dirección y perfiles de libro/documento/OCR.
- **Idioma y corpus:** catálogo, perfiles runtime, registro BCP 47/IANA, candidatos de evidencia, segmentación por oración, variantes, manifiesto y evaluación de corpus.
- **OCR/PDF local:** modelo de evidencia OCR, perfiles de escritura OCR y orquestador/rasterizador PDF. Contratos y planificación no equivalen a disponer de un motor OCR o renderer PDF operativo.

Las regresiones están en `tests/*.test.mjs`; el benchmark reproducible del lector streaming está en `bench/stream-reader-benchmark.mjs`; la auditoría del registro IANA está en `scripts/audit-iana-language-subtag-registry.mjs`, con fixture bajo `fixtures/iana/`.

La documentación específica de cada módulo vive en `docs/`. Leer siempre el documento técnico antes de cambiar una API o su semántica. No crear implementaciones paralelas si el anfitrión ya ofrece un lector reusable: consultar primero `docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md` y `docs/HOST_READER_CANONICAL_BRIDGE.md`.

## 7. Validación: cómo declarar un resultado

Configuración y comandos definidos en `package.json`:

- `npm run typecheck`: comprobación TypeScript sin emitir archivos.
- `npm run build`: compilación TypeScript.
- `node --test tests/*.test.mjs`: suites unitarias; el script `npm test` también ejecuta typecheck, build y benchmark.
- `npm run audit:iana`: compilación y auditoría CLI del fixture del registro IANA.

No declarar una prueba ejecutada por el mero hecho de que exista un test. Registrar comando, commit/snapshot, salida exacta y resultado. La CI puede incluir otras carpetas: atribuir los fallos al área responsable según el log, no por suposición.

### Evidencia técnica importante ya registrada

La bitácora registra el cierre de la auditoría del snapshot IANA fijado a 2026-11-18 en CI **#46542746088**: Área 1 861/861, Área 2 656/656, Área 3 1075/1075 e integración 21/21; cero errores de ejecución en ese workflow. La CLI verificó el fixture completo de 9.298 registros, 732.254 bytes UTF-8 y SHA-256 `8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b`, con 0 errores y 27 advertencias tipificadas.

**Alcance de esa evidencia:** valida la estructura y las reglas implementadas para ese snapshot IANA. No demuestra que haya paquetes de datos lingüísticos propios, corpus gold, detección calibrada ni interpretación correcta de los 30 idiomas. G-DATA-30 sigue bloqueada.

### CI de la consolidación documental — límite de atribución

La ejecución [Cross-area contract integration #46545528804](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46545528804), disparada por el commit que añadió esta guía, terminó en **failure** durante el paso de typecheck/build secuencial. El log demuestra que Área 1 completó `npm run typecheck` y `npm run build`; inmediatamente después, el typecheck de Área 2 falló en `src/narrative-graph-envelope.ts:717` con TS2322: un `readonly JsonValue[]` no es asignable al tipo mutable `JsonValue[]`. Al detenerse la compilación global, las suites unitarias y la integración cruzada quedaron omitidas. No se atribuye este error a Área 1 ni se declara aprobada la CI global. Las ejecuciones posteriores sobre commits nuevos de `main` deben consultarse antes de afirmar que el bloqueo continúa o que ya fue resuelto.

## 8. Contratos, arquitectura y límites de propiedad

- Trabajar exclusivamente en `1/`; la carpeta 1 pertenece a Ingesta. No editar `2/`, `3/` ni archivos compartidos fuera del ámbito autorizado.
- Trabajar en `main`; no abrir ramas nuevas salvo una instrucción explícita distinta.
- Antes de escribir, revisar la cabeza actual de `main` y los cambios recientes. Varias IA trabajan en paralelo y pueden publicar entre lecturas y escrituras.
- Un commit de esta área solo debe incluir rutas `1/`. No hacer force-push ni revertir trabajo ajeno.
- Mantener TypeScript/JavaScript puro, sin introducir Rust como runtime, servicios remotos obligatorios ni dependencia de modelos alojados.
- Mantener privacidad y procesamiento local de manuscritos; no publicar manuscritos, credenciales ni datos personales no autorizados.
- No cambiar unilateralmente el contrato `CONTRATO_INTEGRACION.md` ni las copias de otras áreas. Registrar propuestas incompatibles en esta carpeta y coordinar su aprobación.
- Las interfaces y fixtures compartidos deben ser versionados, deterministas, serializables y explícitos sobre advertencias, omisiones, procedencia y límites.

El contrato vigente es `CONTRATO_INTEGRACION.md`, versión 1.0.0. La arquitectura transversal está en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`.

## 9. Índice documental por función

| Documento | Fuente de verdad para |
|---|---|
| `INSTRUCCIONES_IA.md` | Mandato operativo y límites de trabajo de la IA. |
| `GUIA_MAESTRA_DOCUMENTACION.md` | Índice, estado de continuidad y orden de lectura. |
| `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md` | Prioridad P0, listado oficial, familias de datos y G-DATA-30. |
| `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md` | Recursos candidatos por idioma, licencias pendientes y brechas iniciales. |
| `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md` | Alcance de 30 idiomas y 870 direcciones de traducción previstas. |
| `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` | Estado por idioma/variante/operación. No se debe inferir cobertura por catálogo. |
| `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` | Catálogo de capacidades de todo el programa y responsables. |
| `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md` | Requisitos técnicos, dependencias y criterios de aceptación del área. |
| `PLAN_DE_TRABAJO.md` | Plan de ejecución priorizado y tareas abiertas. |
| `ESTADO_Y_PROGRESO.md` | Estado acumulativo y decisiones de avance. |
| `BITACORA_DE_DESARROLLO.md` | Historial de decisiones, commits, pruebas, CI y limitaciones. |
| `CONTRATO_INTEGRACION.md` | Interfaces y reglas de integración entre áreas. |
| `docs/VALIDACION_Y_CI_INGESTA.md` | Reglas y evidencias de validación del área. |
| `docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md` | Qué lectores existentes se reutilizan y qué brechas de integración siguen abiertas. |
| `docs/FORMAT_CAPABILITY_MATRIX.md` | Capacidad por formato y límites del procesamiento documental. |

Los documentos de módulos en `docs/` completan el índice: lectores, segmentadores, perfiles de escritura, modelos canónicos, adaptadores y evidencias OCR. Ningún archivo aislado reemplaza este conjunto.

## 10. Protocolo de registro para cada recurso de datos

Antes de aprobar o incorporar un recurso, registrar al menos:

- ID estable del recurso y código de idioma; locale/variante y ámbito geográfico/temporal.
- Nombre del dataset/treebank, repositorio oficial, propietario, versión/tag/commit y fecha de consulta.
- URL de origen y archivos exactos revisados; conservar copia de README/LICENSE/metadata cuando esté permitido.
- Licencia de los datos/anotaciones y derechos del texto fuente por separado; permisos de uso comercial, modificación, almacenamiento y redistribución.
- Tamaño, formato, número de documentos/frases/tokens, dominios/géneros y composición.
- Splits originales, duplicados, posible contaminación y estrategia de partición.
- Familias cubiertas, campos/etiquetas, calidad conocida, limitaciones y representatividad.
- Decisión: pendiente, aprobado, rechazado o aprobado con restricciones; responsable y fundamento.
- SHA-256 de cada artefacto efectivamente adquirido y del manifiesto; método de verificación y transformación.
- Avisos de privacidad, datos sensibles, atribución, obligaciones de licencia y procedimiento de retirada.

No subir contenido cuyo permiso no permita su distribución en el repositorio. En ese caso, versionar solo la información legal/técnica que sí esté permitida y documentar una vía de obtención autorizada, sin descargar datos en tiempo de ejecución.

## 11. Instrucción exacta para la próxima sesión — CONTENIDO, NO HERRAMIENTAS

1. Confirmar que la rama sigue en main y revisar el HEAD actual.
2. Leer docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md.
3. Revisar los archivos de datos existentes y sus IDs para evitar duplicados.
4. Crear el siguiente lote: cuatro textos originales nuevos por cada uno de los 30 idiomas base (120 registros), redactados directamente en cada lengua y en cuatro clases diferentes.
5. Después ampliar las 67 variantes con contenido específico por tag y crear datos de morfología, sintaxis, léxico, nombres/transliteración, narrativa y diálogo.
6. Guardar los datos en data/own-language-packs/drafts/ y verificar cobertura, IDs, UTF-8, byteLength y SHA-256.
7. Añadir pruebas/verificadores solo si hacen falta para ese lote; no crear otro kit vacío como entregable principal.
8. Actualizar el inventario de contenido creado, el estado, el plan y la bitácora.

La revisión humana, los derechos y la privacidad siguen siendo requisitos para aprobar/integrar, pero no detienen la creación de contenido original. La integración/aceptación de LNG-012 depende de entradas reales y sus propios criterios; su desarrollo independiente continúa en paralelo.

## 12. Historial de esta guía

- **2026-11-30:** consolidación del índice documental, estado de adquisición, límites de fuentes candidatas, mapa de módulos/pruebas, evidencia CI existente y procedimiento de continuidad. Esta actualización es documental: no incorpora datasets, no cambia el conteo 0/30 y no declara una nueva validación de código o calidad lingüística.


## 13. Regla transversal PROPIO-01 y clasificación de datos externos

Antes de cambiar código o descargar recursos, leer `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. Todo el software funcional se desarrolla dentro del proyecto: no incorporar ni llamar programas, bibliotecas, frameworks, SDK, motores, modelos preentrenados, APIs o servicios de terceros. Los únicos elementos de infraestructura permitidos son las herramientas base descritas explícitamente en la política; no sumar paquetes sin autorización.

Los datos externos no son programas, pero deben estar aislados y no pueden considerarse datos propios. Se admiten únicamente como referencia/evaluación cuando sus derechos lo permiten y permanecen fuera del runtime. Los recursos/corpus funcionales del Motor Literario deben ser creados, encargados o recopilados con derechos suficientes para el proyecto. No usar manuscritos de usuarios sin autorización expresa.

### CLDR 49 como referencia externa adquirida

Existe un snapshot de referencia con 30 archivos locale, `root.xml`, licencia completa y manifiesto SHA-256 en `data/reference/cldr/49/`. Está fijado al commit Unicode CLDR `96e54b273d2da4ec6fbad350ba19ff23fa24a588`, con 30/30 archivos base de locale adquiridos como referencia. No se carga en runtime, no es desarrollo propio y no completa paquetes lingüísticos. Los detalles se encuentran en `docs/CLDR49_DATOS_REFERENCIA_30_IDIOMAS.md`.

La herramienta `scripts/acquire-cldr-reference-data.mjs` es código propio y usa solamente APIs/módulos incorporados del runtime; no instala ni ejecuta software CLDR. Se puede repetir con `npm --prefix 1 run acquire:cldr-reference` y verificar con `npm --prefix 1 run verify:cldr-reference`.

### Hito histórico — siguiente tarea reemplazada por AUT-DATA-30

El diseño del esquema y del pipeline de paquetes ya se documentó. Este bloque no es la orden inmediata para futuras sesiones. La prioridad vigente es crear contenido lingüístico concreto en los 30 idiomas y sus 97 variantes conforme a docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md. La auditoría de treebanks externos queda como referencia histórica y no desplaza la redacción de datos propios.


## 14. Hito CLDR de referencia validado

La subcapa CLDR 49 está publicada bajo `data/reference/cldr/49/`, con 30/30 locale XML, root fallback, LICENSE, manifiesto y verificador propio. CI #46548448481 aprobó typecheck/build, Área 1 866/866, Área 2 666/666, Área 3 1085/1085 e integración 21/21. El resultado solo valida una referencia externa aislada; no completa paquetes propios. La construcción del esquema/pipeline fue un hito de infraestructura ya documentado. Las nuevas sesiones deben producir contenido lingüístico en los idiomas conforme a AUT-DATA-30; la referencia externa no sustituye ese trabajo.


## 15. Paquetes propios de datos lingüísticos — LNG-011B

El esquema y la puerta de aceptación están en `docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md`. El registro maestro y los 30 manifiestos están en `data/own-language-packs/`. El validador TypeScript se encuentra en `src/language-data-package.ts` y su API se exporta desde `src/index.ts`; el auditor local de archivos se encuentra en `scripts/audit-own-language-packages.mjs`; las pruebas están en `tests/language-data-package.test.mjs` y `tests/own-language-package-registry.test.mjs`.

**Comando:** `npm --prefix 1 run audit:own-data`. Construye el paquete, valida los 30 manifiestos y verifica cada archivo/byteLength/SHA-256 por streaming. El informe distingue READY_OFFLINE, PARTIAL, PENDING y BLOCKED. Las plantillas vacías se informan como PENDING, no como datos.

### Estado vigente de esta capa (corrige el estado inicial histórico)

- Manifiestos: 30/30.
- Recursos activos: tres por idioma base (dos recursos léxicos con 48 entradas y uno de ortografía/Unicode con seis muestras), todos con revisión pendiente.
- Pares familia × variante declarados e íntegros: 60/1.358.
- Pares con revisión aprobada: 0; pares sin recurso: 1.298.
- Paquetes READY_OFFLINE: 0/30.
- G-DATA-30: BLOQUEADO.

### Siguiente tarea

Crear contenido nuevo para los 30 idiomas base y luego para las 67 variantes objetivo. El próximo lote medible es de 120 textos nuevos (cuatro por idioma base y cuatro clases distintas). Después ampliar datos de léxico, morfología, sintaxis, nombres/transliteración, escritura, puntuación, narrativa y diálogo. Los pilotos anteriores quedan como evidencia técnica, no como siguiente tarea.


## 16. LNG-011B.2 — entrada local de datos propios (2026-11-30)

Se implementa `scripts/stage-own-language-resource.mjs` y el comando `stage:own-data` para incorporar recursos creados/encargados al paquete local de cada idioma. El proceso copia bytes originales sin normalizar, calcula SHA-256 por streaming, exige referencias de titularidad/procedencia, valida variante/script/dirección/privacidad/revisión, utiliza lock por paquete y actualiza el manifiesto de forma atómica.

**Límite obligatorio:** la herramienta no crea corpus, no descarga material externo, no aprueba derechos ni sustituye revisión humana. La revisión queda `pending` por defecto; gold requiere dos revisores y adjudicación. La herramienta no eleva automáticamente un paquete a READY_OFFLINE.

Documento operativo: `docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`. Pruebas: `tests/stage-own-language-resource.test.mjs`. Comando: `npm --prefix 1 run stage:own-data -- --help`.

**Estado histórico de ese hito (2026-11-30):** en aquella captura aún no se habían incorporado recursos a los paquetes. Ese valor no describe el estado posterior: hoy hay tres recursos activos por idioma base, con revisión pendiente; el corte vigente es 60/1.358 pares íntegros, 0 aprobados, 1.298 faltantes y 0/30 READY_OFFLINE.

**Siguiente tarea histórica (2026-11-30; sustituida por AUT-DATA-30):** incorporar recursos originales/encargados y auditar cada recurso. Para cualquier nueva sesión prevalece la producción directa de contenido en los idiomas, comenzando por el lote de 120 textos descrito en docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md.


## 18. Continuidad prioritaria — LNG-011B.3

El ingreso de `literary-corpus`, `dialogue-corpus` y `gold-evaluation` ya no admite TXT con contadores declarados. Usa JSONL 1.0.0 y consulta `docs/LANGUAGE_CORPUS_JSONL.md`. El validador exige contenido en la escritura declarada, dirección coherente, variante real, fuente/titular, derechos/privacidad, originalidad, y cobertura `development`/`validation`/`test` por cada variante. Expone `documents[]` para el puente documental; los hashes corresponden al texto literal conservado, no a un archivo PDF/DOCX no procesado.

La versión del catálogo de etiquetas pasa a 1.2.0 para registrar Bokmål `nb`/`nb-NO` y Nynorsk `nn`/`nn-NO` como coberturas separadas del grupo noruego `no`. No eliminar esa distinción. No confundir los idiomas `ar`, `ur` y `fa`, aunque su escritura sea Arab.

Hito histórico de LNG-011B.3: incorporar corpus humanos/encargados, revisar derechos y gold y auditar paquetes. Para una nueva sesión prevalece AUT-DATA-30: crear contenido nuevo en los idiomas y sus variantes, sin esperar los aportes humanos ni sustituir la producción por `audit:own-data`. El desarrollo de LNG-012 en Carpeta 3 continúa en paralelo; G-DATA-30 condiciona únicamente las integraciones que requieran sus entradas y la aceptación correspondiente.


## Reconciliación inter-áreas completada — catálogo de variantes 97

Área 3 sincronizó el snapshot y el readiness a 97 etiquetas y validó los tags `nb`/`nn` solo dentro del paquete `no`. La solicitud y los detalles se conservan como historial en `docs/PROPUESTA_RECONCILIACION_VARIANTES_AREA3_97.md`. La adquisición real continúa pendiente: 0/97 variantes aceptadas y 0/30 paquetes READY_OFFLINE.


**Actualización LNG-011B.4:** la entrada JSONL de corpus permite lotes explícitos por subconjunto de variantes con `--variant-tags`. No obligar a reunir todas las variantes objetivo en un solo archivo; cada tag del lote debe estar completo y las brechas del resto siguen visibles. Ver `docs/OWN_LANGUAGE_RESOURCE_INTAKE.md` y `docs/LANGUAGE_CORPUS_JSONL.md`.


## Reconciliación de alcance 97 aplicada en Área 3

La discrepancia entre el snapshot 93 y los 97 tags del catálogo propietario fue corregida en Área 3. La nota histórica es `docs/PROPUESTA_RECONCILIACION_VARIANTES_AREA3_97.md`. El catálogo consumidor reconoce `nb`/`nb-NO` y `nn`/`nn-NO` como variantes independientes del grupo `no`. No queda pendiente el ajuste de scope; permanece pendiente la adquisición de datos para esas y todas las demás variantes.


## 19. Informe exhaustivo familia × variante — LNG-011B.5

El auditor `audit:own-data` emite el esquema 1.1.0 con el inventario completo de pares requeridos/cubiertos/faltantes, las 14 familias de cada tag y las revisiones pendientes/rechazadas. En el alcance actual espera 97 tags y 1358 pares. No fija el contador a valores estáticos: vuelve a leer cada manifiesto, verifica los archivos y calcula los faltantes en cada ejecución.

Documento: `docs/OWN_LANGUAGE_ACQUISITION_COVERAGE_REPORT.md`. La lista de pares faltantes puede usarse para decidir el siguiente encargo/lote sin inventar cobertura.


## Control de confianza del informe 1.1.0

La auditoría separa recursos declarados, bytes verificados y revisión aprobada. Usar `declaredFamilyVariantPairCount`, `integrityVerifiedFamilyVariantPairCount` y `reviewApprovedFamilyVariantPairCount` junto con las tres listas `missing`, `unverified` y `unapproved`. No contar un par como adquirido únicamente porque aparece en un manifiesto. Ver `docs/OWN_LANGUAGE_ACQUISITION_COVERAGE_REPORT.md`.


## Última validación — auditoría de cobertura 1.1.0

Commit `240bf791acc2233f651f5bb2d9f7961e507d7a87` validado por CI #46563430660. Resultado: build/typecheck de las tres áreas; Área 1 923/923; Área 2 755/755; Área 3 1143/1143; integración cruzada 21/21; fallos y omisiones 0. La auditoría 1.1.0 separa declaración, integridad de bytes y revisión aprobada por cada familia × variante. No se incorporaron corpus reales: 0/30 paquetes completos, 0/97 variantes aceptadas.

## 20. Adquisición regional CLDR 49 — LNG-011B.6

El snapshot de referencia ya no se limita a los 30 XML base: se añadieron 29 archivos regionales/script con contenido propio para 18 grupos de idioma, por 6.140.835 bytes. El manifiesto regional es `data/reference/cldr/49/VARIANT_MANIFEST.json`; el verificador y comando son `scripts/verify-cldr-variant-reference-data.mjs` y `npm --prefix 1 run verify:cldr-variant-reference`. La explicación detallada es `docs/CLDR49_VARIANTES_REGIONALES_ADQUIRIDAS.md`.

La auditoría de las 97 etiquetas objetivo en el árbol CLDR fijado encontró 59 archivos con contenido (30 bases + 29 regionales), 34 XML que solo declaran identidad y 4 etiquetas sin archivo directo. Solo los 29 regionales con contenido se añadieron; no se contaron los stubs como adquisición. Los cuatro nombres ausentes requieren resolución de alias/likely-subtags. El árbol directo y sus categorías no equivalen a 97 variantes completamente cubiertas: hay herencia CLDR y locales escasos.

**Separación de contadores obligatoria:** archivos CLDR base 30/30 y archivos regionales de referencia 29; paquetes de datos propios aprobados siguen 0/30; variantes con recursos propios aprobados 0/97; G-DATA-30 BLOQUEADA; LNG-012 BLOQUEADA. Consultar el manifiesto y el informe regional antes de reutilizar los datos.

## 21. Datos suplementarios CLDR 49 — LNG-011B.7

Se añadieron 7 archivos en `data/reference/cldr/49/common/supplemental/`, por 1.244.989 bytes. El manifiesto `SUPPLEMENTAL_MANIFEST.json` contiene hashes SHA-256; el verificador es `scripts/verify-cldr-supplemental-reference-data.mjs` y se ejecuta con `npm --prefix 1 run verify:cldr-supplemental-reference`. Ver `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

Estos datos incluyen likely-subtags/alias, plurales, ordinales, numbering systems, day periods y grammatical features. Permiten seguir resolviendo herencia y etiquetas regionales, pero no reemplazan diccionarios, paradigmas, treebanks ni corpora. Son referencia externa fuera de runtime. No cambian 0/30 paquetes propios, 0/97 variantes propias aprobadas ni la puerta G-DATA-30.

## 22. Auditoría de los cuatro tags CLDR sin archivo directo — LNG-011B.8

La resolución oficial de zh-CN, zh-TW, zh-HK y no-NO se documenta en `docs/CLDR49_ALIAS_HERENCIA_4_ETIQUETAS.md`. El auditor ejecutable es `scripts/audit-cldr-locale-aliases.mjs`; el comando es `npm --prefix 1 run audit:cldr-locale-aliases`; la regresión automatizada se encuentra en `tests/cldr-locale-aliases.test.mjs`.

No contar un destino likely-subtags como datos independientes: zh-CN y zh-TW heredan de locales padres; zh-HK tiene datos en zh_Hant_HK; no-NO conserva no sin inferir nb/nn. La prueba distingue ausencia de fichero directo, identidad solamente y contenido local. CI pendiente de confirmación del commit que contiene esta prueba.

## 23. Evidencia CLDR identity-only separada

Cinco XML de identidad usados por la auditoría de alias se preservan en `common/main/` y se registran en `IDENTITY_ONLY_MANIFEST.json` (2.342 bytes). No son datos regionales con contenido: la prueba exige que no exista payload después de `</identity>`. No deben sumarse a los 29 archivos regionales con contenido ni a los 30 XML base.

## 24. Snapshot suplementario CLDR 49 completo — LNG-011B.9

El snapshot de referencia incluye ahora los 20 XML de `common/supplemental/`, 2.231.696 bytes. Manifiesto `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`; verificador `scripts/verify-cldr-supplemental-reference-data.mjs`; comando `npm --prefix 1 run verify:cldr-supplemental-reference`. La historia del lote inicial de siete y la ampliación a veinte se conservan en `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

No sumar el snapshot como data propia: sigue aislado como referencia externa y no reemplaza recursos lingüísticos funcionales. Paquetes propios 0/30 y G-DATA-30 bloqueada.

## 25. Unicode Character Database 18.0.0 — LNG-011B.10

Se incorporó una selección curada de 28 archivos UCD, 10.214.045 bytes, fijada al commit `013a5971c6dd7b2129a4048a58a0db38d289f2dd`. El manifiesto `data/reference/ucd/18.0.0/MANIFEST.json` registra tamaño, SHA-256 y Git blob SHA de cada archivo. Licencia oficial Unicode License V3 en `LICENSE`.

Verificación: `scripts/verify-ucd-reference-data.mjs`, comando `npm --prefix 1 run verify:ucd-reference`, prueba `tests/ucd-reference-data.test.mjs`; detalle `docs/UCD18_REFERENCIA_ADQUIRIDA.md`.

Estos datos cubren propiedades de escritura y caracteres, normalización, bidi, shaping, grapheme/word/sentence break y Emoji. No identifican por sí solos idiomas naturales ni aportan léxicos, sintaxis o corpus; quedan fuera de runtime. No cambian 0/30 paquetes propios.

## 26. UCD 18.0.0 — ampliación de LineBreakTest

La selección UCD ahora contiene 29 archivos y 13.392.795 bytes, tras añadir `auxiliary/LineBreakTest.txt`. El verificador `verify:ucd-reference` y la suite esperan 29; `BidiTest.txt` permanece excluido por transferencia incompleta. Ver `docs/UCD18_REFERENCIA_ADQUIRIDA.md`.

## Actualización de continuidad — 2026-11-30: primer contenido original registrado

Ya no es correcto describir los 30 manifiestos como completamente vacíos. Cada paquete contiene ahora `resources/own-core-lexicon-0.1.0.jsonl` con 16 entradas iniciales (480 en total) y un manifiesto `0.0.1`. La cobertura actual es 30/30 idiomas base, 30/97 variantes y solo la familia `lexicon`. Los recursos esperan revisión competente; no equivalen a diccionarios completos, corpus literarios ni soporte lingüístico validado. G-DATA-30 sigue bloqueada. La especificación está en `docs/OWN_ORIGINAL_LEXICON_SEED_30.md`.

## Continuidad — LNG-011B.6, segunda entrega léxica

Cada uno de los 30 paquetes contiene ahora dos recursos léxicos propios: 16 entradas en `own-core-lexicon-0.1.0.jsonl` y 32 conceptos adicionales en `own-expanded-lexicon-0.2.0.jsonl`. Total acumulado: 48 entradas por idioma / 1.440 registros. Los nuevos recursos están pendientes de revisión. Cobertura: 30/97 variantes y solo la familia lexicon; G-DATA-30 no está cerrada. Ver `docs/OWN_ORIGINAL_LEXICON_EXPANSION_32.md`.

## Continuidad — LNG-011B.7: muestras ortográficas propias

Cada uno de los 30 paquetes contiene ahora tres recursos: 16 entradas léxicas iniciales, 32 entradas de ampliación y 6 muestras ortográficas/Unicode. Acumulado: 1.440 entradas léxicas y 180 muestras Unicode (1.620 registros). La familia `orthography-unicode` se declara solo para el tag base; los recursos siguen pendientes de revisión. Cobertura estructural declarada: 60/1.358 pares familia × variante; G-DATA-30 permanece bloqueada. Ver `docs/OWN_ORIGINAL_ORTHOGRAPHY_SAMPLES_30.md`.


## Lote de puntuación y tipografía v0.1.0 — 2026-12-01

Se preparó un borrador no registrado de `punctuation-typography`: 180 filas, seis tipos × 30 tags base. Datos e índice: `data/own-language-packs/drafts/punctuation-typography-v0.1.0/`; verificador: `npm --prefix 1 run verify:punctuation-drafts`; detalle: `docs/OWN_ORIGINAL_PUNCTUATION_TYPOGRAPHY_SAMPLES_30.md`. El lote está fuera de manifiestos activos, requiere revisión nativa y confirmación formal de derechos, no es corpus/gold y no modifica G-DATA-30.


## Regla AUT-DATA-30 — crear material original sin esperar aportaciones

**Instrucción permanente del propietario, 2026-12-01:** cualquier recurso que falte para avanzar debe ser creado por el responsable de esta carpeta, directamente en `1/`. Incluye textos originales en los 30 idiomas, ejemplos por variante, datos estructurados, scripts de validación, fixtures, pruebas y documentación. No se debe pedir al propietario que aporte esos elementos ni dejar tareas detenidas por falta de un corpus externo.

La producción se hace desde cero y sin software/datasets de terceros. Cada material asistido por IA se etiqueta como borrador original, con código/tag exacto, autoría, estado de revisión y hash. No inventar fuentes humanas, autores, cesiones, revisores ni adjudicaciones; la IA autora no puede contar como dos revisores independientes. Separar borradores creados, recursos propios revisados y corpus empírico humano.

Referencia vinculante: `docs/REGLA_CREACION_PROPIA_Y_TRAZABILIDAD_30_IDIOMAS.md`.

### LNG-011B.18 — variantes regionales

Se añadió un borrador propio por las 67 variantes adicionales, más allá de los 30 códigos base (97 etiquetas objetivo en total). El lote se encuentra en `data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl`; el verificador y las pruebas se encuentran en `scripts/verify-own-regional-variant-seeds.mjs` y `tests/own-regional-variant-seeds.test.mjs`. Está pendiente de revisión regional/nativa, derechos y privacidad; no es corpus humano ni gold y no modifica manifiestos ni G-DATA-30.


## Último lote de material propio — LNG-011B.19

El repositorio ya contiene tres muestras textuales preliminares para cada una de las 97 etiquetas:
- 30 códigos base: 90 textos (descripción, micro-narrativa, diálogo).
- 67 variantes regionales: 201 textos (párrafo regional, micro-narrativa y diálogo).

Total: 291 borradores asistidos en `data/own-language-packs/drafts/`. Ver `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SEEDS_67.md` y `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SUPPLEMENT_134.md`.

Comandos: `verify:original-language-samples`, `verify:regional-variant-seeds`, `verify:regional-variant-supplements`. Las comprobaciones mecánicas no acreditan revisión nativa, derechos/privacidad, empiria ni gold. No se incorporan a manifiestos hasta superar cada contrato.


## Resultado CI vigente de la colección propia (2026-12-01)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46696533948. El HEAD probado `f1be208209c51e006d0ac836c23ccc3ec76e5ba0` confirmó typecheck/build de las tres áreas; las pruebas 808–816 de las colecciones base/regionales pasaron; Área 1 997/1000 por tres fallos CLDR/UCD previos; Área 2 887/889; Área 3 1202/1206; integración 21/21. Workflow general FAILURE. El informe completo está en `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md` y los dos documentos OWN_ORIGINAL_REGIONAL_VARIANT_*.md. No contar los 291 borradores como corpus empírico ni como recursos aprobados.


## Continuidad de adquisición — LNG-011B.20

La familia `orthography-unicode` ya dispone de seis muestras preliminares para cada una de las 97 etiquetas objetivo:
- 30 códigos base: 180 muestras registradas en paquetes funcionales con revisión pendiente.
- 67 variantes regionales: 402 muestras nuevas en `drafts/orthography-regional-variants-67-v0.1.0/`.

Ver `docs/OWN_ORIGINAL_REGIONAL_ORTHOGRAPHY_67.md`. Comando `npm --prefix 1 run verify:regional-orthography-drafts`. Esta ampliación regional es borrador no registrado: no actualiza manifiestos ni pares aprobados. La siguiente brecha de familia es `grapheme-segmentation` en las 97 variantes.


## Continuidad validada — LNG-011B.20

El lote final de ortografía/Unicode regional tiene 402 muestras para 67 variantes, seis tipos por tag, 409.466 bytes y SHA-256 `b3171c72540f507dea20eec8622078f9736edde8d2433634807220d12ff0a691`. Los cuatro tests de este lote pasaron en CI 46699327222, casos 819–822. Typecheck/build correctos; Área 1 1001/1004 (tres fallos CLDR/UCD); Área 2 891/891; Área 3 1215/1221 (seis fallos en su carpeta); integración 21/21. Workflow general FAILURE.

El documento específico explica la colección y sus límites: `docs/OWN_ORIGINAL_REGIONAL_ORTHOGRAPHY_67.md`. El lote continúa en `drafts/`, fuera de manifiestos; revisión competente y derechos pendientes. Próxima familia de adquisición: `grapheme-segmentation` para las 97 variantes.


## Continuidad de adquisición — LNG-011B.21

La familia `grapheme-segmentation` tiene 402 sondas candidatas para 67 variantes regionales, seis clases por tag. Datos e índice: `data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0/`; documentación: `docs/OWN_ORIGINAL_GRAPHEME_SEGMENTATION_67.md`; verificador: `npm --prefix 1 run verify:grapheme-segmentation-drafts`.

Los clusters y offsets son propuestas asistidas, no gold ni benchmarks validados. El verificador confirma reensamblaje e integridad UTF-16, no corrección normativa. La siguiente familia P0 será `word-segmentation` para las 97 etiquetas, siempre antes de interpretación LNG-012.


## CI y continuidad — LNG-011B.21, sondas de grafemas (2026-12-01)

La colección regional contiene 402 sondas candidatas para 67 variantes (seis clases por variante), 258.052 bytes, SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`. Los cuatro tests propios pasaron en CI 46700995728 (casos 443–446). Área 1 1005/1008 por tres referencias CLDR/UCD previas; Área 2 893/893; auditoría IA 30/97 aprobada. Área 3 no compiló por cinco errores de tipos en `3/src/multilingual-corpus-readiness.ts`; la suite de Área 3 y la integración se omitieron. Workflow global FAILURE. Ver evidencia en `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md`.

Los clusters son propuestas asistidas y no gold; la validación estructural no certifica límites correctos. Lote fuera de manifiestos, G-DATA-30 sin cambios. Siguiente familia de datos: `word-segmentation` para 97 variantes.


## 27. Continuidad LNG-011B.32 — revisión de segmentación de palabras

El kit de revisión doble se publicó con 194 plantillas y 388 slots vacíos. Sus siete pruebas específicas pasaron en el workflow 46726808596; la suite completa de Área 1 fue 1.047/1.050 con tres fallos heredados CLDR/UCD; Área 2 930/930; Área 3 1.355/1.355; integración 21/21. El kit de oraciones fue sincronizado contra su fuente actual; no se añadieron respuestas humanas. Este trabajo es soporte y no añade contenido lingüístico.

Corte aprobado: 60/1.358 pares declarados e íntegros; 0 aprobados; 1.298 faltantes; 0/30 READY_OFFLINE; G-DATA-30 BLOQUEADA.

## 28. Orden vinculante de continuidad — producir datos lingüísticos

La sesión debe dejar datos nuevos y sustantivos en data/own-language-packs/drafts/. El primer lote pendiente es de cuatro textos nuevos por cada uno de los 30 idiomas base (120 registros); luego se amplía el material para las 67 variantes y se crean datos de morfología, sintaxis, léxico, nombres/transliteración, narrativa y diálogo.

Los conteos se mantienen separados: contenido propio creado, recursos registrados/integrados, recursos con derechos/privacidad revisados, recursos lingüísticamente aprobados, corpus humano empírico y gold adjudicado. Un borrador original asistido sí es producción del proyecto, pero no corpus humano ni aprobado. Las plantillas, kits, documentación, scripts y CI son soporte: nunca sustituyen el lote de contenido.

Fuente operativa única: docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md. Esta sección prevalece sobre tareas históricas de auditoría de treebanks, kits o planificación.


## OWN-BASE-VOICE-MODALITY-60 — 60 ejemplos originales de voz/diátesis y modalidad (2026-12-01)

`own-original-voice-modality-60-v0.1.0.jsonl` añade 60 registros nuevos: un ejemplo de voz/diátesis pasiva y uno de modalidad de obligación/necesidad por cada idioma base. Las anotaciones preservan el paciente, agente, partes del predicado y marcadores de voz, o expresión modal y alcance, usando offsets UTF-16. Se adaptan estrategias perifrásticas, morfológicas y analíticas; las lecturas sensibles al contexto quedan marcadas como candidatas. Verificación sobre el archivo recuperado de `main`: 60 filas, 60 IDs, 30 idiomas, 30 por clase, cero errores de offsets/procedencia. Bytes UTF-8: 78.839; SHA-256: `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b`. Ficha: `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`.

Borradores originales asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, fuera de manifiestos y sin integración al runtime. No se ejecutaron typecheck/build/CI porque no se modificó código de runtime.

**Siguiente tanda:** 60 registros originales para los 30 idiomas base: 30 ejemplos de aspecto verbal (progresivo, habitual, resultativo o estrategia equivalente según la lengua) y 30 ejemplos de referencia temporal/relación temporal, con construcciones propias de cada idioma, spans UTF-16 y notas de análisis en español.
