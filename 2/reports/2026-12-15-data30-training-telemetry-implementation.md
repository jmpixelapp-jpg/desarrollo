# DATA-30 — implementación de telemetría de entrenamiento y estado multifuente

Fecha: 2026-12-15

## Cambio de código

Se añadió `scripts/data30-training-progress.mjs` para producir eventos JSON de progreso sin incluir texto fuente, prompts ni identificadores privados. Los eventos cubren:

- Época completada, fase y confirmación de checkpoint guardado.
- Cierre de fase con documentos, muestras y épocas completadas.
- Recuperación del total de épocas desde `lossByEpoch` cuando el modelo no expone un contador separado.

El entrenador `scripts/train-neural-character-language-model.mjs` emite eventos al guardar checkpoints y al completar las fases BPE-MLP, BPE-Transformer, candidatos y control de ablación.

Se añadieron pruebas para la primera época, checkpoints inválidos, contadores ausentes/negativos, historial de pérdidas y salida JSON sin contenido privado.

## Verificación automatizada observada

En la ejecución de integración de esta rama `49491845680`:

- Type-check y build independientes de carpeta 2: completados correctamente.
- Auditoría de unión de corpus externos para 30 idiomas base: completada correctamente.
- Build de carpeta 3: en ejecución en el momento de esta captura.
- Suite de pruebas de carpeta 2 e integración cruzada: todavía pendientes en el momento de esta captura.

La ejecución de entrenamiento smoke para esta revisión estaba en cola; no se afirma que las pruebas nuevas hayan terminado ni que el entrenamiento haya producido mejoras.

## Estado de adquisición Wikisource

El manifiesto revisado contiene 47 páginas fijadas, 30 idiomas base y 36 obras. La distribución incluye 11 páginas bengalíes; la mayoría de los demás idiomas tienen una o dos páginas. Esto amplía adquisición multilingüe, pero no representa cobertura suficiente ni equilibrada para entrenamiento general.

La ejecución multifuente `49490945931` permanecía en el paso de adquisición Wikisource, sin artefactos publicados. Por tanto, no se afirma consumo por el optimizador de esas 47 páginas.

## Límites y siguientes pasos

1. Completar la suite de pruebas de carpeta 2 y el smoke training de la nueva telemetría.
2. Confirmar eventos de época y fases en logs reales y comprobar la persistencia de checkpoints.
3. Desbloquear/terminar la adquisición Wikisource y verificar `trainingSamplesBySource` en el informe posterior.
4. Aumentar la profundidad y diversidad de las fuentes para idiomas de baja cobertura.
5. Medir cobertura exacta de 97 variantes; la auditoría de 30 idiomas base no equivale a cobertura de 97 variantes.
6. Comparar bits-per-byte/perplexity y métricas por idioma/variante en conjuntos held-out, sin presentar pruebas sintéticas o etiquetas débiles como comprensión general.

## Alcance

Todos los archivos de esta contribución están bajo `2/`. No se modifican carpetas 1 o 3 ni workflows compartidos.

## Verificación posterior

La ejecución de integración `49491845680` terminó correctamente. Sus pasos confirmaron:
- build independiente de carpeta 2;
- auditoría de unión externa para 30 idiomas base;
- build independiente de carpeta 3;
- suite unitaria completa de carpeta 2;
- suite unitaria de carpeta 3;
- integración real carpeta 2 → carpeta 3.

Esto valida esa revisión del código y el contrato compartido, pero no equivale a validar entrenamiento de modelo ni mejora lingüística.

La ruta antigua de 35 páginas que conserva el workflow ya cuenta en `build-wikisource-neural-training-package.mjs` con una resolución de compatibilidad estricta: solo se permite si existe exactamente una adquisición privada preparada. Las pruebas cubren el caso único y rechazan releases ambiguos. Por tanto, no se añadió un alias inseguro ni se cambió el workflow compartido.

La ejecución multifuente `49490945931` seguía en el paso de adquisición cuando se actualizó esta nota; su última marca de actualización no avanzaba y no había artefactos. El smoke training de la revisión más reciente seguía en cola. No se atribuye éxito de adquisición o entrenamiento a esas ejecuciones.


## Endurecimiento posterior al primer fallo de entrenamiento

La ejecución multifuente `49490945931` descargó y preparó Tatoeba CC0 y Wikisource, pero falló al reportar el primer checkpoint porque la versión de telemetría de ese commit rechazó metadatos válidos. No llegó a la verificación de consumo ni publicó artefactos.

La versión actual añade `reportTrainingEpochSafely`: guarda primero el checkpoint mediante el almacén existente y aísla cualquier error del reporte. Si los metadatos no cumplen el contrato, emite únicamente un aviso JSON con fase y código de causa, sin texto fuente ni mensaje de error, y permite continuar el entrenamiento. El constructor estricto `buildTrainingEpochProgress` sigue rechazando checkpoints inválidos en las pruebas. Se añadió además una prueba de integración que obtiene checkpoints reales de `trainNeuralSubwordLanguageModel` y valida que sus épocas 1 y 2 encajan con el contrato.

La modificación de `train-neural-character-language-model.mjs` está dentro de `2/` y vuelve a activar la ejecución de adquisición/entrenamiento definida por el workflow. La nueva ejecución debe confirmar consumo por fuente y evaluación independiente antes de declarar resultado.
