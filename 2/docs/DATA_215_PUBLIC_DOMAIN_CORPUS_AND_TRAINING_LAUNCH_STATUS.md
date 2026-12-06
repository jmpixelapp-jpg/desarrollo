# DATA-215 — confirmación de corpus de dominio público y estado de lanzamiento del motor

**Fecha:** 2026-12-06  
**Área:** DATA-30 (`2/`) exclusivamente  
**Motor:** `DATA30-SHARED-MULTITASK-NEURAL-ENGINE`  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** #395  
**Estado:** permiso confirmado; entrenamiento integral aún no ejecutado.

## 1. Confirmación del propietario y política aplicable

El propietario confirmó expresamente: «te autorizo a usar textos de internet y permitir corpus externos de dominio público».

La autorización no se interpreta de forma aislada ni amplía los derechos de terceros. La documentación rectora ya existente en `PROJECT_PERMISSIONS.md` y `2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md` permite a DATA-30 utilizar materiales lingüísticos externos para desarrollo, preparación, entrenamiento y evaluación, siempre que la licencia/condición concreta cubra cada operación.

Para esta ejecución se adopta el alcance más específico reafirmado ahora: **obras de dominio público verificable y recursos CC0-1.0**. No se habilitan automáticamente licencias CC-BY, CC-BY-SA, CC-BY-NC, CC-BY-ND, ODC-BY ni licencias desconocidas. No se amplía ninguna autorización de RUNTIME-30 ni de COMPRENSIÓN-30.

La comprobación se realiza por capa: obra, edición, traducción, transcripción/OCR, anotaciones, compilación y release. Registrar jurisdicción, evidencia de derechos, atribución cuando aplique, URL exacta, autor/título, fecha de adquisición, revisión/release fijado, idioma y tag exactos, transformaciones, SHA-256, partición y finalidad. No eludir autenticación, paywalls, cuotas ni términos de acceso.

## 2. Revisión del estado técnico encontrado

- El permiso de DATA-30 ya estaba documentado; no se necesita alterar una prohibición global del repositorio.
- El registro `2/data/external-training-sources/registry.json` contiene rutas source-specific para Wikisource, Common Voice y PleIAs. Sus estados y requisitos no son intercambiables.
- Wikisource exige fijar página/revisión, licencia de transcripción y revisión de derechos por obra/jurisdicción; para tags regionales exige además revisión independiente por obra. No se inventarán atestaciones.
- Common Voice v27.0 permite el campo de texto `sentence` bajo CC0 según su autorización específica, pero es material de frases cortas; no aporta por sí solo pares paralelos, anotaciones semánticas ni cobertura literaria regional.
- PleIAs permanece bloqueado para adquisición full-text por el límite técnico documentado del lector/servicio; no se intentará sortearlo.
- Los guards/workflows legacy que apuntan a bloqueos en `../1/` no se deben eludir. Su adaptación debe ser source-specific, revisada y permanecer dentro de `2/`.
- El motor v0.1 implementa nueve identificadores de tarea y parámetros compartidos, pero eso no demuestra que los nueve objetivos tengan datos útiles ni que haya aprendido las habilidades.

## 3. Preparación de nueve objetivos: estado honesto

| Habilidad | Estado de preparación |
|---|---|
| Reconocimiento de idioma | Proxies de metadatos disponibles; requieren evaluación contra atajos de fuente |
| Morfología | Proxy de enmascarado débil; faltan objetivos morfológicos validados |
| Sintaxis | Proxy de reordenamiento débil; no equivale a análisis sintáctico |
| Semántica | Bloqueada: faltan ejemplos/relaciones semánticas con criterios verificables |
| Contexto | Proxy de oración adyacente; requiere evaluación de coherencia y discurso |
| Comprensión | Cloze auxiliar disponible; faltan preguntas/respuestas con evidencia verificable |
| Generación | Continuación disponible; necesita corpus admisible y evaluación retenida |
| Traducción | Bloqueada: faltan pares paralelos auténticos alineados y evaluables |
| Variante regional | Metadatos de tag disponibles; falta evidencia lingüística que descarte pistas de fuente |

El entrenamiento completo solo se puede lanzar cuando un único manifiesto incluya las nueve tareas, cada una con datos admisibles y trazables, y el plan del motor active las nueve en la misma ejecución. El subset de siete tareas no satisface la orden del propietario.

## 4. Requisitos antes del entrenamiento conjunto

1. Adaptar o crear un importador dedicado para las fuentes PD/CC0 aprobadas, sin activar importadores genéricos bloqueados.
2. Conseguir material suficiente para 30 idiomas y los 97 tags exactos; declarar explícitamente los tags sin cobertura.
3. Construir ejemplos semánticos con relaciones/objetivos explícitos y verificables.
4. Conseguir pares paralelos auténticos para traducción, con tags de origen y destino y evaluación por dirección.
5. Separar train/validation/test por documento y fuente antes de derivar ejemplos; eliminar duplicados y fugas.
6. Validar procedencia, licencia, hash, privacidad, balance y cobertura.
7. Asegurar que el plan multitarea informa exactamente las nueve tareas y actualiza parámetros compartidos.
8. Ejecutar en runner con recursos suficientes; conservar checkpoint privado, hash, configuración, semilla, métricas independientes y logs sin texto fuente.
9. Evaluar el conjunto retenido por tarea, idioma y variante antes de afirmar cualquier competencia.

## 5. Estado del lanzamiento

**No se ha enviado todavía un trabajo real de entrenamiento.** En esta sesión las herramientas GitHub disponibles permiten leer y modificar archivos, PRs y consultar ejecuciones; no exponen una acción de dispatch de workflow ni un shell/runner conectado al repositorio para ejecutar `npm`. No se debe confundir un commit, un CI de pruebas o una definición de workflow con un entrenamiento neuronal.

El entrenamiento solo se declarará iniciado cuando exista un run real con los nueve objetivos activos. Se declarará completado únicamente cuando haya checkpoint privado verificable y métricas/evaluación. No se publicarán textos brutos, extractos ni OCR; los datos se mantienen en almacenamiento privado conforme a la política.

## 6. Próximos pasos documentados

- [ ] Auditar y adaptar, dentro de `2/`, el pipeline source-specific para material PD/CC0.
- [ ] Adquirir y verificar corpus adecuados para objetivos semánticos y pares paralelos.
- [ ] Completar el manifiesto de nueve tareas y 97 tags sin fabricar cobertura.
- [ ] Añadir pruebas de aceptación que rechacen manifiestos incompletos.
- [ ] Ejecutar entrenamiento real en un runner autorizado.
- [ ] Registrar run, checkpoint, hashes, métricas y evaluación en la bitácora DATA-30.

**Regla de comunicación:** el permiso está confirmado; la adquisición, la preparación completa y el entrenamiento no se consideran realizados hasta que haya evidencia de ejecución.


## 7. Revisión CI posterior y decisión de no lanzar (2026-12-06)

Se consultaron las ejecuciones asociadas al HEAD `19b073c3537feb3d94945c329e52fe379f06bda4` de la PR #395:

- Workflow `Area 2-3 narrative integration`, run [47634403541](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634403541): **failure**. El build/type-check independiente de Área 2 pasó y la suite de Área 2 pasó; el fallo ocurrió en el paso de suite de Área 3. La prueba real de integración 2→3 terminó success. No se modifica ni se diagnostica código de `3/` dentro de este alcance DATA-30.
- Workflow `Cross-area contract integration`, run [47634403630](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634403630): seguía **in_progress** en la última consulta; no se contabiliza como aprobado.
- No existe en el inventario de workflows de esta rama un workflow dedicado a entrenar DATA-30 con las nueve tareas. Los workflows de CI observados compilan y prueban; no son entrenamiento neuronal.
- La inspección del motor confirma que el CLI por defecto exige las nueve tareas, pero los datos disponibles preparados por DATA-213 solo contienen siete objetivos y semántica/traducción siguen bloqueadas. Ejecutar el modo subset o inventar etiquetas no satisface la orden.

**Decisión:** no se inicia entrenamiento con los datos actuales. Un workflow manual sin corpus validado solo automatizaría una corrida incompleta o fallida; no se crea una falsa ruta de lanzamiento. El gate sigue exigiendo manifiesto completo, evidencia de derechos por registro, datos válidos para las nueve tareas, cobertura exacta 97/97 y particiones sin fuga.


## 8. Inspección adicional de workflows y contrato de ejecución (2026-12-06)

Se inspeccionó el inventario real de `.github/workflows/` en la rama de DATA-30 y el CLI completo del motor:

- Existe `workflow_dispatch` en `.github/workflows/area-2-3-integration.yml`, pero ese workflow solo compila y prueba las áreas 2 y 3; no invoca `train:multitask-neural` ni crea checkpoints. No es un workflow de entrenamiento.
- Los workflows de adquisición/auditoría de Área 2 son source-specific y contienen pasos desactivados/retirados; no se deben reactivar ni sortear sin adaptar sus guards y contratos dentro de `2/`.
- El comando real `train:multitask-neural` acepta un JSONL privado y, por defecto, exige las nueve tareas. `--require-all-tags` exige cobertura de los 97 tags. El modo subset se excluye de la aceptación integral.
- El motor valida que cada ejemplo tenga `inputText`, `targetText`, tarea reconocida y tags de origen/destino existentes en el catálogo DATA-30. Guarda checkpoints en el workspace privado con permisos restrictivos.
- El workflow de integración existente no dispone de un archivo JSONL de nueve objetivos ni de almacenamiento persistente privado para checkpoint; conectarlo directamente al CLI sin completar esos requisitos produciría un fallo o una ejecución no válida.

**Conclusión operativa:** no se encontró un workflow de entrenamiento DATA-30 listo para lanzar. Tampoco hay una acción disponible en la conexión para enviar un dispatch a GitHub Actions. No se envía una corrida ficticia. La preparación pendiente es un pipeline de entrenamiento dedicado que consuma un manifiesto completo, valide procedencia/licencias, las nueve tareas y 97 tags, y escriba checkpoints privados en un runner autorizado.


## 9. DATA-218 — puerta ejecutable de integridad previa al lanzamiento (2026-12-06)

Se añadió `scripts/audit-data30-nine-task-launch-readiness.mjs` y el comando `npm run audit:multitask-launch-readiness -- <training.jsonl>`. La puerta falla de forma cerrada y exige, en un único JSONL privado:

- Las nueve tareas del motor.
- Cobertura exacta de los 97 tags dentro de cada tarea.
- Texto de entrada/objetivo no vacío y tags fuente/destino pertenecientes al catálogo DATA-30.
- Procedencia por registro con URL HTTPS, sourceId, documentId, SHA-256, evidencia de derechos y base admitida `public-domain` o `CC0-1.0`.
- Registros exclusivamente del split `train`.
- Supervisión específica por tarea, marcada `verified`, con definición y origen de anotación. Los tipos exigidos son: language-label, morphological-analysis, syntactic-analysis, semantic-relation, discourse-context, evidence-grounded-qa, continuation, parallel-translation y regional-attestation.

La auditoría no descarga datos, no fabrica etiquetas, no inicia entrenamiento ni escribe checkpoints. Solo informa contadores agregados, nunca texto fuente. Es una puerta de integridad de entrada, no una validación lingüística independiente ni prueba de calidad semántica.

**Resultado actual:** puerta implementada en la rama; todavía no se ha ejecutado contra un corpus integral porque no existe evidencia de un JSONL que satisfaga los nueve contratos. Semántica y traducción continúan siendo bloqueantes hasta que se adquieran/anoten datos auténticos y verificables. El motor no se declara entrenando.


## 10. DATA-220 — cobertura independiente de tags de origen y destino

La revisión del gate DATA-218 detectó que el control anterior combinaba tags de origen y destino en un único conjunto. Ese cálculo podía contar un tag como cubierto aunque apareciera solo como origen o solo como destino. Se corrigió la auditoría para exigir, por cada una de las nueve tareas, cobertura independiente 97/97 de `sourceLanguageTag` y 97/97 de `targetLanguageTag`.

Se añadió `tests/audit-data30-nine-task-launch-readiness.test.mjs` con dos escenarios automatizados:
- fixture contractual con nueve tareas y 97 tags en ambos lados, que debe pasar la puerta;
- fixture con tags de destino colapsados a un único tag, que debe fallar aunque los tags de origen cubran los 97.

Los tests se añadieron al conjunto de pruebas de Área 2, pero **no se han ejecutado en esta sesión** porque la conexión GitHub no proporciona shell ni runner. No se presenta el test como aprobado hasta observar un run CI del commit.

Este ajuste endurece la integridad de cobertura; no aporta corpus ni anotaciones, no resuelve la carencia de datos semánticos/traducción y no inicia entrenamiento.
