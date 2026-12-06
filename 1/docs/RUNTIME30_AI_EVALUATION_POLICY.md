# RUNTIME-30 — política operativa de evaluación lingüística por IA

**Vigente desde:** 2026-12-06  
**Ámbito:** exclusivamente RUNTIME-30, carpeta `1/` del repositorio `jmpixelapp-jpg/desarrollo`, rama `main`.  
**Autoridad:** instrucción expresa del propietario del proyecto. Este documento prevalece sobre requisitos históricos incompatibles de revisión humana.

## Decisión del propietario

RUNTIME-30 **no tendrá validación humana externa como requisito, dependencia ni puerta de aceptación**. No se planificará ni esperará un equipo de hablantes, revisores nativos, adjudicadores o autenticadores externos para continuar, integrar o finalizar el producto.

El asistente de IA asumirá la responsabilidad operativa de evaluar las capacidades lingüísticas, detectar fallos, proponer y aplicar correcciones, ejecutar regresiones y documentar los resultados. El desarrollo de las capas lingüísticas y su evaluación avanzarán en paralelo.

Esta decisión no autoriza a inventar revisores, credenciales, consensos, corpus humanos, anotaciones verificadas ni resultados. Tampoco convierte una evaluación de IA en certificación humana independiente.

## Modelo de evaluación obligatorio

La evaluación interna dirigida por IA debe cubrir, por idioma base y variante cuando existan recursos:

1. **Morfología:** segmentación morfológica, lema, categoría, flexión, derivación, rasgos y alternativas; comprobar irregularidad, productividad y límites de cobertura.
2. **Sintaxis:** constituyentes, dependencias, cláusulas, concordancia, orden, elipsis, alcance y ambigüedad; comprobar tanto estructuras conocidas como construcciones no cubiertas.
3. **Semántica contextual:** polisemia, selección de sentido, papeles semánticos, relaciones, negación, modalidad, tiempo, causalidad, correferencia y coherencia local.
4. **Pragmática y cultura:** actos de habla, implicaturas, cortesía, registro, idiomatismos, ironía, metáfora y diferencias regionales; abstenerse cuando la evidencia cultural sea insuficiente.
5. **Integración y reconciliación:** cotejar evidencia y offsets entre capas, preservar lecturas alternativas, detectar contradicciones y abstenerse de resolver casos sin soporte.
6. **Robustez:** casos adversariales, entradas ruidosas, Unicode, mezcla de idiomas, cambios de variante, textos abiertos y regresiones cruzadas.

## Protocolo de evaluación IA

- Construir y mantener conjuntos de evaluación propios, con casos positivos, negativos, ambiguos, adversariales y de abstención. Marcar cada caso según su procedencia: ejemplo original generado por IA, caso derivado de fuente externa autorizada, caso sintético de contrato o caso evaluado sobre texto real no anotado.
- No etiquetar conjuntos creados o anotados por IA como `human-gold`, `independent-gold` ni como consenso de hablantes. Usar `ai-reference`, `ai-reviewed` o `internal-evaluation`.
- Contrastar las salidas con gramáticas, diccionarios, referencias lingüísticas y corpus externos únicamente cuando su uso esté permitido por la política de corpus y su licencia/procedencia esté verificada. La política de corpus no se amplía por este documento.
- Aplicar al menos dos pasadas conceptualmente separadas: evaluación principal y revisión adversarial/contraejemplos. Registrar desacuerdos, incertidumbre y límites; una segunda pasada del mismo sistema no equivale a independencia estadística.
- Medir precisión/recall/F1 solo cuando existan etiquetas de referencia adecuadas y comparables. En otros casos informar cobertura, consistencia, tasa de abstención, errores observados y límites, sin fabricar métricas.
- Separar resultados por idioma base, variante exacta, escritura, fenómeno lingüístico, capa y versión de recursos. No extrapolar el resultado de un idioma a sus variantes.
- Conservar evidencia trazable: texto/caso permitido, locale, spans UTF-16, salida, criterio, resultado, motivo de fallo, corrección, regresión y commit. No almacenar ni publicar material externo que la política de corpus prohíba.
- Repetir la evaluación después de cada corrección relevante y ejecutar regresiones cruzadas para evitar degradaciones en otros idiomas.

## Estados y contadores

Mantener separados:

- `implementationStatus`: capacidad implementada o no.
- `runtimeExecutionStatus`: capa realmente ejecutada, parcial, no disponible o rechazada.
- `aiEvaluationStatus`: pendiente, en curso, aprobada, parcial o fallida.
- `technicalCiStatus`: build, type-check, tests, guards, benchmarks y matriz de plataformas.
- `externalHumanCertification`: `not-required` / `not-in-scope`; nunca es un bloqueo de RUNTIME-30.
- `humanGoldStatus`: solo se informa como no disponible/no requerido para esta ruta; no se usa como puerta de aceptación del producto.

No reutilizar el antiguo contador `0/30` y `0/97` de aceptación humana como si fuera el progreso de evaluación IA. Hasta que se ejecute una evaluación IA documentada para cada unidad, informar `AI-evaluated: pendiente de medición` o el conteo exacto obtenido. No transformar pruebas técnicas en aprobación lingüística.

## Criterio de aceptación operativa RUNTIME-30

Un idioma o variante puede marcarse como **AI-evaluated / accepted-internal** solo cuando:
- sus capacidades declaradas se ejecutan realmente en el runtime;
- existe cobertura evaluada de las cinco capas y de la integración;
- se han ejecutado casos ordinarios, ambiguos, negativos y adversariales apropiados;
- los resultados, errores, abstenciones y limitaciones están documentados;
- las regresiones pertinentes pasan en el commit indicado;
- no existen fallos críticos conocidos ocultos por promedios o por otras variantes.

La aceptación interna por IA debe permanecer claramente etiquetada como tal. No significa validación humana independiente, certificación nativa ni comprensión universal. Los requisitos de producto deben describir la cobertura y las limitaciones concretas, no afirmar perfección absoluta.

## Responsabilidad y prioridad

El asistente debe trabajar sobre el repositorio real, en `main`, respetar las instrucciones del propietario, revisar el estado antes de editar, implementar cambios funcionales, ejecutar CI y actualizar la documentación persistente. No debe pedir al propietario que programe, consiga revisores o repita autorizaciones ya concedidas.

La prioridad es el avance práctico de RUNTIME-30: morfología, sintaxis, semántica, relaciones gramaticales/semánticas, pragmática, ambigüedad, cobertura regional, integración y evaluación IA en paralelo.

## Corpus y propiedad intelectual

Esta política no amplía ni sustituye `PROJECT_PERMISSIONS.md`, `AGENTS.md` ni `1/data/external-corpus/authorized-literature-sources-v1.json` en materia de fuentes. Solo pueden usarse las fuentes exactas y operaciones autorizadas por esas reglas. Mantener licencias, jurisdicción, procedencia, hashes y restricciones de privacidad. No copiar código de terceros ni presentar corpus de terceros como propiedad original del proyecto.

## Documentos históricos

Las referencias anteriores a validación humana obligatoria, doble revisión, adjudicación externa, autenticación de hablantes o contadores 0/30 y 0/97 se conservan únicamente como registro histórico de la política anterior. No son tareas pendientes, no son puertas de aceptación y no pueden bloquear el desarrollo actual. Si un documento operativo contradice esta política, esta política vigente prevalece y el documento contradictorio debe actualizarse.
