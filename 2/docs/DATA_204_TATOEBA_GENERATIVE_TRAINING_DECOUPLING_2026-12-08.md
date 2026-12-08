# DATA-204 — desacoplar entrenamiento generativo CC0 de la admisión Wikisource

**Fecha:** 2026-12-08  
**Estado:** workflow modificado para ejecutar también en pull request; validación CI pendiente.

## Problema detectado

El workflow `.github/workflows/comprension30-external-narrative-training.yml` descargaba y preparaba el snapshot oficial Tatoeba CC0 (86.954 frases, 20 idiomas), pero condicionaba el entrenamiento del modelo autoregresivo de caracteres y su evaluación al éxito del paquete narrativo Wikisource. La adquisición Tatoeba y la admisión Wikisource son tareas independientes: un bloqueo en la revisión por obra de Wikisource dejaba sin entrenar el modelo generativo pese a tener Tatoeba CC0 preparado.

## Corrección implementada

- El workflow se activa también en pull requests hacia `main`, sin requerir secretos.
- El paso de entrenamiento autoregresivo ahora depende del recibo Tatoeba exitoso, no de la admisión Wikisource.
- El paquete Wikisource es opcional para el modelo generativo: si supera derechos y preparación, se agrega como texto de entrenamiento; si no, el modelo se entrena con DATA-77 + Tatoeba CC0.
- La integración RNN de ocho tareas sigue condicionada a un paquete Wikisource admitido, porque Tatoeba son frases sin etiquetas narrativas revisadas; no se inventan etiquetas semánticas para esos ejemplos.
- La validación mantiene fijos el hash SHA-256 del snapshot Tatoeba, versión 2026-12-08, licencia CC0-1.0, 86.954 filas, 20 idiomas y holdout DATA-77 de 30 idiomas/97 tags.
- El informe y el modelo se publican como artefactos agregados/derivados; el texto bruto y los checkpoints privados se eliminan al finalizar.

## Por qué importa

Este cambio elimina una dependencia accidental y permite usar el corpus externo autorizado que ya tiene recibo verificable. Tatoeba refuerza el modelado autoregresivo de caracteres en 20 idiomas; no demuestra cobertura regional ni comprensión narrativa, y no se cuenta como DATA-30 original.

## Diagnóstico de la última corrida DATA-77

La corrida `COMPRENSIÓN-30 neural multitask training — DATA-77 baseline` del 2026-12-08 (workflow #48081943410) terminó correctamente y publicó el artefacto `comprension30-data77-neural-training-report` (#16176942999). Entrenó ocho cabezas RNN con 3.656 ejemplos de entrenamiento, 1.496 de calibración y 10.368 de evaluación, todos derivados de 1.940 escritos propios con etiquetas léxicas débiles; `externalExamples=0`, `goldEvaluation=false` y `productionEligible=false`.

La evaluación débil mostró fuerte desbalance y rendimiento insuficiente en varias tareas: diálogo accuracy 13,3% / macro-F1 0,120; memoria accuracy 95,1% pero macro-F1 0,488 y balanced accuracy 0,500; coherencia accuracy 89,1% pero macro-F1 0,471 y balanced accuracy 0,500. Por tanto, la exactitud global no se usa como señal de comprensión. Este cambio no afirma haber corregido esas métricas; separa el entrenamiento generativo CC0 para ampliar datos reales y mantener la evaluación honesta.

## Siguiente trabajo paralelo

1. Ejecutar y revisar el nuevo workflow para confirmar el entrenamiento con Tatoeba CC0 y su evaluación held-out.
2. Mejorar la supervisión débil de diálogo, memoria y coherencia, con pruebas por idioma y por clase antes de cambiar reglas.
3. Adquirir locales Common Voice v27 exactos dentro del límite del importador, mediante el workflow privado con secreto MDC, sin exponerlo en PR.
4. Ampliar material narrativo PD/CC0 para idiomas de baja cobertura; solo el texto con derechos revisados puede entrar en las cabezas narrativas.
