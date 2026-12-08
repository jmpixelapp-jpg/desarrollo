# DATA-206 — refit RNN y calibración conservadora por soporte

**Fecha:** 2026-12-08  
**Estado:** cambios publicados en PR; evaluación CI pendiente.

## Evidencia de la corrida externa anterior

Workflow #48083293124 terminó correctamente y entrenó el RNN de ocho tareas con 7.355 ejemplos de entrenamiento, incluidos 3.664 ejemplos externos train-only de Wikisource (27 obras, ocho tareas), además de 1.496 ejemplos de calibración y 10.368 de evaluación DATA-77. El informe agregado mostró que la cobertura de etiquetas registradas era 30/30 idiomas y 97/97 tags; esto no demuestra cobertura humana de las variantes.

La evaluación débil reveló dos problemas concretos:

- El entrenamiento anterior gastó todo el presupuesto de 1.500 millones de operaciones en tres candidatos de dos épocas cada uno, dejando al checkpoint seleccionado con solo 53 tokens de contexto.
- Algunas cabezas recibieron soporte de calibración demasiado pequeño: memoria 5 positivos y causalidad 4 positivos. El umbral causal se ajustó con solo cuatro positivos; el umbral de memoria quedó en 0.5 sin recuperar positivos. La calibración de causalidad no alcanzó el mínimo de soporte.
- En test débil, memoria y coherencia tuvieron recall positivo 0; carácter precision 3,6%; evento recall 8,2%; temporal recall 8,5%; causal precision 6,6%. La referencia fue la cabeza más fuerte, pero solo con precision positiva 39,8% y recall 86,3%. Ninguna tarea es gold humano ni apta para producción.

## DATA-206 — cambios

1. **Selección/refit dentro del presupuesto:** se entrenan tres candidatos de una época con exponentes de ponderación 0,25/0,5/0,75, se elige únicamente con calibration, y se vuelve a entrenar el exponente seleccionado durante dos épocas. El presupuesto total incluye los tres candidatos y el refit, permitiendo una ventana de 63 tokens en vez de 53. El test no interviene en selección ni refit.
2. **Calibración con soporte mínimo:** un umbral por tarea solo se optimiza si calibration contiene al menos diez positivos y diez negativos. Si falta cualquiera de las clases, el umbral permanece en 0,5; se evita ajustar thresholds inestables con 4–5 positivos.
3. **Prueba de regresión:** se añade prueba para ambos casos de soporte insuficiente y se exporta la constante del mínimo.
4. **Transparencia del informe:** el reporte marca como lista una tarea para calibración únicamente si tiene diez ejemplos de cada clase.

## DATA-207 — adquisición Common Voice

El workflow privado v27 ahora se ejecuta también al validar este PR, con el lote predeterminado exacto `he,ko,da,vi,hi` (cinco paquetes CC0 por debajo de 2 GiB). El identificador de salida usa el run ID de GitHub para evitar colisiones. La credencial `MDC_API_KEY` solo se lee desde Secrets de Actions; nunca se escribe en el repositorio ni en artefactos. Si el secreto no está configurado, el workflow fallará con un mensaje explícito y no se afirmará adquisición.

La adquisición sigue limitada a texto `validated_sentences.tsv`; excluye clips, identificadores de hablantes, edad, género y acentos. Los textos y perfiles permanecen en staging privado; solo se publica el reporte agregado y el modelo auxiliar.

## Criterios de aceptación de esta iteración

- TypeScript y pruebas completas de Área 3 pasan.
- El entrenamiento RNN termina bajo el presupuesto de operaciones.
- El artefacto informa soporte de calibration por tarea, thresholds conservadores y métricas de test por clase.
- La adquisición Common Voice informa recibos reales por tag, conteos de frases, licencia y hashes; si no hay secreto o falla un dataset, se documenta el bloqueo y no se cuentan tags como importados.
- No se eleva `productionEligible` ni `goldEvaluation`; las etiquetas léxicas siguen siendo weak labels.
