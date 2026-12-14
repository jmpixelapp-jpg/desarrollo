# Auditoría del alcance del smoke de entrenamiento DATA-30 — 2026-12-13

## Resultado

La inspección del workflow `.github/workflows/area2-autoregressive-neural-lm-smoke.yml` y de `2/scripts/train-neural-character-language-model.mjs` confirma que el smoke asociado al head `493fb3f04dbc7db3ebf59529154bf33b1faf5ce0` **no evalúa el candidato externo v1.5**.

El workflow invoca el entrenador sin preparar ni suministrar Tatoeba, IndicCorpV2, MOT ni otro paquete externo. Su propio nombre de job y su validación describen el alcance como DATA-77-only. En ausencia de documentos externos admitidos, el bloque condicional que registra los candidatos `family-balanced-external-feed-external-ceiling-v1.4` y `v1.5` no se ejecuta.

## Qué sí valida

- Ejecución real del entrenador autoregresivo con el corpus original DATA-77.
- Calibración y evaluación held-out con 30 idiomas y 97 variantes.
- Generación de al menos un carácter por idioma.
- Salvaguardas para no atribuir datos externos, evaluación humana de referencia ni elegibilidad de producción.

## Qué no valida

- Descarga o ingestión de corpus externos.
- Consumo de muestras con licencia externa.
- El límite de 64 muestras externas por idioma de v1.5.
- Comparación calibrada y held-out de v1.5 contra la referencia robusta v0.7 usando la misma mezcla de datos.

Por tanto, un resultado satisfactorio del smoke actual **no debe presentarse como evaluación de v1.5 ni como prueba de mejora por datos externos**.

## Acción requerida para cerrar la evaluación

Ejecutar el mismo entrenador con paquetes externos ya admitidos por las políticas de Área 2, recibos y hashes verificados, partición train-only y limpieza de artefactos privados. El recibo debe demostrar consumo efectivo de fuentes externas y el techo de 64 por cada idioma base. Después se debe revisar la calibración completa 30/97, los retrocesos por variante y la evaluación held-out independiente. No se promueve ni fusiona v1.5 antes de esa evidencia.

## Estado de ejecución observado

El workflow de smoke `49092075117`, asociado al commit auditado, aparecía como `pending` y aún no devolvía jobs al consultar GitHub Actions. El workflow de integración `49092075090` sí terminó correctamente, incluida la suite de `2/`.

Este informe solo registra el alcance verificable del pipeline; no cuenta datos candidatos MOT ni Common Voice como corpus adquirido.
