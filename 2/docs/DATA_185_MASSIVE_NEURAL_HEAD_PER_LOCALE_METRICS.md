# DATA-185 — métricas y ejecución real del MLP MASSIVE por locale

**Fecha:** 2026-12-08  
**Área:** DATA-30 / motor neuronal auxiliar  
**Estado:** implementación, adquisición, entrenamiento y evaluación ejecutados; evidencia agregada registrada en `main`.

## Resultado de la ejecución real

El workflow [MASSIVE 1.1 #48055246953](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055246953) terminó `success` en `main`, commit `5ec0053201cfc5ccd8b2ca3b0b699be2e1f183e1`. Los pasos de descarga, preparación, entrenamiento neuronal, verificación del modelo y publicación del informe agregado finalizaron correctamente.

- Fuente: Amazon MASSIVE 1.1, descarga oficial pública sin credenciales.
- Licencia: CC BY 4.0; conservar atribución de FitzGerald et al. (2023), ACL 2023, y Amazon.
- Archivo de origen: 40.251.390 bytes; SHA-256 `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Registros aceptados y preparados: **479.109**.
- Particiones conservadas: train **333.906**, validation **58.957**, test **86.246**.
- Cobertura efectiva: **29 locales exactos y 28 idiomas base**. Los idiomas base ausentes en MASSIVE son checo (`cs`) y ucraniano (`uk`). No inferir sus variantes ni considerar cubiertos los 30 idiomas.
- Cada locale representado tiene 16.521 registros en este release.

## Entrenamiento neuronal ejecutado

Se entrenó el modelo propio `data30-massive-intent-mlp-4`, una red MLP supervisada de una capa oculta con embeddings de n-gramas de caracteres y salida softmax para clasificación de intención.

| Métrica | Validación | Test reservado |
|---|---:|---:|
| Ejemplos | 58.957 | 86.246 |
| Exactitud | 0,425751 | 0,434385 |
| Macro-F1 | 0,390490 | 0,393017 |

- Entrenamiento: 333.906 ejemplos, 10 épocas; mejor época: 10.
- Artefacto del modelo: 4.068.505 bytes; SHA-256 `cf3e3764d55126cc357219aa7de04853b30269d9b458f3218d520951d163f22c`.
- Test se mantuvo separado y no se utilizó para optimización.
- Métricas por locale en test: exactitud mínima 0,374916 (`ar-SA`) y máxima 0,520847 (`da-DK`); Macro-F1 mínima 0,312653 (`ta-IN`) y máxima 0,480022 (`da-DK`).
- El informe identifica clases sin soporte en validation/test; deben considerarse al interpretar los resultados.

El workflow verificó también las pruebas de intake y extracción de características, el manifiesto agregado y el almacenamiento privado. El artefacto agregado publicado fue [data30-massive-1.1-aggregate-report](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055246953); digest SHA-256 `e48fce9794bf9093c8fb546068ec9e51791ab35d2e9fb954a06378d7ea21a56c`.

## Cobertura externa combinada y brechas reales (snapshot 2026-12-08)

El informe agregado `reports/data30-external-corpus-union-coverage-2026-12-08.json` confirma presencia de alguna fuente externa para **30/30 idiomas base**, pero no cobertura equivalente de entrenamiento:

- MASSIVE aporta intención supervisada para 28 idiomas base y 29 locales; no incluye `cs` ni `uk`.
- Tatoeba CC0 aporta 86.954 registros en 20 idiomas base. Solo cinco idiomas tienen perfiles provisionales entrenados para identificación lingüística (`bn`, `en`, `fr`, `ru`, `uk`); 15 quedan con volumen bajo y 10 no aparecen en ese export.
- La unión de fuentes representa los 30 idiomas base. Esto es **presencia documental**, no suficiencia de datos, entrenamiento de una misma tarea, cobertura de 97 tags ni competencia lingüística.
- Brecha inmediata: ampliar material checo (`cs`), actualmente solo de bajo volumen en Tatoeba; y obtener para ucraniano (`uk`) supervisión de intención/narrativa compatible, porque Tatoeba solo aporta un perfil provisional de identificación y MASSIVE no lo incluye.

### Common Voice v27.0 — disponible en catálogo, ingesta aún bloqueada por credencial

El registro vigente contiene 33 locales publicados CC0-1.0, incluidos `cs` y `uk`, pero el importador existente `scripts/acquire-common-voice-v27-private-batch.mjs` exige `MDC_API_KEY` para solicitar las descargas. La presencia en el catálogo no es un recibo de adquisición. No introducir claves en el repositorio ni afirmar que Common Voice está importado. La siguiente mejora independiente es implementar una ruta de adquisición sin credenciales solo si Mozilla ofrece un enlace público oficial que permita descargar el paquete y verificar release, licencia, integridad y términos; si no existe, mantener el bloqueo y continuar con Wikisource y otras fuentes compatibles.

## Alcance y límites del modelo

Este resultado acredita adquisición real y entrenamiento real de **una cabeza auxiliar de clasificación de intención** con datos supervisados públicos. No acredita comprensión narrativa, personajes, memoria, eventos, diálogos, referencias, cronología, causalidad, coherencia, traducción ni generación. No es el motor multilingüe completo.

- No se entrenó una cabeza de slots en esta ejecución.
- No se retuvieron utterances brutas, identificadores de trabajadores ni juicios individuales.
- El corpus y el modelo se mantienen en staging privado; el informe público contiene métricas y metadatos agregados.
- MASSIVE aporta 28 idiomas base y 29 locales; no aporta checo ni ucraniano y no demuestra cobertura de las 97 variantes.
- La exactitud y Macro-F1 observadas son resultados de esta tarea y partición; no deben extrapolarse a otras tareas ni a competencia general en esos idiomas.

## Corrección documental

La versión anterior de esta ficha indicaba que no había ejecución real de adquisición ni entrenamiento. Esa afirmación quedó obsoleta tras el workflow #48055246953 y se sustituye por la evidencia anterior. Las dos pruebas unitarias añadidas para `summarizeConfusionMatrix` siguen siendo pruebas de la función de métricas; el workflow MASSIVE posterior acredita además la ejecución completa del pipeline descrito.

## Próximos pasos priorizados

1. Añadir fuentes externas compatibles e independientes para `cs` y `uk`, con manifiestos y derechos verificados por recurso; no forzar locales inexistentes de MASSIVE.
2. Ampliar el conjunto de tareas supervisadas más allá de intención. Crear cabezas separadas para slots/entidades/eventos/referencias solo con etiquetas y evidencia adecuadas.
3. Incorporar corpus narrativos largos con procedencia por obra/edición/transcripción y particiones por obra para evitar fugas entre train, validation y test.
4. Ejecutar evaluaciones por idioma/tag, clase y tarea; reportar soporte, exactitud, Macro-F1, recall y matrices de confusión.
5. Mantener separados corpus externos, escritos propios asistidos por IA, originales humanos y datos sintéticos; no elevar G-DATA-30/G-EXTRACT-30 ni declarar comprensión por esta ejecución.

## Referencias

- [Workflow MASSIVE 1.1 #48055246953](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055246953)
- [Registro de fuentes externas](../data/external-training-sources/registry.json)
- [Autorización DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md)
- [Auditoría de unión de corpus externos](../scripts/audit-external-corpus-union-coverage.mjs)
