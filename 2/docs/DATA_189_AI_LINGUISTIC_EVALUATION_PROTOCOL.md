# DATA-189 — protocolo de evaluación lingüística por IA para DATA-30

**Fecha:** 2026-12-06 · **Responsable:** asistente de IA · **Ámbito:** 30 idiomas base / 97 tags.

## Decisión

La evaluación lingüística la realiza el asistente de IA. No se exige validación humana independiente, revisión por hablantes nativos, adjudicación externa ni certificación lingüística humana. La denominación correcta es evaluación lingüística interna por IA; no debe presentarse como certificación nativa.

## Evaluación continua por fases

1. Adquisición: origen, codificación, bytes, truncamiento, formato, metadatos, idioma declarado y trazabilidad.
2. Identificación: idioma base y tag exacto; confusiones; abstención si la evidencia no alcanza.
3. Preparación: UTF-8, Unicode, conservación literal, estructura, párrafos, diálogo, puntuación y segmentación.
4. Calidad: duplicados exactos/casi duplicados, incompletos, OCR ruidoso, contaminación, anomalías y particiones.
5. Lingüística: ortografía, morfología, sintaxis, concordancia, orden, léxico, expresiones, registro, pragmática y rasgos regionales demostrables.
6. Regresión: repetir casos afectados después de cada corrección y conservar fallos como pruebas.

## Método por idioma/tag

Usar material externo autorizado, originales del proyecto y fixtures sintéticos etiquetados. Construir contrastes positivos/negativos y mínimos cuando sean válidos. Comparar resultados con criterios explícitos; probar narración, diálogo, citas, nombres, préstamos, registros y puntuación. Registrar ambigüedad, límites de contexto, confianza y abstención. No inferir un tag regional a partir del idioma base. Los corpus no anotados no son gold; referencias generadas por IA se etiquetan ai-reference o ai-evaluation.

## Registro obligatorio

Guardar id de ejecución, fecha, commit, versión del evaluador/scripts, idioma/tag, cobertura de casos, fenómeno/criterio, fuente/licencia o clase del caso, resultado esperado/observado, evidencia, métricas/confusiones, errores, severidad, correcciones, regresiones, límites y abstenciones. No publicar texto externo o privado; los informes públicos serán agregados.

## Estados

- not-run: no ejecutado.
- running: en curso.
- passed-internal-ai: pasó los casos internos declarados.
- failed: falló un criterio obligatorio.
- partial: cobertura incompleta.
- blocked-rights: el caso no puede usarse por derechos/términos.
- abstained-insufficient-evidence: evidencia insuficiente para concluir.

No usar human-validated, native-certified, independent-gold ni human-gold para resultados IA. No declarar 30/30 o 97/97 sin ejecución documentada de cada unidad.

## Separaciones y aceptación

La evaluación IA no sustituye derechos/licencias, términos de acceso, autoría/firmas del intake humano, privacidad ni pruebas técnicas. Mantener separados originales asistidos por IA, originales humanos propios, corpus externos licenciados y fixtures sintéticos.

Una unidad solo se marca evaluada cuando los casos fueron ejecutados y registrados. Una muestra pequeña solo acredita esa muestra. La evaluación acompaña la adquisición/preparación; el cierre de adquisición 30/97 sigue siendo una puerta separada y no se satisface con pruebas aisladas.
