> **DIRECTIVA VIGENTE RUNTIME-30 — 2026-12-06:** no se requiere validación humana externa. El asistente asume la evaluación lingüística por IA de las cinco capas, revisión adversarial, correcciones y regresiones para 30 idiomas y 97 variantes. Los antiguos contadores 0/30 y 0/97 describen la puerta humana/gold histórica y no miden el avance AI-evaluated. La cobertura IA está pendiente de medición por idioma, variante y capa. Evaluación lingüística RUNTIME-30: pendiente de medición AI-evaluated por idioma, variante y capa. Se identificó deuda técnica: algunos loaders/manifiestos aún exigen referencias de dos revisores humanos; deben admitir procedencia `ai-reviewed` antes de activar recursos por la ruta IA. Política: [1/docs/RUNTIME30_AI_EVALUATION_POLICY.md](1/docs/RUNTIME30_AI_EVALUATION_POLICY.md). Esta directiva no modifica las puertas de DATA-30 ni COMPRENSIÓN-30.

---

> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

---

# Desarrollo — Motor Literario y creador de mundos

**Corte de estado:** 5 de diciembre de 2026. La fecha objetivo histórica del 3 de diciembre ya venció; no se declara el producto terminado.

## Continuidad del proyecto y evidencia del proyecto

Registro persistente para retomar el trabajo entre conversaciones: [3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md](3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md). Este registro no sustituye la política prevalente de [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md) ni [AGENTS.md](AGENTS.md). La autorización transversal vigente de [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md) permite a las áreas 1, 2 y 3 utilizar textos y corpus externos para desarrollar componentes propios, sujeto a los derechos, licencias, privacidad y términos de cada fuente/release. Las autorizaciones de entrenamiento específicas de RUNTIME-30 conservan su allowlist cerrada para esos pipelines; esa restricción no es una prohibición general para DATA-30 o COMPRENSIÓN-30.

## Alcance vigente del material externo

La autorización transversal de `PROJECT_PERMISSIONS.md` permite a todas las áreas utilizar corpus externos para desarrollar componentes propios, dentro de los derechos y términos de cada fuente. Adicionalmente, para los pipelines concretos de entrenamiento estadístico y neuronal privado de RUNTIME-30 rigen `OWNER-CC0-PD-TRAINING-2026-12-05` y `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`, limitados a las 30 fuentes exactas de `1/data/external-corpus/authorized-literature-sources-v1.json`. Esta allowlist restringe esos pipelines de RUNTIME-30, no el permiso transversal de DATA-30 y COMPRENSIÓN-30.

Para los pipelines específicos de entrenamiento de RUNTIME-30 se mantiene la allowlist exacta de 30 obras; los bloqueos a otras fuentes son propios de ese pipeline. En DATA-30, Common Voice v27 está aprobado solo para texto CC0 de `validated_sentences.tsv` con attestation por locale (27/30 idiomas base, 29 locales; 0 paquetes descargados); Wikisource requiere revisión de derechos por obra, edición, transcripción y jurisdicción; PleIAs full-text sigue limitado por el visor. Tatoeba CC0-only ya fue importado provisionalmente: 86.952 documentos, 20 idiomas presentes y modelo auxiliar entrenado en 5 idiomas con volumen suficiente; no es corpus original ni cubre 97 variantes. Entrenamiento neuronal externo RUNTIME-30 [#47627296394](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47627296394): 30/30 obras, 134.640 ejemplos train y 44.880 holdout; 2 épocas, embedding 12, vocabulario 192; NLL 2,992838. Entrenamiento separado DATA-30 propio [#47627514891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47627514891): 1.940 documentos sintéticos/30 idiomas/97 tags; NLL 3,90944 en configuración 2.048/8. Checkpoints privados temporales eliminados. El texto fuente y reportes detallados permanecen fuera de GitHub. No incorporar automáticamente pesos o perfiles al producto.

Documentación prevalente: [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). Instrucciones obligatorias: [AGENTS.md](AGENTS.md).

## Modo de desarrollo obligatorio: paralelo

Política vinculante y procedimiento para resolver dependencias: [política vinculante de desarrollo paralelo](DESARROLLO_PARALELO_3_AREAS.md).

Las carpetas **1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) avanzan simultáneamente**. Ninguna debe esperar a que otra termine para desarrollar componentes, pruebas, documentación, trabajo con recursos propios o fixtures sintéticos. Las prioridades RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordenan la integración y la aceptación final de dependencias, no el inicio del trabajo. Los gates se mantienen por área y solo condicionan las declaraciones de cobertura/aceptación correspondientes. La especificación vinculante está en [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).


## Validación de código e integración — 4 de diciembre de 2026

El commit `d3ef43a2f5668a1024b201357644a1fc9a5cd2be` pasó [Área 1 #47278461730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461730) con **2.005/2.005 pruebas**, benchmark, auditorías de paquetes y muestras propias; Node.js 26 en Ubuntu, Windows y macOS pasó. La [integración transversal #47278461668](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461668) también pasó: Área 1 2.005/2.005, Área 2 1.204/1.204, Área 3 2.583/2.583 e integración real 23/23. Los guards de política pasaron; la adquisición/entrenamiento externo quedó omitida.

**Esto no cierra la evaluación lingüística funcional:** la evaluación IA por idioma/variante/capa sigue pendiente de medición documentada. Persisten brechas de recursos y cobertura lingüística descritas en [1/ESTADO_FASE_1_30_IDIOMAS.md](1/ESTADO_FASE_1_30_IDIOMAS.md). No declarar terminado el producto por una CI verde.

## Snapshot histórico de estado — 4 de diciembre de 2026 (no es el estado actual)

El contador **0/30** de este corte registraba la aceptación lingüística humana/gold histórica de RUNTIME-30; no mide la evaluación operativa por IA establecida el 6 de diciembre de 2026. La cobertura AI-evaluated debe medirse por idioma, variante y capa conforme a [RUNTIME30_AI_EVALUATION_POLICY.md](1/docs/RUNTIME30_AI_EVALUATION_POLICY.md). Este bloque conserva un snapshot fechado, no un tablero actual. El estado se divide así:

- **Runtime técnico:** rutas de prueba para las 30 bases y las 97 etiquetas de locale catalogadas; build y suite de Área 1 aprobados en [workflow #47276435671](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276435671). Matriz Node.js 26 Linux/Windows/macOS: success. La validación no equivale a revisión lingüística gold.
- **Integración:** los workflows [Cross-area #47276609396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609396) y [Área 2-3 #47276609451](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609451) pasaron en el HEAD observado `8d478a3d15e000c7de30bb1d745ee43c25b4bba0`.
- **Evaluación lingüística RUNTIME-30 en ese corte:** la política AI-evaluated aún no estaba medida; desde el 6 de diciembre se aplica la evaluación interna por IA y no se exige validación humana externa. DATA-30 y COMPRENSIÓN-30 mantienen sus propios gates y criterios.
- **Datos:** los borradores originales siguen sin equivaler a corpus humano gold. La primera ejecución autorizada #47502984183 adquirió temporalmente y entrenó con las 30 fuentes exactas de la allowlist: 30/30 idiomas, 90 registros, 120.000 puntos de código y verificación del perfil en 30/30; los temporales se eliminaron y no se publicaron artefactos. Esto no constituye aceptación lingüística ni comprensión profunda. Los materiales fuera de la allowlist permanecen bloqueados; una repetición sobre el runtime 0.6.37/0.4.0 sigue en validación.
- **Brechas técnicas conocidas:** recursos lingüísticos y cobertura profunda por idioma/variante; adaptación de loaders/manifiestos que aún exigen referencias de dos revisores humanos para admitir procedencia `ai-reviewed`; detección calibrada; morfología/sintaxis y diálogo profundos; validación bidi visual y paridad de hosts.

El estado detallado, los criterios y los pendientes están en [1/ESTADO_FASE_1_30_IDIOMAS.md](1/ESTADO_FASE_1_30_IDIOMAS.md) y [ESTADO_INICIAL_FASES_30_IDIOMAS.md](ESTADO_INICIAL_FASES_30_IDIOMAS.md).

## Carpetas y responsables

| Carpeta | Responsabilidad | Plan operativo |
|---|---|---|
| 1/ | Runtime funcional de 30 idiomas | [Fase 1](1/RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md) · [Índice](1/INDICE_OPERATIVO.md) |
| 2/ | Adquisición y preparación de escritos | [Fase 2](2/RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md) · [Índice](2/INDICE_OPERATIVO.md) |
| 3/ | Comprensión de escritos en 30 idiomas | [Fase 3](3/RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md) · [Índice](3/INDICE_OPERATIVO.md) |
| base de datos/Motor-Literario/ | Runtime anfitrión, persistencia, sincronización e integración | [README del runtime](base%20de%20datos/Motor-Literario/README.md) |

## Alcance integral del producto

El programa también contempla crear idiomas ficticios, mundos, mapas, personajes, animales, criaturas, objetos, lugares e imágenes, y gestionar interacciones, cronologías, tramas y subtramas. Estas funciones permanecen en el alcance general, pero no desplazan el orden prioritario 30 idiomas → adquisición de escritos → comprensión.

## Reglas de trabajo

- No ampliar ni cambiar la lista oficial de 30 idiomas sin autorización.
- No sumar un idioma por catálogo, perfil, fixture, muestra aislada o métrica superficial.
- No presentar textos sintéticos de IA como escritos humanos o corpus empírico.
- El producto usa componentes propios. Para RUNTIME-30, el entrenamiento externo neuronal sigue limitado a las 30 obras CC0/dominio público exactas de la allowlist; la ejecución #47621199460 ya completó entrenamiento privado y verificación 30/30. Separadamente, DATA-30 tiene autorización transversal para materiales externos por fuente/licencia y su propia política; véase [DATA-159](2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md) y [DATA-188](2/docs/DATA_188_CURRENT_EXTERNAL_CORPUS_EXECUTION_PLAN_2026-12-06.md). DATA-30 propio también completó entrenamiento sintético privado (#47627514891), sin convertirlo en corpus humano/gold. Textos y checkpoints temporales se eliminan; no se incorpora automáticamente ningún perfil al producto. Fuentes no autorizadas y código de terceros siguen excluidos. Véase [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md).
- No alterar manuscritos ni canon automáticamente.
- Cada avance se cierra con código/datos, pruebas, integración y evidencia.
- Documentación acompaña el trabajo; no sustituye implementación.

Consulta la [auditoría de capacidades y brechas](AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md) y el [sprint de entrega](SPRINT_ENTREGA_48_HORAS_2026-12-01.md).


**Política vigente:** `OWNER-CC0-PD-TRAINING-2026-12-05` y `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06` autorizan entrenamiento estadístico y neuronal privado de RUNTIME-30 solo con las 30 fuentes exactas de su allowlist. La ejecución neuronal [#47621199460](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47621199460) terminó SUCCESS con 30/30 fuentes y 30/30 bundle de motores; el checkpoint se eliminó tras verificación. DATA-30 tiene permiso externo transversal separado (DATA-159) y registros de fuente propios; su primer experimento neuronal con corpus sintético propio [#47627514891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47627514891) también terminó SUCCESS. Ningún resultado equivale a gold humano ni demuestra comprensión/razonamiento general. Los textos y checkpoints privados se eliminan al finalizar.

## Validación RUNTIME-30 y áreas narrativas — 5 de diciembre de 2026

La integración gramatical de RUNTIME-30 ahora conserva relaciones entre cláusulas, conectores y procedencia, y clasifica cada arco de dependencia geométricamente respecto de los spans anotados: misma cláusula, cruce de límite, raíz, solapamiento parcial o fuera de cláusulas anotadas. No crea dependencias ni deduce causalidad.

En [Área 1 #47464052607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464052607), la suite completa aprobó **2.146/2.146 pruebas**, cero fallos; benchmarks, type-check/build, auditorías de paquetes propios y muestras originales pasaron. Node.js 26 en Ubuntu, Windows y macOS pasó **3/3**. Las pruebas nuevas de alineación de cláusulas y dependencias aparecen en el log como PASS.

En [Área 3 #47464355552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464355552), type-check, build y suite pasaron después de bloquear los entrypoints de evaluación LitBank y StorySparkQA. El manifiesto de los 29 textos externos históricos permanece en cuarentena individual por su estado y procedencia; la etiqueta reference-only que acompañaba esa decisión es histórica y quedó supersedida como prohibición general el 2026-12-06. Las pruebas confirman que esos evaluadores terminan antes de leer los archivos. La cuarentena de esos 29 elementos no bloquea nuevas fuentes externas admitidas conforme a PROJECT_PERMISSIONS y a los derechos de cada release.

La [integración Área 2→3 #47464355519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464355519) terminó SUCCESS: build, suite de Área 2, auditoría de originales y duplicados, suite de Área 3 e integración real entre productor y consumidor. La integración contractual global de las tres áreas #47464355540 seguía pendiente.

**Registro histórico del workflow anterior:** en aquella ejecución los pasos de adquisición/entrenamiento quedaron omitidos. Este resultado precede al workflow autorizado que después completó el primer entrenamiento privado (#47502984183). La aceptación lingüística independiente continúa en **0/30 idiomas y 0/97 variantes gold**; la cobertura técnica de pruebas no sustituye revisión humana competente.

La capa de conectores también valida su alineación con los tokens sintácticos: un conector puede cubrir exactamente un token o una secuencia de tokens completa; si corta una palabra, el análisis queda parcial. El cambio de runtime 1.8.0 / 0.6.26 tiene CI pendiente y no se cuenta como aprobado hasta que termine.

