# DATA-185 — Tatoeba CC0 conectado al entrenamiento neuronal DATA-30

Fecha: 10 de diciembre de 2026  
Ámbito: carpeta `2/`  
Estado: código y comando incorporados; ejecución con un snapshot nuevo pendiente en un runner con red.

## Problema corregido

El entrenador autoregresivo ya aceptaba variables para recibir un preparado Tatoeba, pero la validación estaba fijada al snapshot del 8 de diciembre (86.954 filas y un SHA-256 concreto). Esto impedía usar una importación posterior, aunque el registro de fuentes autoriza un export CC0 nuevo. Además, el importador guarda por defecto dentro del repositorio, mientras que el contrato de almacenamiento del entrenador neuronal exige que los textos fuente privados y los checkpoints estén fuera del repositorio.

## Solución

Se añadieron tres piezas en `2/`:

- `scripts/tatoeba-neural-training-receipt.mjs`: valida la procedencia del export oficial, fecha mínima, licencia exclusivamente CC0, tamaño, SHA-256, conteos y privacidad. Vuelve a validar cada fila JSONL, el ID, el URL, el idioma base y el hash del texto. No acepta tags regionales inferidos.
- `scripts/train-authorized-external-neural.mjs`: orquesta la descarga oficial, el preparado privado y el entrenamiento neuronal existente. Crea staging y directorio de modelos fuera del repositorio con permisos privados. El staging que contiene el export y los textos se elimina al terminar; los artefactos neuronales quedan en el directorio privado configurado.
- `tests/tatoeba-neural-training-receipt.test.mjs`: cubre snapshots nuevos, procedencia falsa, licencia incorrecta, texto alterado, tags regionales inferidos, duplicados y ausencia de argumentos de API key.

También se actualizó `train-neural-character-language-model.mjs` para utilizar esa validación común y aceptar snapshots nuevos desde la fecha autorizada, sin fijar el número de frases ni el hash de un único export histórico. El número y hash efectivos quedan registrados en cada informe de entrenamiento.

## Ejecución sin claves API

Preparar dependencias y los contratos de Área 3:

```bash
npm install --prefix 2 --no-audit --no-fund
npm install --prefix 3 --no-audit --no-fund
npm run build --prefix 3
```

Ejecutar entrenamiento con el snapshot descargado en la fecha elegida (la etiqueta debe ser una fecha ISO desde `2026-12-08`):

```bash
npm --prefix 2 run train:neural:tatoeba-cc0 -- --dataset-version 2026-12-10
```

Para un runner compartido, se pueden especificar directorios privados explícitos:

```bash
npm --prefix 2 run train:neural:tatoeba-cc0 -- \
  --dataset-version 2026-12-10 \
  --staging-root /tmp/data30-tatoeba-staging \
  --artifact-dir /tmp/data30-neural-artifacts
```

El comando descarga solamente `sentences_CC0.csv` del host oficial `downloads.tatoeba.org`, con licencia CC0. Utiliza `--skip-profile` para no entrenar dos veces el perfil n-grama auxiliar; a continuación entrena el modelo autoregresivo de referencia, el BPE-MLP y el Transformer pequeño usando el muestreo equilibrado existente. No necesita MDC_API_KEY, token de Hugging Face ni secreto adicional.

Se puede añadir `--external-package /ruta/absoluta/paquete.jsonl` para un paquete narrativo adicional previamente revisado mediante el contrato de derechos existente. No es necesario para el flujo Tatoeba.

## Comprobaciones del flujo

El ejecutor falla si no puede demostrar:

- recibo nuevo, oficial y CC0, con tamaño y SHA-256;
- conciliación entre recibo y JSONL preparado;
- todos los hashes de texto, IDs y URLs válidos;
- privacidad y separación de corpus original/external;
- presencia de muestras Tatoeba en BPE-MLP y Transformer;
- evaluación de los 30 idiomas y 97 variantes del corpus original;
- ausencia de promoción automática a producción o de afirmaciones de gold humano.

## Interpretación que debe conservarse

La última importación registrada en el repositorio (8 de diciembre) aceptó 86.954 frases de 20 idiomas base; solo cinco alcanzaban el umbral del perfil n-grama provisional. Esto no equivale a 30/30 idiomas entrenados ni a 97/97 variantes. Tatoeba no declara tags regionales exactos y, por tanto, sus frases se asignan únicamente al idioma base explicitado por su código de origen.

Los ejemplos Tatoeba son auxiliares, train-only, CC0 y no cuentan como escritos originales propios. La evaluación 30/97 continúa separada por idioma y variante sobre las particiones del corpus de proyecto. La exactitud top-1 del perfil de idioma o la pérdida/perplejidad del modelo de lenguaje no demuestran comprensión narrativa.

## Resultado de esta intervención

- Corrige el pin rígido del recibo Tatoeba de 2026-12-08.
- Implementa una ruta explícita para adquirir y entrenar con datos CC0 nuevos.
- Requiere cero claves API.
- Mantiene export, JSONL y checkpoints fuera del repositorio.
- No declara una mejora del modelo hasta ejecutar el flujo completo y comparar métricas con el baseline.
- No modifica corpus originales, inventario DATA-30, carpeta 1 ni carpeta 3.


## DATA-185 follow-up — corrección de fixture y regresión

La primera ejecución integral en CI encontró un fallo en el caso negativo de duplicados: el fixture proporcionaba dos filas de un idioma pero reutilizaba un recibo de dos idiomas. El validador rechazó correctamente el recibo antes de alcanzar la aserción de duplicado. Se corrigió el fixture para conciliar dos documentos CC0 del mismo idioma (languages: { en: 2 }, languageCount: 1, acceptedDocuments: 2) y mantener la prueba centrada en el duplicado de documentId.

La corrección cambia solo la prueba de carpeta 2; el validador estricto no se debilitó. Commit de la corrección: 44212440d0ef55b5a236880f6c66e1de7aab2760. La aprobación queda supeditada a la siguiente ejecución de CI.
