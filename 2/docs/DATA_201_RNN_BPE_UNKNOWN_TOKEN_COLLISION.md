# DATA-201 — corrección de colisión del token reservado BPE/RNN

**Área:** 2 — DATA-30 / entrenamiento neuronal  
**Rama:** `fix/area2-common-voice-transient-retries-20261208`  
**Estado:** corrección comprometida; CI debe repetirse.

## Fallo reproducido

El tokenizer BPE ya incluye `<unk>` en `tokenizer.vocabulary`. El entrenador RNN anteponía `<bos>`, `<eos>`, `<unk>` y copiaba luego el vocabulario BPE completo, duplicando `<unk>`. El validador RNN rechaza tokens duplicados, por lo que la prueba de entrenamiento integrado fallaba.

## Corrección

El vocabulario RNN ahora conserva el prefijo reservado exacto y filtra la instancia `<unk>` del vocabulario BPE antes de concatenar. Los tokens BPE ordinarios conservan su orden. Se añadió una aserción de que `<unk>` aparece exactamente una vez.

También se corrigió la prueba de conflicto de locales Common Voice: el fixture de dataset duplicado ahora contiene una URL que corresponde a su ID distinto, de modo que la prueba alcanza la rama de conflicto de duplicados y no falla antes por metadata internamente incoherente.

## Validación

En el CI del commit anterior, Área 2 tenía dos fallos reproducibles: esta colisión de `<unk>` y el fixture de URL/ID del test de cobertura. Los 1.347 tests restantes de Área 2 pasaban. Las pruebas de Área 1 tenían otros tres fallos relacionados con perfiles privados de preentrenamiento (esperado 9 y obtenido 0, además de fallback regional ausente); son ajenos a estos cambios de Área 2 y no se modificó Área 1.

Repetir CI sobre el nuevo commit. No declarar el RNN entrenado con corpus real: la prueba usa fixtures sintéticos y valida solamente el camino técnico del entrenador.
