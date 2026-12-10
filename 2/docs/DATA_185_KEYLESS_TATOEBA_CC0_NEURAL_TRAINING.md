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


## DATA-186 — incorporar obras largas Wikisource con revisión por obra

La misma ejecución externa también adquiere el manifiesto aprobado de Wikisource desde `2/data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`. La adquisición se ejecuta mediante `prepareWikisourceTrainingCorpus` en el mismo staging privado y no requiere claves API. El manifiesto declara 35 páginas para los 30 idiomas base y contiene pins de página/revisión y revisión de derechos por obra. La preparación vuelve a comprobar los metadatos MediaWiki, la edición, el ID de página, el ID de revisión y la licencia de transcripción antes de guardar el texto.

El entrenador vuelve a validar cada fila y cada hash antes de incorporarla. Distingue la licencia de la obra (dominio público o CC0) de la licencia de transcripción; conserva atribución para las licencias CC-BY/CC-BY-SA autorizadas. Requiere revisión por obra con evidencia y marca los registros con revisión asistida por IA como `assistant-ai-reviewed-not-human-or-legal-certification`; nunca los presenta como certificación humana o legal. Las variantes regionales siguen exigiendo revisión y evidencia para el tag exacto; no se derivan del idioma base.

Para mantener acotado el entrenamiento pequeño, cada obra larga se segmenta en ventanas distribuidas por el texto de hasta 2.048 puntos de código Unicode, con un máximo de cuatro segmentos por obra. Cada segmento conserva la procedencia de la obra, el idioma/tag exacto y `sourceId=wikimedia-wikisource`. El pipeline comprueba que el modelo de caracteres, BPE-MLP y Transformer registren muestras reales de Wikisource. La selección por idioma/variante y fuente del tokenizador sigue limitada a 160 documentos por idioma y el muestreo autoregresivo mantiene sus cuotas por locale y fuente.

Comando recomendado:

```bash
npm --prefix 2 run train:neural:authorized-external -- --dataset-version 2026-12-10
```

El alias anterior `train:neural:tatoeba-cc0` se conserva. Ambos comandos descargan el Tatoeba CC0 reciente y preparan Wikisource desde el manifiesto fijado, entrenan los candidatos existentes y eliminan el staging que contiene el texto fuente al terminar. Los checkpoints y el informe agregado permanecen en el directorio privado de artefactos. Ningún texto se incorpora al corpus original ni a los artefactos públicos.

La evidencia de este pipeline debe mostrar por separado: documentos CC0 Tatoeba, obras y segmentos Wikisource, páginas/idiomas representados, licencias y atribuciones, muestras de entrenamiento por fuente para BPE-MLP/Transformer, y métricas held-out del corpus original por 30 idiomas y 97 tags. La adquisición de 35 páginas no equivale a cobertura de 97 variantes ni a comprensión literaria; la revisión asistida por IA no es revisión nativa humana.

## Resultado de validación de código

CI completó correctamente el smoke training del modelo autoregresivo DATA-77 y su verificación de 30 idiomas/97 tags. La suite de carpeta 2 identificó y permitió corregir un recibo de fixture desbalanceado en una prueba negativa de Tatoeba; el validador se mantuvo estricto. Las pruebas añadidas para la validación de obras Wikisource están pendientes de la siguiente ejecución integral. El entrenamiento externo con una descarga nueva Tatoeba+Wikisource todavía debe ejecutarse en un runner con acceso a Internet; esta sesión no declara que los textos nuevos ya hayan sido descargados ni entrenados.


### Corrección de regresión Wikisource en fixture

La suite de Área 2 detectó que la prueba positiva asignaba el mismo texto a dos páginas del mismo idioma base (una etiquetada `en` y otra `en-US`). El validador bloqueó correctamente ese duplicado intralingüístico antes de validar la variante. Se corrigió el fixture usando texto distinto para la edición regional; no se modificó la regla anti-duplicados ni se rebajó la revisión regional exacta. Commit: `5e60d2f7204b7ffbe4c0ebc6c9a65037e6eb22d1`. Resultado pendiente de la siguiente CI.


### Precisión de garantías de revisión Wikisource

Se corrigió la serialización de la atestación regional para conservar el assurance devuelto por el validador de revisión (separando revisión asistida por IA de atestación humana). El validador previo al entrenamiento ahora compara la garantía almacenada con la garantía recalculada para derechos y, cuando corresponda, para el tag regional exacto. Esto evita presentar una revisión asistida por IA como revisión humana. Cambios en carpeta 2; commit de tests/validación: `a71686ef3a9f93a13d2dbb3f99b881b9cad7095e`.


### DATA-185 verification tightening — cuatro candidatos y conectividad

El ejecutor ahora verifica recibos de muestras de ambas fuentes en los cuatro candidatos: BPE-MLP/contexto 4, Transformer/contexto 4, BPE-MLP/contexto 8 y Transformer/contexto 8. Además exige que la selección confirme un presupuesto de muestras idéntico y cobertura de entrenamiento 30/97 en todos ellos. La ejecución se detiene si una fuente desaparece del muestreo de cualquier candidato.

El 10-12-2026 se intentó recuperar el export oficial CC0 directamente desde este entorno y la descarga falló por conectividad. En consecuencia, no hay un snapshot Tatoeba nuevo descargado ni un entrenamiento externo nuevo que pueda contabilizarse como realizado. El smoke de GitHub Actions descrito en DATA-187 entrenó con 457 documentos originales DATA-77 y registró cero documentos Tatoeba y cero obras Wikisource. El comando keyless queda preparado para ejecutarse desde un runner con salida HTTPS, pero hasta que se ejecute y publique su recibo agregado no se declarará la ingesta externa completada.
