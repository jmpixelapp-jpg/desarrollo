# DATA-195 — contrato de alimentación neuronal DATA-30 → COMPRENSIÓN-30

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Implementación:** `scripts/validate-neural-training-feed.mjs`  
**Pruebas:** `tests/validate-neural-training-feed.test.mjs`

## Objetivo

Convertir anotaciones narrativas trazables en paquetes de entrenamiento que el motor secuencial de COMPRENSIÓN-30 pueda consumir, sin editar los corpus fuente ni fabricar etiquetas. El exportador emite ejemplos con la forma `NarrativeNeuralExample` y un manifiesto agregado de auditoría.

## Envelope de entrada

Cada línea JSONL usa `data30-neural-feed-example/1.0.0` e incluye:

- `example`: `id/task/text/label/language/variant/provenance` y continuidad opcional.
- `evidence`: span UTF-16 `start/end/text`; el texto debe coincidir exactamente con `example.text.slice(start,end)`.
- `annotationProvenance`: estado `weak` o `source-annotation`, método, licencia, derechos, evidencia HTTPS, referencia del revisor y fecha.
- `rightsManifest`: obligatorio para `external-corpus`, con licencias separadas, permisos explícitos, privacidad, atribución y capas de derechos.

El catálogo se suministra como JSON `{ "languageVariants": { "en": ["en", "en-US"], ... } }`; debe declarar exactamente 30 idiomas base y 97 pares idioma-variante. El feed se rechaza si un par no está registrado.

## Controles

- Rechaza IDs duplicados, tareas desconocidas, procedencia incompleta, anotaciones sin evidencia y spans no literales.
- Impide que una misma `workId` aparezca en más de una partición.
- Exige `purpose` coherente: train/training, calibration/calibration, test/evaluation.
- Mantiene separados `project-original`, `external-corpus` y `synthetic-test`; los sintéticos no entran en calibración.
- Exige manifiesto de derechos por capa para corpus externos y no completa permisos desconocidos.
- Impide etiquetar como `source-annotation` una anotación cuyo revisor sea `assistant-ai`.
- El manifiesto agregado declara explícitamente que las etiquetas no son human gold y que el auditor no certifica legalidad, competencia lingüística ni comprensión.

## Ejecución

```bash
node scripts/validate-neural-training-feed.mjs --input <feed.jsonl> --catalog <catalog.json> --output .private-training-corpus/neural-feed
```

La salida debe permanecer en `.private-training-corpus/neural-feed/`, excluido de Git. Se generan `train.jsonl`, `calibration.jsonl`, `test.jsonl` y `manifest.json`; el último contiene conteos por tarea/idioma/variante/origen/partición y SHA-256, nunca texto ni IDs de ejemplos.

## Estado y límites

- Implementación y pruebas unitarias ejecutadas localmente: 7/7 PASS.
- No se ha conectado todavía un lote real anotado a este exportador ni se ha ejecutado un nuevo entrenamiento RNN con su salida.
- La validación es estructural y de integridad de evidencia. No autentica revisores, no convierte weak labels en gold y no sustituye la validación de derechos del consumidor neuronal.
- Próximo paso: conectar el catálogo 30/97 canónico y un lote de anotaciones verificables; ejecutar el paquete y comparar macro-F1/balanced accuracy por tarea, idioma y par exacto idioma-variante.
