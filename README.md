> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

---

# Desarrollo — Motor Literario y creador de mundos

**Corte de estado:** 4 de diciembre de 2026. La fecha objetivo histórica del 3 de diciembre ya venció; no se declara el producto terminado.

## Continuidad del proyecto y evidencia humana

Registro persistente para retomar el trabajo entre conversaciones: [3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md](3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md). Este registro no sustituye la política prevalente de [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md) ni [AGENTS.md](AGENTS.md). DATA-159 autoriza adquirir y utilizar materiales lingüísticos externos para desarrollo real, sujetos a derechos y licencia de cada recurso; DATA-185 implementa un allowlist inicial y separado para desarrollo de componentes.

## Alcance vigente del material externo

La política vigente de materiales lingüísticos es `OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04`, conforme a DATA-159: permite adquisición y uso real para desarrollo sujeto a revisión separada de obra, edición, contribuciones, traducción/transcripción/OCR, compilación y licencia. DATA-185 habilita cinco fuentes PD/CC0 revisadas individualmente para desarrollo. DATA-194 amplía su finalidad a entrenamiento estadístico privado de perfiles de n-gramas Unicode hasheados, con filtros de calidad y sin texto fuente en el modelo. Runtime, producto, gold y redistribución permanecen desactivados; los entrypoints genéricos antiguos de Tatoeba/Common Voice siguen bloqueados hasta su migración fuente-específica.

Los archivos y datasets externos históricos ya presentes siguen en cuarentena y no se habilitan automáticamente: cada recurso necesita expediente y adaptador propio. Los tests usan textos originales o sintéticos identificados. No copiar código, modelos, pesos o programas de terceros.

Documentación prevalente: [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). Instrucciones obligatorias: [AGENTS.md](AGENTS.md).

## Modo de desarrollo obligatorio: paralelo

Política vinculante y procedimiento para resolver dependencias: [política vinculante de desarrollo paralelo](DESARROLLO_PARALELO_3_AREAS.md).

Las carpetas **1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) avanzan simultáneamente**. Ninguna debe esperar a que otra termine para desarrollar componentes, pruebas, documentación, trabajo con recursos propios o fixtures sintéticos. Las prioridades RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordenan la integración y la aceptación final de dependencias, no el inicio del trabajo. Los gates se mantienen por área y solo condicionan las declaraciones de cobertura/aceptación correspondientes. La especificación vinculante está en [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).


## Validación de código e integración — 4 de diciembre de 2026

El commit `d3ef43a2f5668a1024b201357644a1fc9a5cd2be` pasó [Área 1 #47278461730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461730) con **2.005/2.005 pruebas**, benchmark, auditorías de paquetes y muestras propias; Node.js 26 en Ubuntu, Windows y macOS pasó. La [integración transversal #47278461668](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461668) también pasó: Área 1 2.005/2.005, Área 2 1.204/1.204, Área 3 2.583/2.583 e integración real 23/23. Los guards de política pasaron; la adquisición/entrenamiento externo quedó omitida.

**Esto no cierra la aceptación lingüística:** sigue en 0/30 idiomas y 0/97 variantes gold. Persisten la revisión independiente, los léxicos propios aprobados para zh/ja/th/vi y las brechas lingüísticas descritas en [1/ESTADO_FASE_1_30_IDIOMAS.md](1/ESTADO_FASE_1_30_IDIOMAS.md). No declarar terminado el producto por una CI verde.

## Estado actual verificable — 4 de diciembre de 2026

El contador **0/30** de RUNTIME-30 es la aceptación lingüística integral pendiente, no ausencia de implementación. El estado se divide así:

- **Runtime técnico:** rutas de prueba para las 30 bases y las 97 etiquetas de locale catalogadas; build y suite de Área 1 aprobados en [workflow #47276435671](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276435671). Matriz Node.js 26 Linux/Windows/macOS: success. La validación no equivale a revisión lingüística gold.
- **Integración:** los workflows [Cross-area #47276609396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609396) y [Área 2-3 #47276609451](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609451) pasaron en el HEAD observado `8d478a3d15e000c7de30bb1d745ee43c25b4bba0`.
- **Aceptación lingüística integral:** RUNTIME-30 0/30 bases y 0/97 variantes; DATA-30 0/30; COMPRENSIÓN-30 0/30. No se promueve cobertura por catálogos, fixtures, borradores ni muestras sintéticas.
- **Datos:** los recursos originales en borrador (incluidos los 90 ejemplos iniciales y el staging de puntuación) no son corpus humano ni gold y siguen pendientes de revisión. La política vigente sí autoriza adquisición y uso externo para desarrollo/entrenamiento cuando cada fuente y capa de derechos esté revisada. DATA-185/DATA-194 habilitan cinco fuentes PD/PD/CC0 para desarrollo y perfil estadístico privado; los corpus históricos no incluidos en el allowlist permanecen en cuarentena y no se usan automáticamente en runtime, evaluación, producto ni entrenamiento.
- **Brechas técnicas conocidas:** léxicos propios aprobados para zh/ja/th/vi; revisión nativa/gold por idioma/variante; detección calibrada; morfología/sintaxis y diálogo profundos; validación bidi visual y paridad de hosts.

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
- El producto usa componentes propios. Los materiales externos se adquieren/usan solo por allowlists y adaptadores con derechos por capa verificados. DATA-185/DATA-194 permiten desarrollo y entrenamiento estadístico privado de cinco fuentes revisadas; no se mezclan con originales propios, fixtures ni gold, y no habilitan runtime/producto/redistribución. Véase [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md).
- No alterar manuscritos ni canon automáticamente.
- Cada avance se cierra con código/datos, pruebas, integración y evidencia.
- Documentación acompaña el trabajo; no sustituye implementación.

Consulta la [auditoría de capacidades y brechas](AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md) y el [sprint de entrega](SPRINT_ENTREGA_48_HORAS_2026-12-01.md).


**Política vigente de materiales lingüísticos:** `OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04`, ampliada el 5 de diciembre para DATA-194. Se permite adquisición y uso externo por fuente y finalidad específica, tras revisar obra, edición, transcripción/OCR, licencia, jurisdicción, privacidad y términos del proveedor. DATA-185/DATA-194 usan un allowlist de cinco fuentes PD/PD/CC0 para desarrollo y perfil estadístico privado; no habilitan runtime, producto, gold ni redistribución. Los importadores heredados permanecen bloqueados hasta su migración específica. Las áreas 1, 2 y 3 avanzan en paralelo.

## Validación RUNTIME-30 y áreas narrativas — 5 de diciembre de 2026

La integración gramatical de RUNTIME-30 ahora conserva relaciones entre cláusulas, conectores y procedencia, y clasifica cada arco de dependencia geométricamente respecto de los spans anotados: misma cláusula, cruce de límite, raíz, solapamiento parcial o fuera de cláusulas anotadas. No crea dependencias ni deduce causalidad.

En [Área 1 #47464052607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464052607), la suite completa aprobó **2.146/2.146 pruebas**, cero fallos; benchmarks, type-check/build, auditorías de paquetes propios y muestras originales pasaron. Node.js 26 en Ubuntu, Windows y macOS pasó **3/3**. Las pruebas nuevas de alineación de cláusulas y dependencias aparecen en el log como PASS.

En [Área 3 #47464355552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464355552), type-check, build y suite pasaron después de bloquear los entrypoints de evaluación LitBank y StorySparkQA. El manifiesto de los 29 textos externos históricos está en cuarentena bajo la política reference-only; las pruebas confirman que esos evaluadores terminan antes de leer los archivos.

La [integración Área 2→3 #47464355519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464355519) terminó SUCCESS: build, suite de Área 2, auditoría de originales y duplicados, suite de Área 3 e integración real entre productor y consumidor. La integración contractual global de las tres áreas #47464355540 seguía pendiente.

No se adquirió, incorporó ni evaluó corpus externo; los pasos de adquisición/entrenamiento quedaron omitidos. La aceptación lingüística independiente continúa en **0/30 idiomas y 0/97 variantes gold**; la cobertura técnica de pruebas no sustituye revisión humana competente.

La capa de conectores también valida su alineación con los tokens sintácticos: un conector puede cubrir exactamente un token o una secuencia de tokens completa; si corta una palabra, el análisis queda parcial. El cambio de runtime 1.8.0 / 0.6.26 tiene CI pendiente y no se cuenta como aprobado hasta que termine.

