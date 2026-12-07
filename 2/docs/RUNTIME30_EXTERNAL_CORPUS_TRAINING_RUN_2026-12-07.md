# RUNTIME-30 — ejecución real de adquisición y entrenamiento externo (2026-12-07)

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47808268438  
**Commit evaluado:** `3a36d9904ec97dc8a75d62820d0b24b7f8b76998`  
**Resultado CI:** éxito; adquisición, validación, entrenamiento estadístico, entrenamiento neuronal, entrenamiento especialista y limpieza temporal completados.

## Resultado medido

- Fuentes allowlisted procesadas: **141**.
- Fuentes adquiridas y validadas: **134**.
- Fuentes que fallaron: **7**, todas con `SOURCE_HTTP_504` de Project Gutenberg (ro, da, fr, es, pt, it, nl).
- Documentos de entrenamiento: **1.608**.
- Presupuesto neuronal usado: **1.158.866 code points**.
- Ejemplos de entrenamiento neuronal: **1.157.268**.
- Límite de vocabulario: 8.192; vocabulario efectivo: 6.120.
- Idiomas base entrenados: **30/30**.
- Tags de origen observados: 47, incluidos 18 tags regionales/variantes en el manifiesto.
- Capas del motor especialista entrenadas: morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, modismos y ambigüedad.
- Hash del checkpoint neuronal: `ae48e56879307eb45435fcbe46272f0bf6d39915e95e64c0d54db5787c90720c`.
- Hash del checkpoint especialista: `c1e02d5024b93072fe4948d1532b831884f7ee271fecd7e34b7b9963c70e8ba3`.
- Hash del bundle de checkpoints: `800b7a98c14c9060f7f064dd43add4ebc49f13d16303abf442c77379c3c12d6a`.

## Límites que no deben ocultarse

1. Los 18 tags regionales aparecen en las fuentes, pero el propio informe dice `not-trained-separately`: todo se asignó a los 30 perfiles base. No es entrenamiento independiente de las 97 variantes.
2. `independentGoldValidation=false`: la ejecución no constituye validación humana gold ni prueba de comprensión semántica.
3. Los 7 fallos HTTP 504 deben reintentarse de forma acotada con backoff, sin eliminar los registros de error.
4. Las variables `RUNTIME30_CHECKPOINT_STORE_URL`, `RUNTIME30_CHECKPOINT_STORE_TOKEN` y `RUNTIME30_CHECKPOINT_ENCRYPTION_KEY` estaban vacías. El run entrenó desde cero, no restauró ni guardó el bundle en almacenamiento persistente.
5. El workflow eliminó correctamente los textos fuente, OCR y perfiles temporales del runner. Los hashes y métricas agregadas no contienen el texto bruto.

## Próximas acciones

- Configurar el almacén privado cifrado de checkpoints mediante los tres secretos anteriores; verificar pull/push cifrado antes de afirmar aprendizaje incremental.
- Reintentar las siete fuentes 504 con límites y backoff.
- Construir entrenamiento separado por tag regional, no solo por idioma base, con evidencia suficiente para cada tag.
- Añadir evaluación independiente gold por idioma y por variante antes de declarar comprensión.
- Conservar separación entre fuentes Common Voice (texto auxiliar de superficie) y obras narrativas con revisión de derechos por obra.

## Interpretación

Esta ejecución sí demuestra adquisición externa y entrenamiento real de los motores RUNTIME-30 con datos autorizados de la allowlist. No demuestra persistencia de checkpoints, cobertura de entrenamiento independiente de 97 variantes ni comprensión gold. La ejecución pertenece a la revisión de RUNTIME-30 en PR #486 y se registra aquí como evidencia transversal; no se modifica la rama de ese trabajo.
