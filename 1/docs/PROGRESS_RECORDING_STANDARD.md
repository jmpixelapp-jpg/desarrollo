# Norma permanente de registro de avances — RUNTIME-30 / Área 1

**Estado:** obligatoria para cada tanda de desarrollo.  
**Repositorio:** `jmpixelapp-jpg/desarrollo` · **Rama de trabajo:** `main`.  
**Documento maestro de estado:** [`1/ESTADO_FASE_1_30_IDIOMAS.md`](../ESTADO_FASE_1_30_IDIOMAS.md).

## Regla principal

Ninguna tanda de implementación se considera documentada hasta que el mismo trabajo actualice el registro persistente del proyecto. Esto se aplica también a cambios parciales, correcciones de errores, pruebas, integraciones y trabajo que termine bloqueado o sin aprobar.

El asistente y cualquier colaborador deben dejar por escrito **qué se hizo, qué se comprobó, qué no se pudo comprobar y cuáles son los próximos pasos**. No basta con informar el avance únicamente en una conversación.

## Registro obligatorio al terminar cada tanda

Añadir una entrada nueva al principio del documento maestro (la más reciente arriba), con:

1. **Corte y referencia:** fecha, rama, commit(s) relevantes y versiones exactas del runtime, segmentador, adaptadores, esquemas o perfiles modificados.
2. **Avances ejecutados:** cambios funcionales concretos, comportamiento añadido/corregido y alcance que permanece sin resolver.
3. **Archivos afectados:** rutas y enlaces a código, pruebas y documentación actualizados.
4. **Validación reproducible:** workflow/job, commit validado, suite y conteos exactos; indicar por separado build/type-check, pruebas unitarias, regresiones, benchmarks, auditorías, integraciones y plataformas.
5. **Estado real de CI:** usar estados explícitos `success`, `failure`, `cancelled`, `queued/in_progress` o `skipped`. Una ejecución cancelada, en cola u omitida nunca se presenta como aprobada.
6. **Límites y riesgos:** idiomas/variantes, corpus, reglas, capas lingüísticas, plataformas o contratos que siguen sin validación.
7. **Próximos pasos priorizados:** tareas ordenadas por prioridad, dependencia y criterio verificable de aceptación.
8. **Permisos y procedencia:** indicar si se consultó material externo y bajo qué permiso; separar estrictamente referencias, notas propias, fixtures sintéticos y recursos originales del producto.

Si una métrica no fue medida, escribir `pendiente de medición`; no estimarla. No elevar porcentajes por tener una ruta catalogada, una compilación verde o una prueba sintética aprobada.

## Fuentes de verdad y consistencia

- El estado acumulado y el plan inmediato viven en [`ESTADO_FASE_1_30_IDIOMAS.md`](../ESTADO_FASE_1_30_IDIOMAS.md).
- Las especificaciones de cada API deben actualizarse cuando cambie su contrato, esquema, versión, limitación o comportamiento.
- El README debe apuntar al estado maestro y mostrar las versiones actuales, no mantener números históricos en su cabecera.
- Los resultados de CI deben atribuirse al commit realmente ejecutado. No atribuir una suite verde a cambios posteriores que no formaban parte de ese commit.
- Si otros colaboradores están modificando `main` al mismo tiempo, volver a leer la versión vigente antes de editar y preservar sus cambios. No sobrescribir cambios concurrentes.
- Cuando una ejecución se cancele por concurrencia, documentar la cancelación y programar/recomendar una validación del estado actual de `main`; no convertirla en éxito.

## Política vigente de material externo

Prevalecen [`PROJECT_PERMISSIONS.md`](../../PROJECT_PERMISSIONS.md) y [`AGENTS.md`](../../AGENTS.md); el resumen operativo del Área 1 está en [`EXTERNAL_CORPUS_TRAINING_POLICY.md`](EXTERNAL_CORPUS_TRAINING_POLICY.md). La política vigente OWNER-CC0-PD-TEST-VALIDATION-2026-12-05 autoriza únicamente las 30 fuentes exactas de la allowlist RUNTIME-30, con CC0 1.0 o dominio público verificado por obra y jurisdicción, para pruebas funcionales y validación temporal del runtime. Se prohíbe entrenar modelos/perfiles/n-gramas, crear datasets derivados o incorporar datos al producto/biblioteca.

Antes de cada adquisición, volver a comprobar identidad de fuente, versión, título/autor, licencia, jurisdicción, evidencia y hashes. El texto bruto y OCR permanecen solo en memoria/temporales privados eliminados al terminar, y no se versionan ni se publican en logs o artefactos CI. Los informes solo conservan hashes, procedencia y métricas técnicas, sin contenido fuente. Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus y cualquier fuente no listada siguen bloqueados. Separar recursos autorizados, fixtures sintéticos, borradores propios y evaluación humana. No presentar una prueba técnica de runtime como validación lingüística; la aceptación gold requiere revisión humana independiente y adjudicación.

## Criterio de cierre de una tanda

Antes de dar el trabajo por informado, deben existir:

- una entrada fechada y verificable en el documento maestro;
- especificaciones y pruebas actualizadas cuando el cambio lo requiera;
- resultados de CI descritos con su estado real;
- limitaciones y pendientes explícitos;
- próximos pasos con condiciones comprobables.

La respuesta de cierre al usuario debe resumir el resultado y enlazar la documentación actualizada. Esta norma es permanente y no requiere que el propietario vuelva a solicitarla.
