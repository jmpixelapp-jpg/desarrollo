> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

---

# Desarrollo — Motor Literario y creador de mundos

**Corte de estado:** 4 de diciembre de 2026. La fecha objetivo histórica del 3 de diciembre ya venció; no se declara el producto terminado.

## Continuidad del proyecto y evidencia humana

Registro persistente para retomar el trabajo entre conversaciones: [3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md](3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md). Este registro no sustituye la política prevalente de [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md) ni [AGENTS.md](AGENTS.md). La política vigente solo permite consultar lícitamente fuentes externas como referencia técnica; no permite adquirir, almacenar, procesar ni reutilizar corpus externos.

## Alcance vigente del material externo

La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` autoriza consultar lícitamente recursos externos como referencia técnica para desarrollar componentes propios e independientes. No autoriza descargar, importar, copiar, almacenar, procesar, evaluar, entrenar, adaptar, publicar, redistribuir ni incorporar corpus o anotaciones externas.

Los archivos y datasets externos ya presentes permanecen en cuarentena y no pueden alimentar ejecución, evaluación ni pruebas. Los tests usan textos originales o sintéticos identificados. No copiar código, modelos, pesos o programas de terceros.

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
- **Datos:** los recursos originales en borrador (incluidos los 90 ejemplos iniciales y el staging de puntuación) no son corpus humano ni gold y siguen pendientes de revisión. La política vigente no autoriza adquisición ni reutilización de corpus externos; los materiales históricos de terceros permanecen en cuarentena y no se usan en el runtime, las pruebas, evaluación o entrenamiento.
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
- El producto usa componentes propios. Las fuentes externas pueden consultarse únicamente como referencia técnica; no se usan como corpus, fixtures, datos de evaluación ni entrenamiento bajo la política vigente. Véase [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md).
- No alterar manuscritos ni canon automáticamente.
- Cada avance se cierra con código/datos, pruebas, integración y evidencia.
- Documentación acompaña el trabajo; no sustituye implementación.

Consulta la [auditoría de capacidades y brechas](AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md) y el [sprint de entrega](SPRINT_ENTREGA_48_HORAS_2026-12-01.md).


**Política vigente:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta externa de referencia y desarrollo original independiente. LitBank, Tatoeba, Common Voice y otros recursos externos históricos permanecen en cuarentena; no se usan como corpus, evaluación, entrenamiento ni datos del producto. Las áreas 1, 2 y 3 avanzan en paralelo con recursos propios y fixtures sintéticos.

## Validación RUNTIME-30 más reciente — 5 de diciembre de 2026

La implementación de relaciones gramaticales compara UPOS y rasgos UD FEATS explícitos entre dependencias revisadas, conserva alternativas y valida también relaciones de cláusula, conectores, spans UTF-16 y procedencia. En Área 1 #47462867490, la suite completa aprobó **2.145/2.145 pruebas**, sin fallos; build/typecheck, benchmarks, auditoría de paquetes propios y verificación de muestras originales también pasaron. La matriz Node.js 26 de Ubuntu, Windows y macOS aprobó **3/3**. La suite incluye pruebas E2E de integración morfosintáctica en los 30 idiomas base y de preservación de cláusulas/conectores a través de processLanguageDocument.

La regresión/política #47462867680 terminó SUCCESS y verificó que el workflow no invoca adquisición de corpus externo. La integración transversal #47462867501 seguía ejecutándose al actualizar este estado: ya pasó builds independientes de las áreas 1, 2 y 3, auditoría de paquetes 30/30, verificación de muestras originales, ingesta local en Área 2 e interpretación de borradores sintéticos en 30 idiomas; su suite final estaba en curso.

Los pasos de adquisición y entrenamiento externo permanecieron omitidos. La aceptación lingüística independiente sigue en **0/30 idiomas y 0/97 variantes gold**; los resultados técnicos no sustituyen revisión de hablantes competentes.


## Política vigente de materiales externos licenciados (5 de diciembre de 2026)

La autorización vigente del propietario es `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`: permite adquirir, preparar, entrenar y evaluar con material externo cuando la licencia, el dominio público o el permiso del titular cubra la operación concreta. Cada fuente requiere revisión de dataset, obras subyacentes, edición/transcripción, anotaciones, jurisdicción, atribución, privacidad y condiciones de acceso.

El adaptador Tatoeba de Área 1 admite únicamente registros individuales con licencia `CC0 1.0` o `CC BY 2.0 FR`, con procedencia y atribución conservadas. Common Voice, Wikisource, CLDR, UD y los importadores genéricos permanecen bloqueados mientras no tengan adaptador y manifiesto propios revisados. La autorización general no concede por sí sola incorporación a producto, publicación ni redistribución.

Documentos rectores: [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md), [AGENTS.md](AGENTS.md) y [registro de fuentes de Área 1](1/data/external-corpus/sources.json).
