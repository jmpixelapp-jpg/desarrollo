# DATA-256 — Piloto real de adquisición y entrenamiento ELTeC-rom + MOT + Tamil CC0

Fecha de ejecución: 2026-12-07  
Workflow: [47780590122](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47780590122)  
Commit evaluado: `e1cab919dd35a937062647e35ab1bd3ddb01d1a6`  
Job de adquisición y entrenamiento: `146498332955` (conclusión `success`)  
Artefacto: [data30-romanian-mot-eight-plus-tamil-cc0-generation-pilot](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47780590122)

## Resultado confirmado

Se ejecutó adquisición desde tres fuentes externas autorizadas y se entrenó el motor DATA-30 con una tarea de generación/continuación débil:

| Fuente | Evidencia de adquisición | Derechos registrados |
|---|---:|---|
| ELTeC-rom, commit `418e9a9e92ade7656e191e71ccd99abf44e4763d` | 88 documentos elegibles, 88 aceptados, 0 en cuarentena; 104.629 train, 21.528 dev y 12.800 test disponibles antes del límite de selección | Colección CC-BY-4.0; admisión limitada a textos cuya base de derechos se registró como dominio público |
| MOT v1.11 | 1.172.358 documentos leídos; 815.927 usados; ocho idiomas | CC-BY-4.0; conservar atribución y procedencia |
| `mozhi-ai/tamil-corpus`, revisión `a800e57` | 63 shards; 546.966 filas leídas; 294.651 documentos elegibles | CC0 según el adaptador/manifiesto de la fuente |

Idiomas incorporados al piloto: rumano (ELTeC-rom), griego (`el`), persa (`fa`), indonesio (`id`), coreano (`ko`), tailandés (`th`), turco (`tr`), urdu (`ur`), vietnamita (`vi`) y tamil (`ta`).

Para cada uno de los diez idiomas se seleccionaron 2.000 ejemplos de entrenamiento, 500 de desarrollo y 500 de prueba: 20.000 ejemplos train, 5.000 dev y 5.000 test. El corpus completo no se copió al repositorio; el informe registra `rawTextIncluded: false`.

## Entrenamiento y evaluación

- Checkpoint creado: `data30-multitask-1796634345342.json`.
- Una tarea activa: `generation`; perfil de supervisión: continuación derivada automáticamente y débil.
- Ocho épocas; pérdida de entrenamiento bajó de 3,570989 a 3,225441.
- Test held-out: 5.000 ejemplos, pérdida media 5,184916, exactitud token teacher-forced 42,4346%.
- Generación libre: 0 coincidencias exactas de 5.000; tasa exact-match 0%.

La reducción de pérdida de entrenamiento confirma que el proceso de optimización se ejecutó, pero la brecha con test y el 0% de coincidencia exacta en generación libre muestran que este checkpoint **no demuestra generación útil ni competencia lingüística**. Teacher-forced accuracy no debe confundirse con generación autónoma. La coincidencia exacta es una métrica estricta y no mide equivalencia semántica.

## Límites y trabajo siguiente

1. Auditar y corregir el estado informativo del manifiesto MOT: el informe resumido de este workflow etiquetó `motSource.status` como `acquisition-not-completed` aunque el log del adaptador confirmó `MOT_PD_CC_BY_4_0_MULTILINGUAL_ACQUISITION_READY`, 1.172.358 documentos leídos y 815.927 usados. No interpretar ese campo resumido como fallo de adquisición.
2. Mantener el checkpoint como baseline experimental, sin promoverlo a modelo competente.
3. Mejorar tokenización, vocabulario/OOV y la formulación de la tarea de generación; evaluar por idioma con métricas teacher-forced y free-running.
4. Incorporar ejemplos con supervisión humana o gold y particiones por obra/documento, no solo proxies automáticos.
5. Continuar adquisición para los 30 idiomas y 97 variantes, y cubrir las nueve tareas con métricas independientes. Este piloto cubre diez idiomas y una tarea: no es finalización DATA-30.
6. Ejecutar y auditar el piloto literario CC0 de siete tareas, que seguía activo en el mismo workflow al momento de esta documentación.

## Trazabilidad

El artefacto de Actions conserva manifiestos de adquisición, resumen de entrenamiento y checkpoint durante el periodo de retención de GitHub Actions. Los textos originales no se incluyen en el artefacto de informe. Los hashes SHA-256 de los archivos MOT y los detalles por idioma se encuentran en el log del job y en el manifiesto adjunto al artefacto.
