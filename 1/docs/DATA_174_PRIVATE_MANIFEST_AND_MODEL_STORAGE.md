# DATA-174 — almacenamiento privado de manifiestos y perfiles estadísticos

**Área:** Carpeta 1  
**Rama:** main  
**Fecha:** 2026-12-03  
**Estado:** implementación de Área 1 e integración de las tres áreas aprobadas en CI.

## Alcance de la corrección

El mismo guardián físico de rutas utilizado por Tatoeba y Common Voice se reutiliza en las tres últimas etapas del flujo privado:

- preparación unificada del corpus: `scripts/prepare-private-external-training-data.mjs`;
- manifiesto de metadatos de entrenamiento: `scripts/prepare-external-training-manifest.mjs`;
- perfil estadístico de n-gramas: `scripts/train-character-ngram-profiles.mjs`.

## Controles implementados

- Cada etapa valida que su directorio de salida quede fuera del repositorio o dentro de `1/data/external-corpus/acquired/`, excluido de Git.
- La validación resuelve el destino físico de la ruta y bloquea symlinks que redirijan a carpetas versionadas antes de auditar, leer registros, crear directorios o escribir archivos.
- Los directorios nuevos del pipeline (`outputRoot`, `tatoeba/`, `training-manifests/`, carpetas de manifiestos y de perfiles) se crean con modo POSIX `0700`.
- Los manifiestos y perfiles estadísticos se crean con modo POSIX `0600`.
- Los temporales se crean de forma exclusiva (`wx`), no se sobrescriben ni siguen symlinks preexistentes, y la ruta se vuelve a validar justo antes del renombrado atómico.
- El entrenador valida la ruta antes de consumir el manifiesto, evitando completar trabajo de entrenamiento hacia un destino inseguro.

## Pruebas incorporadas

- `tests/external-training-manifest.test.mjs`: carpeta de manifiestos `0700`, manifiesto `0600`, y symlink a `docs/` rechazado antes de invocar auditores.
- `tests/train-character-ngram-profiles.test.mjs`: archivo de perfil `0600` y symlink a carpeta versionada rechazado antes de consumir registros.
- `tests/private-external-training-preparation.test.mjs`: preparación con directorios privados, corpus `0600`, manifiesto `0600`, y raíz externa enlazada a `docs/` rechazada antes de llamadas de adquisición.
- La suite Tatoeba/Common Voice ya cubre los ficheros JSONL, resúmenes, recibos y symlinks de sus respectivas raíces.

Las pruebas de symlink se omiten en Windows cuando el runner no permite crearlos. Los modos POSIX no sustituyen ACL de Windows: los archivos heredan las ACL de la carpeta privada. **Los directorios/archivos que ya existían no se modifican recursivamente**; esta corrección fija los permisos de las nuevas salidas y valida el destino físico antes de trabajar.

## Evidencia CI — 3 de diciembre de 2026

Área 1 [#47055056584](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056584): **success**, type-check, build, **1.902/1.902 pruebas, 0 fallos**, benchmark aprobado y auditoría/preflight de 30 idiomas completados.

La integración cruzada [#47055056627](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056627) terminó **success**: builds de Carpetas 1, 2 y 3; auditoría de 30 idiomas; verificación de muestras; ingestión de recursos de Área 2; interpretación de borradores; suites de las tres áreas; auditoría de 30 idiomas/97 variantes e integración real de contratos.

## Alcance de datos

Esta corrección no descarga corpus, no cambia los datos de entrenamiento ni crea una copia persistente nueva. Los corpus Tatoeba/Common Voice, manifiestos y perfiles siguen siendo privados y deben persistir en la ubicación local del propietario. El entrenamiento continúa siendo un perfil estadístico de n-gramas, no un LLM ni un modelo neuronal.


## Rechazo de destinos y opciones duplicadas

El CLI de preparación privada rechaza una segunda aparición de `--output-root` o `--overwrite` antes de preparar o escribir archivos. No aplica una política silenciosa de «gana la última opción» para la ruta de corpus ni para la opción que reemplaza salidas existentes. La suite `private-external-training-preparation.test.mjs` comprueba ambos casos, incluida una segunda ruta vacía.
