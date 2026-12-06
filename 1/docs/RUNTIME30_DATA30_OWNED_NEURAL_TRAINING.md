# Entrenamiento neuronal privado con corpus original DATA-30

**Fecha de autorización:** 2026-12-06  
**Área ejecutora:** RUNTIME-30 (carpeta 1)  
**Entrada:** corpus original propio DATA-30 (carpeta 2)  
**Estado:** pipeline implementado; ejecución completa de entrenamiento pendiente de CI/runner verificable.

## 1. Alcance autorizado

La orden maestra del propietario del 2026-12-06 establece que el motor neuronal propio debe aprender de los datos de DATA-30. Esta autorización permite entrenar privadamente con los escritos originales creados por el proyecto y registrados en el manifiesto DATA-30.

Esta vía es independiente del entrenamiento con obras externas autorizadas. No amplía ni sustituye la allowlist externa de RUNTIME-30 y no habilita contenido de terceros adicional.

## 2. Clasificación y límites

El registro AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS declara 1.940 documentos, 30 idiomas base y 97 tags exactos. Su procedencia declara:

- `assistant-generated-original-project-writing`;
- `origin=project-created`;
- `humanAuthored=false`;
- `thirdPartyContentUsed=false`;
- `goldStatus=not-gold`;
- `productIntakeEligible=false`.

Por tanto, esta vía es **entrenamiento con datos sintéticos originales del proyecto**, no entrenamiento con corpus humano auténtico. No se puede usar para afirmar validación nativa, gold, competencia regional ni calidad lingüística demostrada.

Los checkpoints y reportes de esta vía se identifican separadamente de los checkpoints derivados de las 30 obras externas autorizadas. No se mezclan los contadores de ambas procedencias.

## 3. Validación de entrada y partición

El script `scripts/train-data30-owned-neural-runtime30.mjs`:

1. Lee el registro DATA-30 y el registro canónico de objetivos 30/97.
2. Comprueba hashes de los 15 shards JSONL y calcula un hash de manifiesto de entrenamiento.
3. Verifica exactamente 1.940 documentos, 30 idiomas base, 97 tags y 20 documentos por tag.
4. Rechaza IDs/textos duplicados, tags no catalogados, discrepancias idioma/tag, Unicode UTF-16 malformado o metadatos de procedencia incompatibles.
5. Exige que cada registro sea original del proyecto, no humano, no tercero y no gold.
6. Reserva cuatro documentos por cada tag como holdout; los 16 restantes por tag forman entrenamiento. La partición se determina por SHA-256 del ID de documento y no por el orden de los shards.
7. Entrena el modelo propio usando el ID del corpus como origen de procedencia y el hash del manifiesto para fijar la entrada exacta.
8. Evalúa el checkpoint en los 388 documentos holdout y registra métricas agregadas y por tag, sin imprimir ni persistir textos fuente en el informe.

## 4. Privacidad

- Checkpoint y reporte se escriben fuera del repositorio.
- Directorio privado con permisos restrictivos; checkpoint con modo 0600.
- No se publican pesos, extractos, textos fuente ni contenido de entrenamiento en Git.
- El reporte contiene hashes, cantidades, configuración y métricas; no contiene texto.
- La distribución de checkpoints permanece bloqueada hasta auditoría de memorización/regurgitación, licencia y privacidad.

## 5. Ejecución

Desde la carpeta 1:

```sh
npm run train:data30-owned-neural
```

La salida por defecto se coloca bajo RUNNER_TEMP o el directorio temporal del sistema. Puede ajustarse con --output=PATH, --epochs=N, --learning-rate=N, --embedding-size=N, --max-vocabulary=N, --seed=N y --overwrite.

## 6. Criterio de evidencia

El pipeline y las pruebas de integridad no demuestran que el entrenamiento haya terminado. Solo se registrará entrenamiento ejecutado cuando el runner complete el comando y produzca:

- checkpoint privado con hash y tamaño;
- manifiesto exacto y hashes de shards;
- 1.552 documentos de entrenamiento y 388 holdout;
- 97/97 tags representados en ambos conjuntos;
- pérdida final finita y métricas holdout finitas por tag;
- evidencia del workflow/ejecución y limpieza de temporales.

La evaluación es interna y sobre datos sintéticos del mismo proyecto. No equivale a gold independiente, comprensión universal, ni validación humana.

## 7. Próximos pasos

- Ejecutar type-check, suite focal y suite completa de Área 1.
- Ejecutar el entrenamiento privado real y registrar el resultado exacto.
- Añadir auditoría de memorización y prueba adversarial de extracción antes de conservar o distribuir el checkpoint.
- Comparar por tag la pérdida y exactitud, detectar idiomas/variantes con desempeño deficiente y corregir el modelo sin ocultar resultados.
- En paralelo, DATA-30 continúa adquiriendo fuentes externas autorizadas y ampliando corpus; no se detiene por este entrenamiento.
