# DATA-30 — auditoría operativa multifuente y plan de desbloqueo

Fecha: 2026-12-15  
Rama base: `main` en `40f1e62814a67f4b482b6c65d805b4277d523ac4`  
Alcance de cambios de este informe: documentación bajo `2/` exclusivamente.

## Hechos verificados

- La ejecución [49487221399](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49487221399) del workflow `.github/workflows/area2-external-corpus-intake.yml` permanece en estado `in_progress`.
- Los pasos de instalación, política de fuentes, descarga CC0 de Tatoeba, adquisición de páginas públicas de Wikisource y conversión al contrato de entrenamiento terminaron correctamente.
- El paso de entrenamiento con Tatoeba, Wikisource e IndicCorpV2 permanece `in_progress`; los pasos de verificación de consumo, publicación de checkpoints y limpieza siguen pendientes.
- La ejecución no publicó artefactos. Por tanto, no existe todavía evidencia aceptable en esta ejecución de muestras de cada fuente consumidas por el optimizador, métricas retenidas ni checkpoints.
- El workflow está configurado con límite total de 60 minutos. No se debe interpretar el estado `in_progress` como prueba de entrenamiento útil.
- La ejecución #49487221399 usa el commit anterior `872cdfe005a207aab53afd02aa113ac70fbfefc1`; no incluye los informes fusionados después en main.
- La adquisición MASSIVE 1.1 y su informe están disponibles desde la ejecución #49487221431. Su cobertura publicada fue 28 idiomas base y 29 locales, no 30 idiomas ni 97 variantes.
- La auditoría DATA-77 publicada en `2/reports/2026-12-15-data77-narrative-baseline-audit.md` muestra etiquetas débiles y F1 positivo bajo en varias tareas. La exactitud global no basta para demostrar comprensión.

## Riesgos técnicos que no deben ocultarse

1. **Adquisición no equivale a entrenamiento:** solo cuentan como entrenamiento externo los registros contabilizados en `trainingSamplesBySource`/recibos equivalentes del optimizador, no archivos preparados.
2. **Cobertura parcial:** MASSIVE no completa por sí solo los 30 idiomas/97 variantes. Los huecos cs/uk y las variantes regionales requieren fuentes y evidencias propias.
3. **Métricas narrativas débiles:** no aumentar épocas sin corregir soporte positivo, desequilibrio, calidad de etiquetas y separación por obra/fuente.
4. **Rendimiento/observabilidad:** el paso combinado de entrenamiento no publica progreso granular. Si consume casi todo el límite de 60 minutos, no permite distinguir adquisición lenta, codificación, optimización o evaluación.
5. **Integración pendiente:** no incorporar cambios que desactiven la ingestión autorizada de corpus externos ni cambios fuera de `2/`.

## Trabajo paralelo priorizado

### A. Adquisición y procedencia
- Mantener Tatoeba CC0, Wikisource con derechos/licencia verificados por obra y variantes, IndicCorpV2 con sus condiciones y fuentes adicionales independientes.
- Separar staging privado, recibos agregados y artefactos; borrar textos fuente privados al terminar.
- Publicar conteos por fuente, idioma y variante, hashes, licencia y deduplicación sin publicar texto fuente.

### B. Entrenamiento del motor
- Registrar por fase el número de documentos y muestras realmente consumidos por el optimizador.
- Emitir checkpoints recuperables y métricas intermedias; conservar reanudación segura.
- Medir modelos de caracteres/subpalabras y Transformer por separado; no declarar mejora si el holdout no mejora frente a la línea base.

### C. Calidad y evaluación
- Informar pérdida, bits por byte/perplejidad, exactitud del siguiente carácter y cobertura de vocabulario por idioma/variante.
- Para tareas narrativas, publicar soporte positivo, precisión, recall, F1 positivo y balanced accuracy por tarea e idioma.
- Mantener particiones independientes por obra/fuente para reducir fuga entre entrenamiento y evaluación.

### D. Trazabilidad y validación
- Verificar reconciliación entre filas adquiridas, aceptadas, rechazadas, deduplicadas y muestras optimizadas.
- Añadir pruebas automatizadas para locales exactos, Unicode/NFC, procedencia, licencias, límites de staging privado y checkpoints.
- Mantener workflows sin secretos obligatorios para las fuentes públicas que no los requieren.

## Siguiente cambio técnico recomendado

Instrumentar el entrenamiento de `area2-external-corpus-intake.yml` con fases observables y un informe de progreso agregado: adquisición/validación, tokenización, entrenamiento por modelo, evaluación y publicación. El informe final debe fallar si una fuente declarada no aporta muestras al optimizador, si falta alguna de las 30 lenguas/97 variantes exigidas para la evaluación, o si faltan métricas finitas por locale. Mantener los cambios de producto dentro de `2/`; los workflows compartidos solo deben tocarse en un cambio separado y coordinado, nunca desde una rama que pretenda ser exclusiva de `2/`.

## Estado honesto

DATA-30 sigue en desarrollo. Hay adquisiciones reales y entrenamientos experimentales previos, pero no hay evidencia suficiente para afirmar cobertura externa completa 30/30 + 97/97 ni comprensión narrativa general demostrada. La ejecución multifuente #49487221399 todavía no acredita el consumo real ni sus resultados.
