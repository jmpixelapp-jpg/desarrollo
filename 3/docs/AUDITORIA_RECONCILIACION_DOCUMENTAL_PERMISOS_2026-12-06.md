# Auditoría de reconciliación documental — COMPRENSIÓN-30

**Fecha:** 2026-12-06  
**Alcance:** corrección focalizada de documentos de entrada, permisos de corpus externos y cuarentena histórica.  
**Política de autoridad:** `PROJECT_PERMISSIONS.md` (sección exclusiva de Área 3) y [política operativa de corpus externos](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md).

## 1. Regla operativa que debe reflejar toda la documentación

COMPRENSIÓN-30 está autorizado a utilizar corpus externos como datos para desarrollo, adquisición por la vía responsable, procesamiento, entrenamiento de componentes propios, calibración, regresión y evaluación, cuando los derechos, licencias, permisos, privacidad y términos de cada fuente/release cubran el uso concreto.

Esta autorización:
- no convierte datos externos en corpus original propio ni en gold humano independiente;
- no aprueba automáticamente cualquier fuente, release, anotación o finalidad;
- no libera los 29 archivos históricos de `3/corpus/human/`, que siguen en cuarentena individual;
- no autoriza incorporar software, código, bibliotecas, APIs, servicios funcionales, motores, modelos preentrenados ni pesos de terceros;
- no cambia las políticas ni los contratos propios de RUNTIME-30 (Área 1) o DATA-30 (Área 2).

La adquisición primaria y los paquetes que requieren los contratos de Área 2 siguen el flujo responsable de DATA-30. Área 3 define necesidades, consume los datos autorizados y desarrolla sus componentes propios.

## 2. Documentos reconciliados en esta tanda

| Archivo | Corrección aplicada |
|---|---|
| `3/README.md` | Sustituida la prohibición general reference-only; enlazada la política específica; fechada como histórica la nota del 5 de diciembre. |
| `3/INDICE_OPERATIVO.md` | La auditoría del 4 de diciembre se identifica como histórica; la cuarentena se limita a los 29 archivos; las pruebas nuevas con corpus externos admitidos quedan permitidas. |
| `3/corpus/human/README.md` | La cuarentena queda expresamente limitada al lote histórico; se explica el permiso general para fuentes nuevas; corregido el enlace relativo a `PROJECT_PERMISSIONS.md`. |
| `3/docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md` | Retirado el banner reference-only obsoleto; informe catalográfico histórico, sujeto a revisión individual. |
| `3/docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md` | Retirado el banner reference-only obsoleto; se distingue presencia en catálogo de adquisición/admisión. |
| `3/docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md` | Retirado el banner reference-only obsoleto; se mantiene la revisión individual de derechos y continuidad. |
| `3/docs/SOLICITUD_AREA1_RUTA_EVALUACION_EXTERNA_COMMON_VOICE.md` | Marcada como solicitud histórica a Área 1, sin convertirla en prohibición general de Área 3. |
| `3/docs/PLAN_CIERRE_VALIDACION_HUMANA_30_IDIOMAS_97_VARIANTES.md` | Corregida la regla CC0: no es aprobación automática, pero tampoco existe prohibición interna general; rige la revisión por fuente. |
| `3/README.md` | El reporte CI del 5 de diciembre que probó bloqueos reference-only quedó marcado expresamente como histórico/supersedido, sin borrar el resultado real de esa ejecución. |
| `3/BITACORA_DE_DESARROLLO.md` | Las decisiones reference-only del 4–6 de diciembre quedaron identificadas como históricas/supersedidas; los hechos de que en esas sesiones no se procesaron corpus se conservaron como hechos, no como prohibiciones. |
| `3/PLAN_DE_TRABAJO.md` | Añadida regla de precedencia: los estados «no descargar» de candidatos concretos son decisiones históricas/específicas y no revocan el permiso general de Área 3. |

## 3. Documentos comprobados y coherentes en la lectura focalizada

- `3/docs/AUTORIZACION_USO_CORPUS_EXTERNO_2026-12-02.md`: registra que la autorización inicial no fue revocada y que la interpretación posterior reference-only fue corregida.
- `3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md`: declara sustituida la prohibición general y mantiene la cuarentena histórica.
- `3/INSTRUCCIONES_IA.md`: separa datos externos de corpus propio/gold, preserva la adquisición primaria de Área 2 y establece la precedencia de la política específica de Área 3.
- `3/ESTADO_Y_PROGRESO.md` y `3/ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md`: las menciones al estado reference-only están fechadas como históricas.
- `3/CORPUS_HUMANO_FUENTES_PUBLICAS.md` y `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`: la autorización general nueva no libera el lote de 29 archivos.
- `PROJECT_PERMISSIONS.md`: contiene una sección independiente y explícita para COMPRENSIÓN-30, sin ampliar la allowlist de RUNTIME-30.
- `AGENTS.md`: se limita expresamente a RUNTIME-30; no se debe extrapolar a Área 3.

## 4. Límites de esta auditoría

El árbol de `3/` contiene 347 archivos Markdown en el inventario actualizado del 2026-12-06. Esta tanda corrigió los documentos de entrada y un conjunto focalizado de políticas, planes, auditorías de fuentes y registros históricos de decisión. **No se han leído ni cotejado de forma integral los 347 archivos Markdown**, ni se han validado todos los enlaces relativos, referencias cruzadas, scripts, workflows y documentos históricos. Por tanto, esta auditoría no certifica ausencia total de contradicciones en todo el repositorio.

Queda pendiente:
1. recorrer los 347 Markdown de Área 3 y clasificar cada mención de corpus, permisos, entrenamiento, evaluación, gold y cuarentena;
2. revisar referencias cruzadas y enlaces relativos;
3. distinguir restricciones específicas de fuente/intake/contrato de la autorización general;
4. revisar si las reglas de Área 1/2 se atribuyen incorrectamente a Área 3;
5. registrar por archivo el resultado final y corregir toda contradicción restante;
6. verificar CI de los commits documentales recientes; no inferir éxito por ausencia de fallos reportados.

## 5. Criterio de cierre

La documentación solo podrá declararse reconciliada integralmente cuando se haya revisado cada archivo aplicable del inventario, resuelto los conflictos, comprobado los enlaces pertinentes y registrado el resultado. La corrección de los documentos principales es un avance parcial verificable, no una certificación global.

## 6. Segunda tanda — reorganización del punto de entrada y alcance de cuarentena

| Archivo | Ajuste aplicado |
|---|---|
| `3/README.md` | Reorganizado como punto de entrada único: autoridad vigente, siete capacidades, estado real, política de corpus, cuarentena, responsabilidades y enlaces principales. Retirada la duplicación que presentaba cinco capacidades lingüísticas como objetivo completo. Las cifras de CI quedan identificadas como instantáneas de un SHA concreto. |
| `3/corpus/human/README.md` | Precisado que la regla de usar solo textos propios/sintéticos se limita al lote histórico de 29 archivos. Las pruebas nuevas pueden usar corpus externos distintos si han sido admitidos individualmente conforme a la política vigente. |

**Commits de esta tanda:**
- README principal: `436a36374146c2189b63647b45a7bd3500f64f03`.
- README de cuarentena: `6afb99f5b478075350836bb895cabb5975d9d533`.

Esta tanda corrige dos ambigüedades de alcance detectadas al releer los documentos completos. No implica que se hayan revisado los 347 Markdown ni que la auditoría integral esté cerrada. Siguen pendientes el cotejo semántico del resto del inventario y la comprobación sistemática de enlaces relativos.

## 7. Tercera tanda — separación de intake humano y corpus externos

| Archivo | Ajuste aplicado |
|---|---|
| `3/docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md` | El registro histórico de candidatos ahora distingue sus contadores fechados (descargas, admisiones, 0/30 y 0/97) del permiso general vigente. Se aclara que las cifras no son una prohibición ni un estado actual sin revalidación; la autorización tampoco incrementa contadores sin evidencia. |
| `3/docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md` | Explicitado que el procedimiento gobierna el intake de originales propios y evidencia humana. Las expresiones `admitted-reference-only` y `countsAsHumanCorpus: false` se circunscriben a ese flujo y no restringen el carril independiente de corpus externos autorizados. |

**Commits:**
- Registro de fuentes: `b09e48f2bd199d48460b09b5c65dbe251e997959`.
- Procedimiento de intake: `5e5c36ec7e59d1e28711a60b18bde8a82d319d61`.

La revisión global de los 347 Markdown y la comprobación de todos sus enlaces permanecen abiertas.

## 8. Cuarta tanda — limpieza de afirmaciones históricas que parecían reglas vigentes

| Archivo | Ajuste aplicado |
|---|---|
| `3/ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md` | La frase que atribuía los pasos `skipped` de DATA-101/110/149 a una supuesta exigencia de la política vigente se cambió por una nota histórica del run. El resultado de ese workflow no constituye una prohibición actual. |
| `3/BITACORA_DE_DESARROLLO.md` | La entrada previa a la reafirmación de permisos ya no afirma que `PROJECT_PERMISSIONS.md` solo autorizaba RUNTIME-30. Se conserva el hecho de que aquella ejecución usó fixtures sintéticos, y se marca como supersedida la interpretación de permisos. |

**Commits:**
- Estado de fase: `a9679a9df7c9de79443115f44ab5ca272cfa300c`.
- Bitácora: `928e1891de00770dd87bed8c27584f358836b0c2`.

También se revisaron los encabezados y restricciones relevantes de `POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`, `POLITICA_DATOS_ORIGINALES_SIN_TERCEROS.md`, `CORPUS_HUMANO_FUENTES_PUBLICAS.md`, `corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`, la solicitud histórica a Área 2 y el plan de corpus propio. Sus restricciones restantes están delimitadas a software, lote histórico, solicitud/fecha o corpus propio; no se identificó en esa lectura una prohibición general vigente para datos externos.

## 5. Quinta tanda — alcance de corpus y secuencia de desarrollo

| Archivo | Contradicción corregida |
|---|---|
| `3/docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md` | La cabecera restringía los textos externos a evaluación. Ahora remite a la autorización vigente para desarrollo, entrenamiento de componentes propios, calibración, regresión y evaluación, sujetos a derechos y términos de cada fuente/release. |
| `3/SPRINT_ENTREGA_48_HORAS.md` | La cabecera ordenaba iniciar comprensión después de las puertas de Áreas 1 y 2. Se conserva el sprint como registro histórico y se aclara que el desarrollo es simultáneo; las puertas condicionan solo integración/aceptación dependiente. |

**Commits:** `71c440906545822d09742f9c344f04641b88ab17` y `07e950f96aad0a623096d7366e8e0f6fb128fbb6`.

## 6. Sexta tanda — puertas de fase y clasificación de fuentes externas

| Archivo | Ajuste aplicado |
|---|---|
| `3/PLAN_DE_TRABAJO.md` | Se corrigió la instrucción histórica «Fase B bloqueada hasta Puerta A»: la interpretación se desarrolla en paralelo; Puerta A limita la aceptación integral y la integración dependiente, no el inicio del trabajo. |
| `3/docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md` | Se eliminó la clasificación global de UD/OPUS/Common Voice como «solo referencias/evaluación». La admisión y los usos se determinan por fuente/release y derechos; Common Voice mantiene sus restricciones particulares documentadas. |

**Commits:** `5b7a3194f894ca13f28fdf390f59186edceb64a6`, `375439dc1ff97e2789b856025c5dfbbb887d5bb4` y `18978015a7d17f0aa6f8b388dd8b05a1753cae37`.

## 7. Séptima tanda — coherencia de mandato, gates y snapshots

| Archivo | Ajuste aplicado |
|---|---|
| `3/PRODUCTO_Y_RESPONSABILIDAD_AREA_3.md` | Se marcó explícitamente como histórica la frase que posponía el trabajo hasta cerrar RUNTIME-30 y DATA-30; el mandato ahora remite a desarrollo simultáneo. |
| `3/docs/VALIDACION_ESTRICTA_EVIDENCIA_CORPUS.md` | Se eliminó la contradicción entre «Fase B bloqueada»/«no pasar a interpretación» y el mandato de desarrollo simultáneo. La evidencia sigue siendo obligatoria para aceptación, no para iniciar desarrollo. |
| `3/PRIORIDAD_FASE_3_INTERPRETACION_30_IDIOMAS.md` | Se aclaró que sus cinco líneas lingüísticas son un desglose técnico parcial de las siete capacidades normativas; se consolidó el registro duplicado de CI como snapshot histórico, no estado actual. |

**Commits:** `f9b7d7b19bb936c3183d257d77060aa1b83d2737`, `abda8a4e5cd9e50f5784125d68f8c84923daa8a1`, `7097057d6a5a47a19308674584c71f78d47bfe26`.

## 8. Octava tanda — reconciliación de planes de adquisición y elegibilidad externa

| Archivo | Ajuste aplicado |
|---|---|
| `3/docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md` | Se sustituyó el orden «adquisición antes de interpretación» y la etiqueta «Fase B bloqueada» por trabajo paralelo con puertas de aceptación separadas. |
| `3/docs/COMMON_CORPUS_EVALUACION_CANDIDATA.md` | Se aclaró que el título y el propósito inicial de evaluación de esta ficha no limitan los usos autorizados de los datos; cada finalidad requiere revisión de derechos por documento/release. |
| `3/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` | Se armonizó el resumen de fases para indicar trabajo simultáneo y aceptación condicionada por gates. |

**Commits:** `f402d13566ecb2e086f7b59af4ddbb2f3d75dc14`, `307ecd1fcd64310af1c93ee1fbaf892981080b54`, `62a8883bc7f723ae570b319839aac62f921d10d3`, `c6fc504aceb806fc5b175850b4ffe5c72071759a`.

## 9. Novena tanda — documentos históricos, snapshots y adquisición propia

| Archivo | Ajuste aplicado |
|---|---|
| `3/docs/SOLICITUD_PAQUETE_ADQUISICION_AREA1.md` | Se retiró el encabezado `reference-only` obsoleto como regla aplicable; quedó identificado como registro histórico de solicitud, sujeto a la política vigente de Área 3. |
| `3/docs/VALIDACION_CONSUMO_SNAPSHOT_30_IDIOMAS.md` | Se aclaró que el alcance de Fase A de esta ficha no bloquea el desarrollo paralelo de interpretación. |
| `3/docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md` | Se armonizó la prioridad de adquisición con desarrollo paralelo y se incluyeron calibración/regresión entre los usos externos posibles, sujetos a licencia. |
| `3/docs/CORPUS_SEMILLA_ORIGINAL_30_IDIOMAS.md` | Se explicitó que los textos redactados por el asistente no son contribuciones humanas ni gold independiente. |

**Commits:** `09add67542dc36ebbf97a61c6f65c2403ba2cf7c`, `7c10b072ad383cad7ad3641bd2954d2e9661671a`, `2ebcccb3bc2e40d960d31b8d8fd94a95b91e422e`, `4a7970027bdd952fbdbb39c9bedf9813cb3e2acc`, `34bce4cf39f073a2a5bc8c31d237ba041d99e785`.

## 10. Décima tanda — contexto histórico de bloqueos e informes de permisos

| Archivo | Ajuste aplicado |
|---|---|
| `3/docs/AUDITORIA_CONTINUIDAD_TECNICA_Y_PERMISOS_2026-12-04.md` | Se aclaró que corpus externos no sustituyen originales propios/gold, pero sí pueden utilizarse separadamente bajo la política vigente de Área 3. |
| `3/docs/BLOQUEO_INTEGRACION_AREA2_NARRATIVE_GRAPH_ENVELOPE.md` | El estado «bloqueado» quedó fechado como observación del 2026-12-01 y no como afirmación del estado actual sin verificación de CI. |

**Commits:** `8c2d1a05da2a45b2556122d18fd06aa34f0294f2`, `69dfb73731a79724586b16803d59100d412ad3d9`.

## 11. Undécima tanda — vencimiento de sprint y alcance de capacidades

| Archivo | Ajuste aplicado |
|---|---|
| `3/INSTRUCCIONES_IA.md` | Se reclasificó la orden P0 para la entrega del 3 de diciembre como registro histórico, subordinado al mandato vigente de siete capacidades y al desarrollo paralelo. |
| `3/ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md` | Se aclaró que las cinco líneas del informe son el frente lingüístico técnico y no reducen las siete capacidades normativas. |
| `3/SPRINT_ENTREGA_48_HORAS.md` | Se marcó explícitamente como transcurrida la fecha límite del sprint y se aclaró que la referencia a snapshots de Área 2 no prohíbe el carril separado de corpus externos autorizados. |

**Commits:** `cac5b0f778693d1f55cc7f6c44ef62edd207c0d3`, `3f59238c67547ff8a3d9d0111e4fc21d12836c8e`, `ccc18c70c21a191e130fc763327b5e85a9889b32`, `c4982c1e44af670b378056b3e4b984e0e5b0f9ca`.

## 12. Duodécima tanda — consistencia del inventario documental

- `3/INDICE_OPERATIVO.md`: se corrigió la cifra residual de 346 a **347 archivos Markdown** para coincidir con el árbol `main` inventariado. Se mantiene explícito que la auditoría semántica integral de los 347 archivos sigue pendiente.
- Commit: `53def21665159c67d2242fba0db0d5a93f915a7f`.

## 13. Decimotercera tanda — cinco frentes técnicos, siete capacidades y estados históricos

| Archivo | Ajuste aplicado |
|---|---|
| `3/DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md` | Se explicitó que sus cinco frentes técnicos son parciales y no sustituyen las siete capacidades normativas; el criterio de cierre ahora remite a la aceptación global 30 idiomas/97 variantes. |
| `3/ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md` | Se ajustó el mandato local para no presentar las cinco líneas técnicas como el alcance completo del producto. |
| `3/INSTRUCCIONES_IA.md` | Se precisó que la solicitud histórica `external-evaluation-only` para Common Voice no restringe por sí misma las finalidades que autorice la política vigente; se fechó como histórico el inventario de 93 tags frente al catálogo funcional actual de 97 variantes. |
| `3/PLAN_DE_TRABAJO.md` | Se retiraron dos instrucciones históricas que aún decían mantener Fase B bloqueada hasta Puerta A; la puerta queda limitada a aceptación e integración dependiente. |

**Commits:** `86abb069a47197b7bbe191cf2f0811c64e7b62ce`, `6e78850ff1ac4d56df3127736b8316ea063ba4d3`, `e4a92b93e86ce5c47ba1ea366cd2f9637f284319`, `7d8c56cbf701bc9f75007266c58a89a1939efa6a`.

## 14. Decimocuarta tanda — reconciliación de Common Voice y catálogo de variantes

| Archivo | Ajuste aplicado |
|---|---|
| `3/docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md` | Se eliminó la etiqueta residual `external-evaluation-only` como restricción general para Common Voice; se reconocen los usos de datos permitidos por release, manteniendo las restricciones específicas de no identificar hablantes/no redistribuir. Se corrigió la falsa atribución de 97 tags a la auditoría histórica de 2026-11-30, que documentó 93; el catálogo vigente de 97 se mantiene separado. |

**Commit:** `1102e5dc83588836851e791ef26e86096b32071f`.

## 15. Decimoquinta tanda — distinción entre pruebas paralelas e integración con datos reales

- `3/PLAN_DE_TRABAJO.md`: se aclaró que la recepción de snapshots/DTOs habilita la integración transversal y evaluación con datos reales; no suspende las pruebas independientes de módulos con fixtures sintéticos identificados.
- Commit: `d011ff6775222e1569a81febf8f8d100680b55a3`.

## 16. Decimosexta tanda — conciliación de fuentes UD y Common Voice

| Archivo | Ajuste aplicado |
|---|---|
| `3/docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md` | Se retiró la cabecera `reference-only` obsoleta; el inventario queda como selección histórica de candidatos, sujeta a admisión individual por release, texto subyacente y finalidad. |
| `3/docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md` | Se corrigieron restricciones históricas `evaluation-only`, steward-approval y `blocked-terms-review` que contradecían la corrección posterior de términos. Se mantienen las prohibiciones de re-host/re-share, redistribución e identificación de hablantes, y el acceso vía MDC. |
| `3/docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md` | Se alineó la clasificación de uso potencial con la política vigente y se corrigió la referencia de 93 a 97 variantes, dejando 93 como snapshot histórico. |

**Commits:** `186c7f9c20e3f413773278ee747023a43d0aade5`, `f19ee5ce2286014b7912fd523f945869721d8e04`, `2e0f85ab63eb4738c000532573dc4e831acaca0a`.

## 17. Decimoséptima tanda — registro maestro de continuidad

- `3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md`: se actualizó la fecha de revisión a 2026-12-06 y se eliminó la frase «utilizar únicamente fixtures propios o sintéticos» como restricción de toda prueba. Se distinguió entre fixtures para pruebas deterministas y uso de datos externos autorizados para pruebas funcionales, regresión, calibración y evaluación.
- Commit: `dac151a07b55b0ec459582752a37ece710001e73`.

## 18. Decimoctava tanda — segundo registro del inventario 93/97

- `3/docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md`: se convirtió la cifra 0/93 en snapshot histórico del 2026-11-30 y se vinculó el estado vigente al catálogo de 97 variantes. Se aclaró que el dato 0/97 se refiere a aceptación de corpus humano original, no al uso separado de corpus externos.
- Commit: `f33c096f91e94f5cf8322537b6e49a8c513c2256`.

## 19. Decimonovena tanda — nomenclatura de frentes lingüísticos

- `3/PRIORIDAD_FASE_3_INTERPRETACION_30_IDIOMAS.md`: se cambió la nomenclatura de «cinco capacidades» a «cinco frentes lingüísticos» para evitar confundir el desglose técnico con las siete capacidades funcionales obligatorias.
- Commit: `10464760f27089b2210bb9bcd0736ec12cbcffb5`.


## 9. Revisión complementaria — 2026-12-06

Se cotejaron nuevamente los documentos rectores y los puntos de entrada que pueden propagar reglas entre áreas:

- `/README.md`: se delimitó expresamente la allowlist y los bloqueos de corpus de RUNTIME-30 a Área 1; se aclaró que COMPRENSIÓN-30 dispone de autorización independiente; se precisó que la cuarentena de los 29 archivos es específica y no equivale a una prohibición general; se identificó el contador 0/30 y 0/97 como puerta de COMPRENSIÓN-30, separada de la evaluación IA de RUNTIME-30.
- `3/README.md`: confirma las siete capacidades funcionales, el estado 0/30 y 0/97 de aceptación independiente, la política de corpus de Área 3 y el alcance acotado de la cuarentena.
- `AGENTS.md` y `PROJECT_PERMISSIONS.md`: se comprobó que AGENTS regula RUNTIME-30 y que PROJECT_PERMISSIONS contiene secciones separadas para RUNTIME-30 y COMPRENSIÓN-30.
- `DESARROLLO_PARALELO_3_AREAS.md`: confirma que las tres áreas trabajan simultáneamente y que los gates condicionan integración/aceptación, no el inicio del trabajo.
- `3/INDICE_OPERATIVO.md`, `3/RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md`, `3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md` y `3/DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md`: se comprobó su relación de alcance; los cinco frentes lingüísticos son líneas técnicas parciales y no sustituyen las siete capacidades funcionales.
- `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` y `3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md`: se confirmó que el permiso requiere verificación individual por fuente/release/finalidad y que no libera la cuarentena histórica.

**Correcciones aplicadas en esta revisión:** el README raíz ahora distingue explícitamente las políticas de corpus por área y atribuye el estado 0/30–0/97 al gate de COMPRENSIÓN-30; el índice de Área 3 ahora advierte que sus entradas son snapshots fechados y fija la precedencia documental; esta auditoría registra exactamente el alcance revisado.

**Límite:** esta revisión sigue siendo focalizada. No se ha inspeccionado de principio a fin cada uno de los 347 Markdown del inventario ni todos los enlaces, scripts, workflows y referencias cruzadas. Por tanto, no certifica ausencia total de contradicciones. La auditoría integral permanece abierta y debe cerrarse mediante inventario por archivo, resultado de cotejo, correcciones y verificación final.


### Correcciones adicionales de instrucciones secuenciales

- `3/INSTRUCCIONES_IA.md`: las órdenes históricas «no iniciar interpretación profunda» quedaron marcadas expresamente como sustituidas por el desarrollo paralelo. Se conservan los requisitos de no declarar aceptación sin evidencia y de no descargar desde Área 3 cuando la adquisición corresponda a Área 2.
- `3/PLAN_DE_TRABAJO.md`: el checklist antiguo «superar Puerta A antes de iniciar Fase B» quedó marcado como histórico/sustituido. La Puerta A sigue siendo necesaria para aceptación e integración dependiente, pero no bloquea el desarrollo independiente de Fase B.

Estas modificaciones eliminan dos instrucciones operativas contradictorias localizadas en documentos extensos. No alteran los gates de aceptación ni acreditan cobertura lingüística adicional.


## Revisión adicional — órdenes secuenciales residuales y alcance del README raíz (2026-12-06)

- `README.md` raíz: se precisó una frase del resumen de continuidad que podía leerse como una allowlist global. La lista cerrada de 30 fuentes y sus bloqueos se atribuyen expresamente a RUNTIME-30 (Área 1); COMPRENSIÓN-30 (Área 3) mantiene su autorización independiente y DATA-30 sus contratos propios.
- `3/PLAN_DE_TRABAJO.md`: se marcaron como históricas/sustituidas las instrucciones residuales que condicionaban la ampliación de heurísticas o el inicio de trabajo de Fase 3 al cierre de Fase 1. Se preservan las puertas de aceptación y la dependencia de datos reales para las pruebas que los necesiten.
- El bloque de prioridad P0 de producción sintética se reclasificó como registro histórico para que no suspenda las otras seis capacidades; la producción de contenido puede continuar como línea paralela y sus textos no se convierten en gold.
- Se alineó el lenguaje de inventario de esta auditoría: el universo declarado es de 347 Markdown; la cifra 346 solo permanece donde se describe el recuento anterior corregido.

**Verificación posterior:** el plan fue releído y una búsqueda de frases secuenciales no encontró órdenes activas incompatibles; las coincidencias restantes están etiquetadas como históricas/sustituidas o describen la regla vigente de desarrollo paralelo. Esta comprobación cubre los documentos indicados, no todos los Markdown del repositorio.


## Corrección adicional — plan de adquisición y prioridad operativa (2026-12-06)

- `3/docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md`: la frase final que decía que G-DATA-30 seguía bloqueada y que la interpretación profunda permanecía detenida se sustituyó. El dato 0/30, 0/97 y 0/291 queda expresamente fechado como snapshot histórico de 2026-11-30. G-DATA-30 condiciona aceptación de paquetes e integración dependiente, no el desarrollo paralelo; Área 3 puede avanzar con entradas autorizadas disponibles y fixtures identificados.
- `3/docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md`: se aclaró que Área 3 es propietaria de las siete capacidades de comprensión y puede desarrollar/probar sin esperar los paquetes de datos originales. La adquisición y custodia siguen en las áreas propietarias; corpus externos autorizados y fixtures no se contabilizan como corpus humano propio ni gold.
- Se conserva la separación de responsabilidades: Área 3 no asume la adquisición primaria ni la custodia de datos que corresponden a otras áreas.

**Verificación:** ambos archivos se actualizaron y releyeron en la rama; se comprobó que la frase de detención dejó de figurar como estado vigente. Esta corrección resuelve una orden de detención que sobrevivía en el cierre del plan de adquisición y una formulación demasiado estrecha del alcance de Área 3.


## Estado de CI asociado a la tanda anterior (2026-12-06)

El commit `ea52aa472eac0df0997a57d9c015827d1b2c39f6` tuvo estos resultados observados:

- Área 3 Literary Analysis Quality (#47614654914): `failure`; type-check pasó y falló el paso conjunto de build/tests.
- Área 2→3 narrative integration (#47614654881): `failure`; los type-check/build independientes de Áreas 2 y 3 pasaron, las pruebas unitarias de Área 3 fallaron y la integración 2→3 de ese run pasó.
- Cross-area contract integration (#47614654891): al último estado consultado estaba `in_progress`; type-check/build de Área 1 y Área 2 y la interpretación de borradores sintéticos 30/30 pasaron; falló la suite unitaria de Área 1 y la suite de Área 3 seguía en ejecución.

Estos workflows pertenecen al commit anterior, no al último commit documental `152806fc34f979fce50a2eb2c239fe4e16e9644a`, para el que la consulta no devolvió runs. Por tanto, la CI del HEAD actual queda **sin verificar**. No atribuir los fallos a las ediciones documentales: los cambios del PR se limitan a cinco archivos Markdown y los workflows ejecutan suites de código del repositorio.


## Precisión adicional — cobertura base y variantes regionales (2026-12-06)

- `3/docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md`: se aclaró que priorizar la línea base de 30 idiomas no suspende el desarrollo paralelo de capacidades regionales. Las 97 variantes siguen dentro del alcance y de la aceptación final; 30/30 idiomas base no puede presentarse como cobertura 97/97.


## Reconciliación de propiedad de adquisición y puertas entre áreas (2026-12-06)

**Contradicción corregida en documentación de Área 3 y estado raíz:**

- La arquitectura maestra asigna a Área 2 (DATA-30) la adquisición, recepción, preparación, ingesta, custodia y emisión de datasets/snapshots; Área 1 (RUNTIME-30) aporta procesamiento lingüístico/estructural y Área 3 consume/evalúa evidencia. Se corrigió esta asignación en `3/docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md` y `3/docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md`.
- Los procedimientos de intake propio de Área 2 (`DATA_178`, `DATA_179`, `DATA_180`) quedan como ruta primaria; el staging de Área 1 se describe como herramienta separada para sus paquetes de runtime, no como dueño de adquisición DATA-30.
- `ESTADO_INICIAL_FASES_30_IDIOMAS.md`: la secuencia «cerrar RUNTIME-30, luego DATA-30, luego COMPRENSIÓN-30» se reclasificó como propuesta histórica del 1 de diciembre y se sustituyó por el trabajo paralelo vigente.
- `3/docs/PLAN_CIERRE_VALIDACION_HUMANA_30_IDIOMAS_97_VARIANTES.md`: se delimitó el plan al intake y gold humanos; ahora remite a la sección de COMPRENSIÓN-30 de `PROJECT_PERMISSIONS.md` y a la política específica de corpus. Se corrigió la referencia general a `AGENTS.md`, que regula RUNTIME-30 y no debe extrapolarse a Área 3.

**Hallazgos cruzados pendientes, no modificados por propiedad de área:**

- `2/README.md` conserva una declaración inicial de permiso `reference-only`/no adquisición que contradice la autorización DATA-159 y las instrucciones operativas recientes de Área 2.
- `2/docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md` aún dice «antes de cualquier desarrollo de COMPRENSIÓN-30» y al cierre mantiene COMPRENSIÓN-30 bloqueada hasta terminar adquisición/preparación.
- `2/docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md` mantiene «interpretación bloqueada» y en sus próximos pasos ordena mantener COMPRENSIÓN-30 bloqueada hasta completar adquisición/preparación.

Esas frases contradicen la directiva raíz vigente `DESARROLLO_PARALELO_3_AREAS.md`, la arquitectura maestra y los encabezados actuales de `2/README.md`/`2/INSTRUCCIONES_IA.md` que ya ordenan trabajo simultáneo. No se editaron archivos de propiedad de Área 2 desde esta rama de Área 3; requieren reconciliación por el responsable de DATA-30. Hasta esa corrección, la regla raíz de desarrollo paralelo tiene precedencia y los gates DATA-30 solo limitan aceptación e integración dependiente.

**Límite adicional:** esta tanda sigue siendo una revisión focalizada de documentos rectores y archivos de alta propagación; no equivale a cotejar semánticamente los 347 Markdown uno por uno.


## Estado posterior de workflows (snapshot de commit anterior, 2026-12-06)

En el commit `aa8d6583a8c307a5a55f67c7924676c4ff2e4df9` se observaron:
- Área 3 Literary Analysis Quality (#47615111141): `failure`; type-check pasó y falló el paso combinado de build/tests.
- Área 2→3 narrative integration (#47615111096): `cancelled`.
- Cross-area contract integration (#47615111129): `cancelled`.

Estos resultados corresponden a un commit anterior al HEAD documental actual (`fedec48b6fd1ba27819df678fe8d5a4228479b61`). Para este HEAD la consulta no devolvió runs. No atribuir los fallos/cancelaciones a los cambios de documentación: las modificaciones de esta rama son archivos Markdown; tampoco declarar CI aprobada.
