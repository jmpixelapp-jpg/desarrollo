# DATA-170 — protección de rutas privadas y escrituras atómicas Tatoeba

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza copias/descargas, importaciones, procesamiento, pruebas con texto externo, entrenamiento, redistribución ni integración al producto. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha:** 2026-12-03  
**Estado:** implementación, pruebas de Carpeta 1 e integración de las tres áreas aprobadas el 2026-12-03.

## Riesgo corregido

El importador Tatoeba aceptaba `--output-dir` como ruta libre y el escritor temporal utilizaba `flag: "w"`. Un destino dentro de una carpeta versionada podía guardar datos de entrenamiento externos en Git; además, un archivo temporal precreado como enlace simbólico podía ser seguido por la escritura.

## Cambios

- `scripts/acquire-tatoeba-corpus.mjs` comprueba que el destino esté fuera de la raíz del repositorio o dentro de `1/data/external-corpus/acquired/`, que está excluida de Git.
- La comprobación se repite físicamente resolviendo el ancestro existente (`realpath`) antes y después de crear el directorio, para detectar enlaces simbólicos que redirijan desde una ruta aparentemente externa hacia carpetas versionadas.
- `parseOptions` rechaza destinos versionados antes de iniciar la adquisición.
- El parser de adquisición rechaza tanto opciones con valor repetidas como flags duplicadas (`--dry-run`, `--overwrite`, `--cc0-only`, `--resume`, `--help`). Así, ninguna selección o modo de escritura se sustituye silenciosamente.
- El parser del auditor Tatoeba también rechaza `--input-dir`, `--summary` y `--help` duplicados, además de valores vacíos, para evitar auditorías ambiguas.
- `loadSourceRegistry` verifica códigos base, ISO 639-3 y códigos propios de Tatoeba únicos y válidos. Un mapeo especial diferente del ISO, como Persian `fas -> pes`, debe explicar la correspondencia mediante `mappingNote`.
- `atomicWrite` crea temporales con `flag: "wx"` y modo POSIX `0600`; no sigue un temporal preexistente, evita sobrescribirlo y limita la lectura de los ficheros nuevos al propietario en sistemas POSIX.

## Pruebas incorporadas

`tests/tatoeba-corpus-acquisition.test.mjs` añade pruebas para:
- rechazo de rutas versionadas y aceptación de la raíz privada excluida de Git o de una ruta privada externa;
- rechazo de un enlace simbólico externo cuya ruta física termina en el repositorio, antes de hacer llamadas HTTP;
- rechazo de opciones CLI repetidas, incluidos flags duplicados y opciones del auditor repetidas;
- códigos de fuente Tatoeba duplicados y mapeos especiales sin explicación;
- fallo seguro cuando existe un enlace simbólico con el nombre del archivo temporal, comprobando que el archivo destino no cambia;
- permisos `0600` en los ficheros nuevos de corpus y resumen en sistemas POSIX.

Las pruebas de enlaces simbólicos se omiten en Windows cuando el runner no tiene permisos para crearlos. El lanzador Windows conserva además sus propias pruebas de destino privado, forwarding de opciones y rutas con espacios.

## Uso correcto

Destino predeterminado:

```text
1/data/external-corpus/acquired/tatoeba/
```

O ruta privada externa:

```powershell
npm run acquire:tatoeba --prefix 1 -- --languages=ta,ur --max-per-language=4000 --output-dir="D:\MotorLiterario-Corpus\tatoeba"
```

No usar carpetas de `docs/`, `data/own-language-packs/`, `src/` ni la raíz del repositorio para guardar corpus externos. La exclusión de Git no reemplaza la auditoría de integridad/licencia, ni convierte un corpus temporal en copia persistente local.

## Alcance y límites

Esta corrección protege la ruta de salida y la creación de archivos temporales del importador Tatoeba. No crea ni descarga datos por sí misma. La adquisición real sigue limitada por la disponibilidad de Tatoeba; los corpus, resúmenes, manifiestos y perfiles deben persistir en la carpeta privada del propietario. En Windows, los permisos efectivos siguen dependiendo de las ACL del directorio; el modo POSIX `0600` se aplica en sistemas que lo soportan.

## Resultado CI — 3 de diciembre de 2026

Workflow de Área 1 [#47053024771](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053024771): **success**. Type-check y build correctos; **1.896/1.896 pruebas aprobadas, 0 fallos**; benchmark aprobado. La ejecución cubre el bloqueo de rutas versionadas y symlinks físicos, el rechazo de opciones duplicadas, la validación del mapeo de códigos de fuente, la creación exclusiva de temporales, la verificación de que el symlink temporal no modifica el destino y los permisos POSIX `0700/0600`.

Las pruebas con symlinks se ejecutan en Linux; se omiten en Windows cuando no hay permisos para crearlos. El workflow Windows anterior conserva su propia prueba del lanzador privado y de rutas de salida.


## Validación actualizada — 2026-12-03

Área 1 [#47081845840](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845840): success, type-check/build y 1.936/1.936 pruebas PASS. Las pruebas de parser Tatoeba cubren argumentos de adquisición repetidos y opciones repetidas del auditor. La integración cruzada [#47081845882](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845882) terminó success: Área 1 1.936/1.936, Área 2 1.110/1.110, Área 3 2.303/2.303, integración real 23/23.

La adquisición live Tatoeba y la descarga/importación real Common Voice se omitieron en estos workflows; la suite no representa un aumento del corpus persistido del propietario.