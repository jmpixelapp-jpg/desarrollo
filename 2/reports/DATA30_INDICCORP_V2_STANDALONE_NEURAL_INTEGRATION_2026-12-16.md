# DATA-30 — incorporación de IndicCorpV2 al motor neuronal independiente

**Fecha:** 16 de diciembre de 2026  
**Ámbito:** exclusivamente `2/`; motor neuronal propio DATA-30.  
**Estado:** implementación y pruebas de admisión añadidas; CI de integración completada con éxito en el commit `4950b83e84b698dba51620cfe7dd3ec1b7f2e7f5` (run `49794866095`, conclusión `success`). No se afirma todavía una descarga completa ni una mejora de métricas.

## Cambio funcional

`scripts/train-data30-neural-motor.mjs` acepta ahora un lote externo opcional y train-only. La primera fuente habilitada es IndicCorpV2 5K, preparada por el importador ya existente `prepare-indiccorp-v2-training-corpus.mjs`.

Para activarla en una ejecución real, sin claves ni secretos:

```bash
DATA30_INCLUDE_INDICCORP_V2=true npm --prefix 2 run train:data30-neural-motor
```

En PowerShell:

```powershell
$env:DATA30_INCLUDE_INDICCORP_V2 = "true"
npm --prefix 2 run train:data30-neural-motor
```

El valor predeterminado es `false`; los entrenamientos ordinarios y las pruebas de baseline siguen siendo reproducibles sin acceso de red. Cualquier valor distinto de `true` o `false` se rechaza.

## Puerta de admisión en el motor

Antes de tokenizar, DATA-30 vuelve a comprobar:

- ID y release fijados del dataset IndicCorpV2 5K.
- Licencia CC0 1.0 exacta.
- Commit, ruta, Git blob SHA-1, SHA-256 del archivo y URL HTTPS fijados por idioma.
- SHA-256 del texto normalizado, ID de documento/registro, número de línea y ausencia de duplicados.
- Solo idiomas base bengalí, hindi, tamil y urdu; no se infieren variantes regionales.
- Partición obligatoria `train`; cualquier registro externo con split validation/test es rechazado.

La preparación original del corpus ya verifica los bytes descargados contra el manifiesto inmutable y aplica filtros de longitud, escritura, duplicados y datos de contacto. La nueva puerta vuelve a verificar la procedencia en el límite del entrenador para evitar confiar únicamente en el archivo preparado.

## Consumo por el optimizador

Los registros admitidos se añaden únicamente a la lista de entrenamiento, antes de entrenar el tokenizador BPE. No se añaden a validation ni test. Se activa balanceo por familias de fuente para MLP y Transformer, intercalando `project-original` y `licensed-external` por idioma base; los límites de muestras por idioma continúan aplicándose.

El recibo ahora distingue:
- corpus original propiedad del proyecto;
- fuentes externas realmente admitidas;
- documentos externos por idioma;
- release y licencia;
- hashes SHA-1/SHA-256, tamaños y rutas de los archivos fuente realmente representados;
- política train-only y ausencia de uso en evaluación;
- estado de balanceo por familias.

La cobertura 30/97 publicada sigue describiendo las particiones propias originales. Los cuatro idiomas externos solo aportan datos en sus etiquetas base y no se presentan como cobertura de variantes regionales.

## Evaluación independiente

La huella SHA-256 del test se calcula sobre los documentos propios retenidos. El lote externo no modifica esa huella ni participa en validación o test. Esto permite comparar baseline propio y candidato con datos externos sobre exactamente los mismos documentos retenidos.

El estado del modelo cambia a `experimental-trained-owned-original-corpus-plus-approved-external-train-only` cuando la ejecución realmente admite datos externos. El baseline sin fuente externa conserva su etiqueta anterior. El informe aclara que el motor sigue siendo independiente de COMPRENSIÓN-30 y no activa ningún puente hacia Área 3.

## Pruebas añadidas

- Fixture de 128 documentos bengalíes construido mediante el preparador IndicCorpV2 y validado por la puerta del motor.
- Rechazo de splits distintos de train.
- Rechazo de texto alterado con hash obsoleto.
- Rechazo de licencias distintas de CC0.
- Prueba de integración que exige que IndicCorpV2 aporte muestras efectivas tanto al optimizador MLP como al Transformer.
- La prueba compara la huella held-out del candidato con la del baseline y comprueba que siguen presentes los 30 idiomas y 97 tags de evaluación.
- Verificación del recibo de archivos fuente, mostrando únicamente los manifiestos correspondientes a idiomas efectivamente admitidos.

El fixture es sintético y solo prueba el contrato: **no cuenta como adquisición pública ni como entrenamiento con IndicCorpV2 real**.

## Correcciones de compatibilidad del Transformer

La CI detectó dos problemas durante la instrumentación del clipping global. Primero, los arrays de telemetría se habían inicializado en el constructor MLP en lugar del constructor Transformer; se corrigió el lugar de inicialización. Segundo, el recibo del entrenador comparaba el umbral persistido con una opción opcional sin aplicar el valor predeterminado 1.0; ahora compara contra el valor efectivo.

Los checkpoints anteriores a la telemetría no contienen mediciones históricas. Al reanudarlos, las épocas antiguas se representan explícitamente con `null` en las series de telemetría, sin inventar datos; las épocas nuevas registran mediciones reales. El recibo cuenta esas épocas históricas sin telemetría.

## Límites que permanecen

- IndicCorpV2 cubre bengalí, hindi, tamil y urdu, únicamente en tags base.
- No se altera el inventario de escritos originales DATA-30.
- No se reactivó el adaptador Wikisource → COMPRENSIÓN-30, que permanece deshabilitado por política.
- No se declaran resultados de aprendizaje hasta ejecutar el comando con descarga real, obtener recibos de consumo del optimizador y comparar bits/byte y métricas por idioma/variante.
- Los pesos y checkpoints continúan fuera del repositorio, en el directorio privado configurado por el entrenador.

## Commits

- `b82daefa6368ab9ee0c56bb5a9e733f87e7196ce` — puerta de admisión IndicCorpV2 y conexión train-only.
- `1022f2d9a77ece1208011835e31c632ac64df644` — pruebas de procedencia, licencia, hash y split.
- `9c0b592a021fe1b8fbc76d630663ab87a591ef4a` — recibo CLI con fuentes externas.
- `cd8d9aea639b1e5e14bacdba15c890761c203b37` — manifiesto de entrenamiento externo y política de balanceo.
- `5cbb6f6089c47ce6c09707ee6eaa7264bc472c06` — estado del modelo distingue ejecución con/sin fuente externa.
- `20a2456b0c39fe94630b93fa55711598d2682e44` — integración de prueba: ambas arquitecturas deben consumir muestras externas.
- `75fcc0f84770849f8603263d7fdd787940c1071d` — corrección de inicialización y reanudación de telemetría de clipping del Transformer.
- `7866a984ced9bdf82ab9dff29455aff21261ab3f` — compatibilidad de checkpoints previos a telemetría.
- `8b39eeabececcdac83ef870725d02fa05c0df8b7` — recibo permite señalar épocas antiguas sin telemetría.
- `b8eaf94ebf79201896ecfb8c284052569eb2672b` — corrección del umbral efectivo por defecto del clipping.
- `4950b83e84b698dba51620cfe7dd3ec1b7f2e7f5` — precisión del alcance standalone DATA-30 / no puente Área 3.

## CI

El workflow anterior detectó el error del umbral efectivo del clipping en el entrenador principal. La corrección está en `b8eaf94`; el workflow `Area 2-3 narrative integration` del commit `4950b83` terminó con éxito. Se completaron build independiente de `2/`, auditoría de unión externa, build de `3/`, auditoría de intake y calidad del corpus original, suite unitaria de `2/`, auditoría QA, suite unitaria de `3/` y pruebas reales de integración `2/`→`3/`. Los pasos de adquisición DATA-101/DATA-110 y la exportación DATA-149 se omitieron por sus condiciones de ejecución; no se contabilizan como adquisición.
