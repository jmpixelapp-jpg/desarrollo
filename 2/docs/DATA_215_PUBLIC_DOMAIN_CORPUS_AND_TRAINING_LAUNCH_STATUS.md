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
