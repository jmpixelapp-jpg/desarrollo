# DATA-223 — integración de Tatoeba CC0 en entrenamiento neuronal autoregresivo

**Área:** 2 — DATA-30  
**Rama:** `data30/tatoeba-cc0-neural-training-2026-12-08`  
**Base:** `main`  
**Cambio:** workflow independiente, manual y sin secretos obligatorios.

## Problema corregido

El trainer autoregresivo de DATA-30 ya admitía las variables `COMPRENSION30_TATOEBA_PREPARED` y `COMPRENSION30_TATOEBA_REPORT`, y validaba un recibo Tatoeba CC0 fijado. Sin embargo, el smoke CI previo no descargaba ni preparaba Tatoeba y, por tanto, no lo incorporaba al entrenamiento neuronal.

## Implementación

Se añade `.github/workflows/area2-tatoeba-cc0-neural-training.yml`, que ejecuta en un mismo job:

1. Instala dependencias de Áreas 2 y 3 y compila los contratos de Área 3.
2. Descarga el export oficial Tatoeba CC0 fijado en `2026-12-08`, usando `--skip-profile` para evitar entrenar un modelo auxiliar innecesario.
3. Ejecuta el trainer neuronal existente con DATA-77 + las filas Tatoeba CC0 preparadas.
4. Valida la participación exacta de 86.954 registros, versión, licencia, SHA-256, partición de evaluación, 97 pares idioma/variante y generación en 30 idiomas.
5. Publica solo el checkpoint neuronal y el informe agregado como artefacto de GitHub Actions con retención de 14 días.
6. Elimina los datos crudos/preparados y el directorio temporal al finalizar, incluso si falla el job.

No requiere `MDC_API_KEY`, token externo ni secreto de repositorio. No modifica el inventario de DATA-30 ni integra los textos al runtime.

## Qué contará como entrenamiento real

El informe resultante debe mostrar:
- `tatoebaTrainingDocuments = 86954`;
- `tatoebaDatasetVersion = 2026-12-08`;
- `tatoebaLicense = CC0-1.0`;
- SHA-256 de origen `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`;
- `externalSources` incluye `tatoeba-cc0`;
- documentos de entrenamiento combinados = documentos originales DATA-77 + documentos Tatoeba;
- holdout original separado y evaluación por los 97 tags;
- ninguna afirmación de gold humano o elegibilidad de producción.

El corpus Tatoeba tiene 20 idiomas base representados, no 30; los otros 10 continúan dependiendo de otras fuentes. Su volumen por idioma es desigual. El workflow no transforma ausencia de ejemplos en cobertura y no atribuye variantes regionales que no están expresamente declaradas.

## Validación y estado

El cambio añade un workflow manual y automático en `pull_request` cuando se modifican sus entradas; no altera el smoke previo. La ejecución CI asociada al PR será el criterio de aceptación. Si el repositorio no ejecuta workflows de PR por políticas de permisos, se podrá iniciar `workflow_dispatch` después de integrar el archivo en `main`. Hasta observar una ejecución satisfactoria, **no se afirma que los 86.954 registros ya hayan entrenado el modelo**. Deben conservarse el ID, resumen y métricas del primer job.

## Trabajo paralelo pendiente

- Ejecutar adquisición Common Voice CC0 solo para paquetes con licencia y attestation verificadas; su workflow actual depende de `MDC_API_KEY`, por lo que no se declara disponible sin esa credencial.
- Resolver los idiomas ausentes o de bajo volumen con fuentes públicas independientes y revisión por obra.
- Evaluar MASSIVE únicamente en su alcance de clasificación de intención; no usarlo como corpus de generación narrativa.
- Mejorar arquitectura y capacidad con experimentos medidos por idioma/variante; mantener calibración para selección y holdout sellado.
- Añadir pruebas de calidad lingüística y evaluaciones externas independientes antes de afirmar comprensión o producción.

---


## Corrección de aislamiento detectada en CI

La primera ejecución de Actions confirmó que la descarga y preparación de los 86.954 registros Tatoeba CC0 termina correctamente, pero el trainer rechazó el archivo preparado porque estaba ubicado dentro del checkout. Se corrigió el workflow para definir `AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT` en `${{ runner.temp }}/data30-external-corpus` y apuntar `COMPRENSION30_TATOEBA_PREPARED` y `COMPRENSION30_TATOEBA_REPORT` a ese directorio externo al repositorio. El directorio de entrada y sus archivos se crean con permisos privados por el preparador; el paso `always()` elimina tanto el corpus privado como los artefactos temporales. La ejecución corregida aún debe completar el entrenamiento y sus verificaciones antes de considerar aceptada esta integración.


## Datos observados en la primera adquisición CI

La descarga oficial de Tatoeba CC0 terminó y el preparador informó 86.954 registros aceptados, 475.361 rechazados, 0 duplicados y 20 idiomas base. El rechazo mayoritario fue por idioma fuera del catálogo de 30 (475.350 filas); también se rechazaron 7 posibles correos/teléfonos y 4 textos vacíos o demasiado cortos. En esa instantánea los conteos aceptados incluyeron, entre otros: inglés 41.515, ruso 23.127, francés 14.202 y bengalí 7.151; varios idiomas quedaron con decenas de ejemplos o menos. Ningún registro de Tatoeba declaró un tag regional exacto: los 86.954 se mapearon como idioma base, por lo que no prueban variantes regionales.

MASSIVE 1.1 ya tiene una vía de adquisición/entrenamiento auxiliar separada: 479.109 ejemplos CC BY 4.0, 29 locales exactos y 28 idiomas base. Su modelo está limitado a clasificación de intención/slots; no se cuenta como corpus narrativo ni como evidencia de generación textual. La unión de MASSIVE y Tatoeba puede demostrar presencia de datos para los 30 idiomas base, pero el informe del proyecto mantiene explícitamente no demostrada la cobertura de 97 variantes y la cobertura de entrenamiento narrativo. Se deben mantener separadas estas métricas.
