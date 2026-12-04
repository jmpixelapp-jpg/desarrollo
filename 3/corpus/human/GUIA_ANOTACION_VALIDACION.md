# Guía de anotación y validación humana — COMPRENSIÓN-30

> **Alcance vigente:** solo textos originales del proyecto o textos aportados directamente por sus autores/titulares con permiso explícito y documentado. No usar el directorio `3/corpus/human/` histórico: sus 29 textos de terceros están en cuarentena y todos los análisis anteriores son no reutilizables.

**Norma:** [PROJECT_PERMISSIONS.md](../../../PROJECT_PERMISSIONS.md), [AGENTS.md](../../../AGENTS.md).

## 1. Material que puede admitirse

- Textos originales escritos por el propietario/equipo del proyecto.
- Textos encargados específicamente al proyecto, con cesión/licencia/permiso escrito suficiente para anotación, evaluación y los usos declarados.
- Fixtures sintéticos creados por el proyecto para pruebas técnicas.

No admitir obras descargadas de webs, corpus públicos, libros, entradas de diccionario, traducciones, transcripciones, artículos ni fragmentos de terceros. No usar CC0/dominio público como excepción automática: la política actual permite consulta de referencia, no importación al corpus.

Antes de aceptar una contribución humana, registrar la identidad/rol del autor según política de privacidad, la declaración de autoría, el permiso específico concedido, alcance, fecha, idioma/variante y restricciones. No solicitar datos personales innecesarios.

## 2. Estados que nunca deben mezclarse

| Estado | Significado | ¿Cuenta como gold? |
|---|---|---|
| `project_original_draft` | Borrador original escrito para el proyecto | No |
| `author_submitted_with_permission` | Original aportado por su autor/titular con permiso documentado | No |
| `integrity_audited` | UTF-8, offsets, hashes y metadatos comprobados | No |
| `engine_analyzed` | El motor generó candidatos sobre un texto autorizado del proyecto | No |
| `human_annotated` | Una persona añadió etiquetas | No, por sí solo |
| `human_gold_adjudicated` | Dos anotaciones independientes revisadas y desacuerdos adjudicados | Sí, solo para unidades aprobadas |

No convertir material sintético en corpus humano ni en gold por haber pasado validación estructural.

## 3. Protocolo de anotación gold

Cada unidad evaluable necesita:
- Dos anotadores independientes, competentes en el idioma/variante exactos y familiarizados con el registro.
- Primera pasada a ciegas, sin mostrar salidas del motor antes de la anotación inicial.
- Un adjudicador competente para resolver desacuerdos; conservar las decisiones originales y la resolución.
- Registro de idioma, locale, texto original, autoría/permisos, guía, fecha, decisión e incertidumbre.
- Etiqueta explícita de incertidumbre cuando el texto no permita decidir. No forzar identidad, causa, cronología o hablante.

Sin dos revisores competentes y adjudicación, el estado permanece `human_annotated` o `pending_review`, nunca `human_gold_adjudicated`.

## 4. Fenómenos que se anotan

Anotar solo lo que el texto propio/autorizado respalda, con evidencia exacta:
1. Menciones, entidades, alias, atributos y posesiones explícitamente atribuidos.
2. Correferencia, pronombres, sujetos omitidos, referencias ambiguas y no resueltas.
3. Proposiciones, predicados, participantes, polaridad, modalidad, tiempo/aspecto y alcance.
4. Acontecimientos, roles semánticos y participantes.
5. Temporalidad y causalidad: antes/después/simultaneidad/duración, causa explícita/hipotética o mera sucesión.
6. Discurso y diálogo: cita, hablante confirmado/candidato/no resoluble.
7. Continuidad: cambios de estado, conocimiento, relaciones, contradicciones y posesiones.

No convertir hipótesis de superficie en hechos. Mantener `confirmed`, `candidate`, `ambiguous`, `insufficient_evidence` y `rejected` según el esquema vigente.

## 5. Evidencia y offsets

- El original del proyecto es inmutable. No corregir silenciosamente ortografía ni normalizar el snapshot fuente.
- Registrar offsets UTF-16 sobre la cadena exacta, con `start` inclusivo y `end` exclusivo.
- El excerpt debe coincidir exactamente con el snapshot autorizado.
- No cortar pares sustitutos, grafemas ni secuencias ortográficas.
- Glosas propias pueden ir en campos separados; nunca reemplazar la evidencia original.
- Toda decisión debe rastrearse a uno o más spans del texto aportado con derechos claros.

## 6. Controles Unicode

Los controles de formato, incluidos U+200C ZERO WIDTH NON-JOINER y U+200D ZERO WIDTH JOINER, pueden ser necesarios para la ortografía de un idioma. No eliminarlos de forma automática. El snapshot se conserva exactamente; toda normalización se documenta como vista derivada propia y reversible.

## 7. Cuarentena del material externo anterior

`3/corpus/human/` contiene 29 archivos históricos incorporados bajo una autorización anterior. Actualmente todos están `quarantined-historical-not-for-use`. No abrirlos con scripts, analizarlos, anotarlos, evaluarlos, entrenar con ellos ni usar sus resultados. El manifiesto conserva únicamente procedencia y hashes para trazabilidad. La carpeta no es corpus activo, gold, fixture ni parte del producto.

Los informes `ANALISIS_INICIAL_2026-12-03.md` y `ANALISIS_29_IDIOMAS_2026-12-03.md` son resultados históricos no reutilizables. Los comandos de auditoría/análisis están bloqueados.

## 8. Pruebas

Todas las pruebas automatizadas usan exclusivamente textos originales o fixtures sintéticos creados por el proyecto. No se descargan ni copian frases de sitios externos, incluso para pruebas en memoria.
