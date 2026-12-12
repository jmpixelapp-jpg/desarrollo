# DATA-186 — entrenamiento neuronal de extracción de entidades BIO con MASSIVE 1.1

**Fecha:** 12 de diciembre de 2026  
**Área:** DATA-30 / entrenamiento neuronal auxiliar  
**Estado del cambio:** entrenador, muestreo equilibrado, orquestador de adquisición-entrenamiento y pruebas incorporados en la rama de trabajo; la ejecución real sobre MASSIVE queda pendiente de ejecutar el comando de extremo a extremo.

## Mejora funcional

El modelo neuronal auxiliar existente de MASSIVE aprendía clasificación de intención, pero el importador ya preservaba las anotaciones de entidades/slots del mismo corpus y no había una cabeza neuronal que las entrenara. Este incremento aprovecha esas etiquetas supervisadas para aprender extracción de entidades por token, en lugar de dejar sin uso esa parte del conjunto de datos.

Se añadió \`scripts/train-massive-slot-neural-head.mjs\`, un entrenador propio de dos etapas:

1. **Detector de entidad:** MLP que clasifica cada token como \`O\` o token perteneciente a una entidad.
2. **Clasificador BIO:** MLP que asigna \`B:slot\` / \`I:slot\` al token detectado, usando el tipo de slot de MASSIVE.

La representación combina n-gramas Unicode del token actual con contexto de los tokens anterior y siguiente, y conserva el locale exacto como parte de las features. La segmentación utiliza \`Intl.Segmenter\` por locale y offsets UTF-16 comprobables.

## Controles de datos y entrenamiento

Antes de entrenar, el programa:

- comprueba que el registro de fuentes mantiene la autorización, release 1.1, CC BY 4.0 y los 29 locales exactos de MASSIVE;
- valida el recibo privado de adquisición, el hash SHA-256 del archivo fuente, la atribución y la exclusión de identificadores de trabajadores/juicios;
- reconstruye cada \`annotatedUtterance\` y exige que coincida exactamente con \`utterance\`;
- comprueba idioma base, locale, tag explícito, slot_method y partición de cada registro;
- concilia documentos por partición y por locale con el recibo de adquisición antes de cargar los tokens; exige los 29 locales exactos en train, validation y test, y rechaza una evaluación final que no mida los 29 locales/28 idiomas base;
- exige que el JSONL preparado y los artefactos permanezcan dentro del staging privado;
- limita el presupuesto a 16.000 tokens por locale por defecto, conserva prioridad para entidades y estratifica las clases BIO positivas;
- informa los tokens disponibles y los realmente seleccionados por locale; validation y test se evalúan completos, sin submuestreo.

Se preservan las particiones originales MASSIVE: \`train\` para actualizar pesos; \`validation\` para seleccionar el checkpoint y calibrar el umbral de detección; \`test\` reservado para una sola evaluación final, sin optimización. Las obras, registros o líneas de texto no se publican ni se copian al repositorio.

## Evidencia que producirá una ejecución

El informe agregado privado incluye:

- documentos, tokens, tokens positivos y entidades disponibles de train/validation/test;
- tokens realmente seleccionados para el optimizador, positivos/O y distribución de muestreo por locale;
- épocas completadas, mejor época y selección del umbral solo con validation;
- exactitud por token, entropía cruzada y F1 exacto por span de entidad;
- F1 macro por tipo de slot;
- precisión/recall/F1 por locale exacto, idioma base y tipo de slot;
- baseline de extracción que predice \`O\` en todos los tokens;
- hashes SHA-256 del archivo fuente, del feed preparado y del modelo entrenado.

Los artefactos del modelo contienen pesos, etiquetas, locale tags, atribución y hashes; no contienen utterances, IDs de registros, worker IDs ni juicios. Se escriben con permisos privados y sin sobrescribir una ejecución anterior. En POSIX se comprueban los modos 0700/0600; en Windows se solicita el modo correspondiente y la privacidad efectiva depende de la ACL NTFS del directorio padre.

## Ejecución

Ejecutar la adquisición pública y el entrenamiento en una sola operación, sin API key ni secreto:

```bash
npm --prefix 2 run train:massive-slot-neural-head:from-source
```

El orquestador `scripts/run-massive-slot-neural-training.mjs` descarga y comprueba el release oficial 1.1, crea el staging privado, prepara el JSONL y su recibo, y pasa esos mismos bytes al entrenador. Si falla una comprobación de licencia, hash, partición, cobertura o privacidad, detiene el proceso. Cada ejecución usa un subdirectorio privado; los pesos, informes y textos de staging no se suben al repositorio.

Parámetros opcionales:

- `AREA2_MASSIVE_SLOT_EPOCHS`: 1–3; por defecto 2.
- `AREA2_MASSIVE_SLOT_TOKENS_PER_LOCALE`: 100–100000; por defecto 16000.
- `AREA2_MASSIVE_SLOT_LEARNING_RATE`: tasa positiva hasta 0,15; por defecto 0,035.
- `AREA2_MASSIVE_RUN_ID`: identificador privado de ejecución.
- `AREA2_MASSIVE_PRIVATE_ROOT`: ruta privada alternativa para staging y artefactos.

## Alcance y límites

MASSIVE 1.1 aporta **29 locales exactos y 28 idiomas base** en este importador. No aporta checo ni ucraniano y no se infieren variantes regionales ausentes. La mejora no aumenta el inventario de escritos originales DATA-30 ni cubre automáticamente los 97 tags.

Las etiquetas de MASSIVE proceden de tareas conversacionales de asistente de voz. El modelo resultante es una cabeza auxiliar de extracción de slots; no demuestra comprensión narrativa, memoria de personajes, causalidad, coherencia, traducción ni calidad literaria general. El test interno del mismo release es una evaluación reservada por partición, no una evaluación independiente externa ni gold humano.

## Pruebas

\`tests/massive-slot-neural-head.test.mjs\` cubre el parser de anotaciones, reconstrucción exacta, offsets Unicode, alineación BIO, contexto de tokens, decodificación BIO, F1 exacto por entidad, desglose por locale/tipo y ponderación de clases. El runner de Área 2 descubre automáticamente las pruebas \`.test.mjs\`.

**Estado de ejecución:** el código y las pruebas están en esta rama. No afirmar que la nueva cabeza fue entrenada ni que obtuvo una mejora de F1 hasta disponer del workflow/runner que ejecute ambos comandos sobre el staging privado y guardar el informe de entrenamiento resultante.
