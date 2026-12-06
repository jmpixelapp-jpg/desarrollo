# DATA-190 — matriz de resolución de contradicciones documentales DATA-30

**Fecha:** 2026-12-06  
**Propósito:** fijar una sola lectura operativa para permisos externos y evaluación lingüística.

| Tema | Regla vigente | Documentos históricos afectados | Tratamiento |
|---|---|---|---|
| Alcance de corpus externo | DATA-30 puede adquirir/usar corpus externos para desarrollo, pruebas, evaluación y entrenamiento, condicionado a derechos/licencia/términos/privacidad por fuente, release y operación | DATA-78, DATA-117, DATA-159 histórico, DATA-162, DATA-187, DATA-163, PROPIO-01, DATA-178, prioridades P0 y bitácoras antiguas test-only/reference-only | Mantener resultados históricos; sus límites no gobiernan nuevas adquisiciones |
| Allowlist cerrada | Solo aplica a RUNTIME-30 | AGENTS.md y PROJECT_PERMISSIONS.md anteriores | DATA-30 no hereda esa lista |
| Validación lingüística | La realiza el asistente de IA; no se exige validación humana/nativa/independiente externa | DATA-148, DATA-151/152, DATA-161, DATA-178 y entradas de INSTRUCCIONES_IA | Sustituir atestaciones lingüísticas humanas por evaluación IA trazable |
| Derechos/licencias | Revisión por obra/documento/edición/transcripción/compilación/jurisdicción según aplique | Todos los importadores externos | Se mantiene; no es validación lingüística |
| Autoría de originales propios | Declaración y firma del autor según intake | DATA-178/DATA-179/DATA-180 | Se mantiene; no es validación lingüística |
| Contabilidad | Externos, originales asistidos por IA, originales humanos propios y fixtures separados | Reportes de cobertura históricos | No sumar corpus externo al inventario propio ni marcarlo gold |

## Estado de la alineación

**Documentación normativa y operativa armonizada en esta rama:** AGENTS.md, PROJECT_PERMISSIONS.md, PROPIO-01, prioridades P0, README, INSTRUCCIONES_IA, INDICE_OPERATIVO, BITACORA, ESTADO_FASE_2, ESTADO_Y_PROGRESO, PLAN_DE_TRABAJO, RESPONSABILIDAD_Y_PLAN, DATA-159, DATA-189, DATA-190, DATA-191 y las fichas de intake, corpus externo y evaluación enumeradas en DATA-192. Las bitácoras antiguas conservan resultados históricos, pero sus reglas reference-only/human-review quedan subordinadas a DATA-159/DATA-189. DATA-178 aclara que la puerta de adquisición condiciona la interpretación dependiente, no el desarrollo independiente de COMPRENSIÓN-30.

**Pendiente técnico:** el importador Wikisource todavía exige atestación humana de variante; los guards de otros importadores pueden contener políticas antiguas. No ejecutar bypass ni falsear una revisión. Migrar esos contratos a evaluación IA con pruebas, manteniendo revisión de derechos y condiciones de acceso.

## Límites de afirmación

La actualización documental no equivale a descargar corpus, ejecutar entrenamiento ni evaluar 30 idiomas/97 tags. Cada operación y cada cobertura debe acreditarse con manifiestos, hashes, ejecución y resultados reales. No declarar la política de adquisición plenamente implementada hasta que guards, esquemas, importadores y workflows estén alineados.


## Documentación operativa adicional alineada (2026-12-06)

- 2/README.md y 2/INDICE_OPERATIVO.md: el permiso DATA-30 y el rol de evaluación IA aparecen en el inicio; las políticas reference-only se identifican como históricas y los hard-stops como deuda técnica pendiente de migración.
- docs/EXTERNAL_CORPUS_OPERATIONAL_BLOCK_AUDIT_2026-12-04.md: se conserva como auditoría histórica de los bloqueos creados bajo la política anterior, no como permiso vigente.
- DATA-155: la antigua revocación reference-only queda expresamente sustituida; los 19 recursos históricos conservan su clasificación de prueba.
- DATA-148: la ficha de Wikisource declara que su contrato de variante aún requiere migración antes de alinearse con evaluación IA.

## Hallazgos adicionales confirmados el 2026-12-06

1. `2/docs/DATA_159_EXTERNAL_MATERIALS_REFERENCE_ONLY_AND_INDEPENDENT_DEVELOPMENT.md` es una ficha histórica de consulta-only; su prohibición no es vigente y debe permanecer claramente rotulada como supersedida.
2. `2/docs/DATA_162_REFERENCE_SOURCE_CATALOG_30_LANGUAGES.md` y `DATA_78_EXTERNAL_TRAINING_CORPUS.md` contenían frases que podían interpretarse como prohibición actual de descargar/usar corpus. Se añade precedencia explícita hacia DATA-159 vigente.
3. `2/docs/DATA_148_WIKISOURCE_EXTERNAL_ACQUISITION.md` afirmaba que el comando ejecutaba directamente el adaptador. No es así: el script npm apunta al guard compartido de Área 1, que termina con código 9. Además, DATA-151/152 conserva `human-native-language-review` en el esquema legado.
4. `2/INSTRUCCIONES_IA.md` decía que Wikisource estaba habilitado; se corrige a pendiente de habilitación operativa.
5. El guard compartido bloquea técnicamente los wrappers de DATA-30 aunque la política de DATA-30 permita adquisición lícita. La documentación debe describir este bloqueo como deuda técnica, sin convertirlo en una prohibición del propietario.
6. Los workflows area-2-3-integration, area2-external-corpus-intake, area2-data163-human-pd-cc0 y area2-pleias-common-corpus-intake conservaban comentarios reference-only en pasos if:false. Se actualizan los comentarios para reflejar bloqueos técnicos, privacidad o revisión por fuente; los pasos permanecen desactivados hasta la migración segura.
7. DATA-78.3/78.4/78.5, DATA-153 y DATA-126 conservaban banners que presentaban la política reference-only como vigente. Se actualizan para conservar los resultados históricos sin convertir la antigua prohibición en norma actual; cualquier reutilización exige revisión del release, campos, licencia, términos, privacidad y procedencia.
8. AREA1_AREA2_LOCAL_INGESTION_0.1.0 conserva el estado pending-native-speaker-review en snapshots de léxico/ortografía. Se identifica como estado de esquema legado; la evaluación lingüística actual es IA por DATA-189 y falta migrar parser/evidencia.
9. El auditor de gobernanza se ajusta para reconocer la sección explícita DATA-30 en AGENTS.md/PROJECT_PERMISSIONS.md y no confundir el ámbito exclusivo de RUNTIME-30 con una prohibición de DATA-30; se añade una prueba de regresión para esa combinación.

## Estado de verificación

La revisión focalizada detectó guards activos en entrypoints de DATA-30, contratos de intake con estados pending-human-review/pending-native-speaker-review y un contrato Wikisource que exige human-native-language-review. Son bloqueos de implementación heredados, no restricciones normativas del propietario. La auditoría semántica completa de los 257 Markdown de 2/docs/ sigue pendiente. Se completó un barrido léxico 257/257 para políticas reference-only y estados de revisión nativa; se localizaron 12 fichas sin aclaración de precedencia y se añadieron notas DATA-159/DATA-189. Se mantienen activos hasta migrarlos con controles equivalentes y pruebas; no se permite eludirlos. Las pruebas CI disponibles del commit inicial de DATA-188 aprobaron builds, suites de Área 2/3 e integración, pero no cubren todos los commits documentales posteriores de esta rama. La verificación del HEAD final sigue pendiente. La auditoría de los 257 Markdown de `2/docs/` y del resto de la documentación del repositorio sigue abierta.


## Actualización de armonización documental — 2026-12-06

Se añadieron notas de precedencia y correcciones en PROPIO-01, PRIORIDAD_P0, PRIORIDAD_REAL, README, INSTRUCCIONES_IA, INDICE_OPERATIVO, BITACORA, ESTADO_FASE_2, ESTADO_Y_PROGRESO, PLAN_DE_TRABAJO, RESPONSABILIDAD_Y_PLAN, DATA-15/18/25/44/78/100/103/110/114/117/118/119/135/136/137/139/149/150/159/160/162/163/165/178/182/187, ESPECIFICACION_Y_BACKLOG_TECNICO, INVENTARIO_MAESTRO_CAPACIDADES, MATRIZ_COBERTURA_30_IDIOMAS, OWN_02_01_SOURCE_TABLE_INVENTORY y SOURCE_LEXICON/SOURCE_ORTHOGRAPHY_JSONL_INGESTION. El registro de alcance y las deudas restantes están en [DATA-192](DATA_192_DOCUMENTATION_HARMONIZATION_LOG_2026-12-06.md).

**Límite:** estas correcciones documentales no migran automáticamente los parsers, guards, esquemas ni comandos. Los estados históricos quedan marcados como legado; la CI y la auditoría integral deben completarse antes de afirmar que no queda ninguna contradicción.

- DATA-178: se corrige la secuencia para no bloquear desarrollo independiente de Área 3 y se separa la evaluación IA de la verificación de autoría/derechos.
