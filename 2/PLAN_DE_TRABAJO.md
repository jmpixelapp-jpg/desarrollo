# Plan de trabajo — CARPETA 2 — INTELIGENCIA NARRATIVA Y BASE DE CONOCIMIENTO

Este plan es vivo. Marcar una tarea como terminada exige implementación comprobada, pruebas y documentación.

## Objetivo y límites
## Misión exclusiva
Construir el subsistema que comprende y organiza lo que ocurre en la obra a partir de texto estructurado y evidencias. Debe recuperar información con precisión, mantener ambigüedades visibles y formar un conocimiento narrativo verificable.

### Incluye
- Detección de menciones y candidatos de entidades: personajes, animales, lugares, objetos, grupos, instituciones y conceptos.
- Resolución de identidad, nombres, alias, homónimos, cambios de nombre, identidades ocultas y fusiones solo con autorización explícita.
- Correferencia nominal, pronominal, descriptiva y elíptica; sujetos omitidos, hablantes y participantes del diálogo.
- Acciones, predicados, participantes, roles semánticos, estados, intenciones explícitas y cambios de estado.
- Acontecimientos, escenas como unidades referidas por la ingesta, secuencias, cadenas de eventos y vínculos explícitos.
- Relaciones entre personajes y sus transiciones, alianzas, conflictos y cambios, siempre con evidencia.
- Conocimiento de personajes: qué sabe, cree, ignora, descubre, oculta, comunica o recibe cada personaje y cuándo.
- Ideas, temas, observaciones, preguntas y respuestas, compromisos, promesas, secretos, revelaciones y asimetrías de información.
- Objetos, atributos, posesión, localización, estados y trayectorias.
- Lugares, presencia, desplazamientos y transiciones.
- Referencias temporales, anclas, intervalos, simultaneidad y orden parcial de acontecimientos.
- Grafo de conocimiento narrativo, afirmaciones, procedencia, historial y actualizaciones incrementales.
- Resolución de contradicciones entre afirmaciones narrativas, sin decidir silenciosamente cuál es verdadera.

### No incluye
- Leer binarios ni reconstruir maquetación/OCR: consume el resultado de Carpeta 1.
- Diagnóstico de ortografía, gramática editorial, estilo, ritmo o calidad del texto.
- Dictaminar si una novela funciona, si una trama está bien cerrada o recomendar reescrituras.
- Modificar el manuscrito o confirmar automáticamente el canon del escritor.
- Crear interfaz gráfica o ejecutar procesos por cuenta propia.

## Fases
1. [ ] Auditar los extractores, conocimiento y grafos existentes; identificar capacidades, límites y duplicaciones. **Parcial:** `docs/REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2.md` registra 11 módulos y `src/execution-planner.ts` describe un DAG por artefactos; faltan consumidores runtime, costes medidos, auditoría del grafo completo y ejecución de suites.
2. [ ] Definir entidades, menciones, afirmaciones, participantes, eventos y relaciones como candidatos con evidencia. **Parcial:** contrato común, validación de evidencia, extractores de menciones/referencias, registro versionado de módulos y salidas de candidatos implementados; faltan extracción abierta y demás tipos narrativos, orquestación y validación runtime.
3. [ ] Fortalecer desambiguación de identidad y correferencia multilingüe.
4. [ ] Mejorar comprensión de oraciones complejas: cláusulas, sujetos compartidos, elipsis, cambios de sujeto y referencias ambiguas. **Parcial:** relativas heurísticas, sujeto compartido en coordinación directa, gapping preposicional y candidatos de primera persona gramatical no expresada ES/PT en inicio, coordinación y subordinación; comparación morfológica principal-subordinada sin resolver correferencia; siguen pendientes validación sintáctica, otros tipos de elipsis, segunda/tercera persona, cambios de sujeto y coordinación compleja.
5. [ ] Construir extracción de acciones/eventos y su estructura temporal y causal explícita.
6. [ ] Completar perfiles de personajes: estados, conocimiento, objetivos, relaciones y trayectorias.
7. [ ] Unificar objetos, lugares, ideas, diálogo, secretos, promesas y recepción de información en un grafo coherente.
8. [ ] Crear detección de contradicciones entre afirmaciones con revisión humana y trazabilidad.
9. [ ] Implementar consultas y vistas de conocimiento reproducibles, aisladas por proyecto.
10. [ ] Entregar adaptador público y fixtures de contrato para Carpeta 3. **Parcial:** adaptadores canónicos documental, libro y bundle EPUB 1.0.0 creados; faltan ejecución de la suite completa y pruebas cruzadas en runtime con Carpeta 1/3.

## Criterio para dar una fase por terminada
- Código funcional dentro de esta carpeta.
- Tipos y API pública documentados.
- Pruebas automatizadas positivas, negativas y de límites.
- Typecheck/build/tests ejecutados y resultado registrado.
- Evidencia, offsets, procedencia y límites verificados.
- Estado y bitácora actualizados.
- Sin dependencias privadas de las otras carpetas.

## Próxima tarea
Área 2 y sus integraciones con Áreas 3 y el pipeline global 1–2–3 superan CI en el HEAD `ffc105e535510b8a91ac13149ed404a64f0acd3a`:

- [Workflow Área 2–3 #46349341303](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349341303): instalación, typecheck/build, suite Área 2 **421/421**, Área 3 **637/637** e integración 2→3 **8/8**, todo aprobado.
- [Workflow global 1–2–3 #46349341224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349341224): typecheck/build de las tres áreas, suite Área 1 **386/386**, Área 2 **421/421**, Área 3 **637/637** e integración cruzada **14/14**, todo aprobado.

El paquete sigue en 0.12.7; conjunto nativo 0.3.0, once handlers y 421 pruebas en 15 archivos. La siguiente prioridad es una ejecución end-to-end que invoque el productor real `resolveNarrativeDialogueParticipants`, proyecte su salida al envelope wire 1.0.0 y la entregue al handler de Área 2 y al adaptador de Área 3 con el mismo snapshot/revisión. La integración 2→3 actual consume resultados de Área 2, pero no demuestra que el productor real haya generado el payload. Falta también una ejecución runtime del productor libro/EPUB real de Área 1 con los adaptadores de Área 2.

El runner todavía registra artefactos iniciales como `producedBy: caller` y no autentica criptográficamente el origen del productor; la identidad/versión debe validarse en el host o añadirse mediante un contrato de atestación coordinado. Después medir coste y diseñar persistencia/reanudación, caché e invalidación. Mantener gapping y sujeto implícito sin ampliaciones hasta disponer de corpus anotado y métricas de precisión/recobrado. La fase 4 sigue parcial hasta validar sintaxis, coordinación compleja, elipsis y cambios de sujeto.

## Programa multilingüe obligatorio — 30 idiomas

Consultar docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md.
1. [ ] Crear registro versionado de perfiles lingüísticos y variantes para los 30 idiomas.
2. [ ] Ampliar detección de menciones, nombres, alias y formas flexionadas por idioma/script.
3. [ ] Implementar correferencia pronominal/descriptiva/elíptica por idioma, con orden sintáctico y morfología específicos.
4. [ ] Ampliar extracción de diálogo, hablantes, acciones, eventos, relaciones, conocimiento y tiempo con fixtures por idioma.
5. [ ] Modelar variantes de nombres, transliteraciones y equivalencias entre idiomas con revisión, evidencia y sin fusiones automáticas.
6. [ ] Producir contexto narrativo trazable y alineable que pueda consumir Carpeta 3 para traducción literaria.
7. [ ] Validar cada idioma de forma independiente y mantener la matriz de cobertura/limitaciones.

La prioridad inmediata sigue siendo terminar la cobertura estructural y la validación del paquete actual; ampliar inventarios sin corpus y pruebas no cuenta como soporte lingüístico.


## Reorganización integral obligatoria
La arquitectura, reparto, secuencia, orquestación, 30 idiomas/870 pares y puertas G0–G6 están definidos en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`. Prioriza tareas del área; cada extractor debe tener consumidor, evidencia, estado, presupuesto y pruebas de integración. Lo pendiente no pasa a completado por esta reorganización documental.


## Inventario maestro y siguiente tarea
El alcance completo compartido y los IDs de capacidades están en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. El desglose técnico de esta área está en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`; la cobertura multilingüe está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. Estos documentos prevalecen como backlog detallado; este plan conserva prioridades operativas. En cada sesión actualizar estado/bitácora y seleccionar el pendiente de mayor prioridad con dependencias satisfechas.
