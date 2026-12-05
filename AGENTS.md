> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

---

# Instrucción obligatoria del propietario — datos externos licenciados y desarrollo paralelo

**Política vigente:** `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`  
**Ámbito:** RUNTIME-30, DATA-30 y COMPRENSIÓN-30.

**Regla operativa no negociable:** las tres carpetas trabajan simultáneamente y de forma continua. Ningún gate de una carpeta bloquea el inicio o la continuación del desarrollo independiente de otra. Los gates solo determinan aceptación y disponibilidad de entradas para integraciones dependientes. Las prioridades de producto ordenan integración, nunca una cola secuencial de trabajo. Política completa y procedimiento para resolver dependencias: [política vinculante de desarrollo paralelo](DESARROLLO_PARALELO_3_AREAS.md).

El propietario autoriza buscar, adquirir, descargar, almacenar, procesar y utilizar material externo en entrenamiento y/o evaluación cuando el acceso sea lícito y la licencia, el dominio público o el permiso del titular cubra cada operación concreta. **No limitar esta autorización a consulta de referencias ni volver a pedir permiso general.**

## Controles obligatorios por fuente

- Verificar fuente, titular, versión, licencia, jurisdicción, atribución y permisos específicos para descarga, almacenamiento, transformación, entrenamiento, evaluación y redistribución.
- Separar derechos del dataset, de las anotaciones y de los textos/obras subyacentes.
- Mantener manifiesto con rutas, hashes, licencia, procedencia, idiomas, tareas, transformaciones y usos autorizados.
- CC BY requiere atribución; CC BY-SA exige revisión de compatibilidad; CC BY-NC solo se usa si el proyecto y el uso son no comerciales; CC BY-ND no se usa para adaptaciones no permitidas.
- Dominio público se verifica por obra, edición y jurisdicción; no asumir que toda una colección está libre.
- Fuentes ambiguas o sin permiso suficiente quedan en cuarentena. Los pipelines genéricos sin manifiesto de licencia pueden seguir bloqueados hasta adaptarse; esto no revoca el permiso general para fuentes lícitas.
- Mantener separados datos externos licenciados, sintéticos propios, datos humanos propios y anotaciones humanas externas. No presentar los últimos como datos humanos recopilados por el proyecto.
- No eludir controles de acceso, términos de servicio, límites técnicos, privacidad ni consentimiento.

## Desarrollo simultáneo

Las áreas 1, 2 y 3 deben avanzar en paralelo. Las puertas de validación regulan afirmaciones de cobertura y calidad; no deben detener tareas independientes de otras áreas.

## Registro obligatorio

Después de cada lote, actualizar estado, plan y bitácora del área afectada con rutas, commits, pruebas, CI observada, límites y próximos pasos. Distinguir claramente CI aprobada, fallida, cancelada y en ejecución. No declarar comprensión humana ni cobertura 30/30 a partir de fixtures sintéticos o de una muestra monolingüe.

## Material histórico en cuarentena

Los 29 registros de `3/corpus/human/` siguen en cuarentena hasta que se auditen individualmente la licencia, los derechos subyacentes, la jurisdicción y el uso previsto. La autorización nueva no los aprueba automáticamente.

## Fuente externa ya incorporada

LitBank está fijado en `3/data/external-litbank/`, con licencia declarada CC BY 4.0, atribución y manifiesto. Su muestra Alice es inglesa y solo constituye un primer baseline de importación/evaluación; no es cobertura multilingüe. GLUCOSE CC BY-NC permanece pendiente de verificar compatibilidad no comercial.


## Fuente externa narrativa adicional

StorySparkQA está incorporado como muestra MIT en `2/data/external-storysparkqa/`: 19 QA de *The Tale of Peter Rabbit*, cuya obra original está revisada como dominio público en Brasil/EE. UU. La licencia MIT cubre el dataset; la obra subyacente tiene su propia revisión de derechos. Área 3 dispone de adaptador y scorer, pero no se han evaluado predicciones. No importar otras obras de StorySparkQA sin auditoría individual.

 
## Reafirmación de política externa — 5 de diciembre de 2026

La política transversal vigente continúa siendo `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`, que sustituye a la política histórica `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`. Los guards y tests que aún lleven el ID anterior deben actualizarse para reflejar la autorización vigente, sin relajar las guardas específicas de licencia. Mantener bloqueados los pipelines genéricos no revisados; continuar con adaptadores por fuente que verifiquen licencia, derechos subyacentes, atribución, procedencia, privacidad y uso concreto.
