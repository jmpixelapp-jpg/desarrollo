# DATA-205 — priorización de brechas de supervisión por tarea y locale exacto

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama:** `data30/neural-gap-priority-queue-20261208`  
**Estado:** validador, informe y pruebas añadidos; CI pendiente.

## Diagnóstico que motiva el cambio

El workflow COMPRENSIÓN-30 #48091676064 terminó correctamente con adquisición privada, entrenamiento, evaluación y limpieza de staging. El informe agregado registró:

- 1.940 documentos DATA-77.
- 1.888 ejemplos externos Wikisource, todos train-only, procedentes de 27 obras/grupos y 27 idiomas base.
- 5.574 ejemplos train combinados, 1.496 calibration y 10.368 test.
- Cobertura de presencia: 30/30 idiomas y 97/97 tags en las tres particiones.
- Auditoría de soporte real por tarea/locale: incompleta. Solo 88/776 combinaciones task-locale alcanzaron el mínimo en train, 29/776 en calibration y 238/776 en test.

La cobertura 30/97 anterior significa que cada etiqueta de locale aparece en el conjunto, no que cada una tenga suficientes ejemplos independientes para las ocho tareas. El informe de evaluación débil obtuvo macro-F1 medio 0,3872 y balanced accuracy media 0,5016; no es evaluación gold humana.

## Cambios DATA-205

### Validador de feed

`scripts/validate-neural-training-feed.mjs` añade `byTaskLanguageVariantLabelSplit`. Cada celda contiene únicamente:
- cantidad de ejemplos;
- cantidad de obras independientes (`workId` distintos).

La clave conserva tarea, idioma base, variante exacta, etiqueta y partición. No se guardan texto, IDs, URLs ni hashes de documentos en los agregados.

### Priorizador de adquisición

Nuevo `scripts/report-neural-training-gaps.mjs` y comando:

```bash
npm run report:neural-training-gaps -- --manifest <manifest.json> --catalog <target-registry.json> --output <gaps.json>
```

El informe compara cada celda de 30 idiomas × 97 pares exactos × 8 tareas × 2 etiquetas × 3 particiones con umbrales configurables (por defecto: al menos 2 ejemplos y 2 obras independientes). Ordena brechas por déficit, resume por idioma, tarea y partición y no incluye texto ni identificadores.

### Pruebas

Se añaden pruebas para:
- matriz completa 30/97 y cálculo de brechas;
- rechazo de soporte inflado por muchos ejemplos de una sola obra;
- rechazo de manifiestos, umbrales y locales no registrados inválidos;
- privacidad de la salida agregada.

## Próxima aplicación

Ejecutar el validador sobre el feed neuronal real para producir el manifiesto agregado; ejecutar después el nuevo priorizador y adquirir nuevas obras en los idiomas/tareas/particiones con mayor déficit. No copiar la misma obra a varias particiones ni convertir etiquetas weak/AI-reviewed en gold. La prioridad inicial del siguiente lote es ampliar obras independientes por locale, especialmente para memory, character, event, causal y coherence, según las métricas del informe.

## Límites

Este cambio mejora la observabilidad y el orden de adquisición; no descarga corpus ni entrena por sí mismo. El run #48091676064 pertenece a una rama colaboradora independiente y aquí se cita como diagnóstico publicado, sin modificar su rama ni sus archivos. La integración de este trabajo se limita a `2/`.
