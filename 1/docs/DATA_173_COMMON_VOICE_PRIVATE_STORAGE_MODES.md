# DATA-173 — permisos privados de almacenamiento Common Voice

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza copias/descargas, importaciones, procesamiento, pruebas con texto externo, entrenamiento, redistribución ni integración al producto. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** main  
**Fecha:** 2026-12-03  
**Estado:** implementación y suites de Área 1/ingesta batch aprobadas; integración transversal del commit en ejecución al publicar esta nota.

## Alcance

La protección de permisos aplicada al importador Tatoeba se extendió a los dos caminos Common Voice:

- importación individual: scripts/import-common-voice-transcripts.mjs;
- importación por manifiesto: scripts/import-common-voice-batch.mjs.

## Cambios

- Los directorios de salida nuevos se crean con modo POSIX 0700.
- Los JSONL de entrenamiento se crean con modo POSIX 0600.
- Los resúmenes de importación individual y los recibos agregados del lote se escriben con creación exclusiva (wx) y modo POSIX 0600.
- Los temporales existentes no se siguen ni se truncan; la creación exclusiva falla si ya existe el nombre temporal.
- Los dos importadores revalidan la ruta física de salida antes de crear carpetas, escribir metadatos o renombrar temporales, para mantener el bloqueo de symlinks que redirigen a carpetas versionadas.
- El comportamiento para directorios preexistentes no los cambia de permisos; no se ejecuta chmod recursivo sobre carpetas privadas ya existentes.

En Windows los bits POSIX no expresan ACL completas; los archivos heredan las ACL de la carpeta privada. El propietario debe conservar la raíz de salida en una ubicación con acceso limitado a su usuario.

## Pruebas

- tests/common-voice-transcript-import.test.mjs verifica el modo 0700 de la carpeta nueva y 0600 del JSONL/resumen individual.
- tests/common-voice-batch-import.test.mjs verifica el modo 0700 de la carpeta nueva, 0600 de cada JSONL/resumen y 0600 del recibo batch.
- La suite específica Common Voice también conserva las pruebas de symlink físico, allowlist exacta de release/licencia/locale, descarte de speaker IDs/audio/rutas/demografía y recuperación de lote parcial.

## Evidencia CI — 3 de diciembre de 2026

- Área 1 [#47054125479](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054125479): success; type-check/build, 1.898/1.898 pruebas, 0 fallos, benchmark aprobado y auditoría/preflight de los 30 idiomas.
- Common Voice batch [#47054125367](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054125367): success; 28/28 pruebas de importación, privacidad y procedencia, más 7/7 pruebas del lector de entrenamiento.
- La integración cruzada [#47054125667](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054125667) estaba aún en su suite final al registrar esta nota; no se declara éxito hasta la conclusión del workflow.

## Contabilidad y límites

Estas pruebas usan TSV sintéticos. No descargan paquetes Common Voice ni aumentan el número de transcripciones reales importadas. A la fecha de esta nota, el catálogo v27 contiene 27 locales base exactos y cuatro candidatos regionales; el número de paquetes Common Voice descargados/importados de verdad sigue en cero hasta que el propietario obtenga los paquetes y ejecute la importación privada local.

## Integración transversal final — 3 de diciembre de 2026

La integración [#47054522367](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054522367) terminó **success** sobre el commit de código `cb2b948`: builds de las tres carpetas, auditoría de 30 idiomas, suites de las tres áreas, auditoría de 30 idiomas/97 variantes e integración real de contratos. Se verificó también el bloqueo de la raíz `acquired/` cuando se intenta redirigir mediante symlink a una carpeta versionada. La prueba omite la manipulación si la carpeta privada ya existe, para no tocar datos del propietario.


## Extensión al generador del manifiesto local — 2026-12-03

El manifiesto local Common Voice (que contiene rutas de TSV privados) ahora se crea con directorio nuevo `0700` y archivo temporal/final `0600` en POSIX. La escritura mantiene creación exclusiva y rename atómico. No se ejecuta chmod sobre directorios existentes. En Windows se depende de ACL heredadas de la carpeta privada; esto queda documentado y no se afirma que los bits POSIX equivalgan a ACL.


### Comprobación de permisos por nivel
La preparación del directorio del manifiesto ya no utiliza una creación recursiva única (cuyo modo no se aplica necesariamente igual a todos los niveles). Recorre los componentes ausentes y crea cada uno por separado con `0700`; el archivo temporal/final se mantiene en `0600`. Los directorios preexistentes conservan sus permisos y ACL.


### Symlink/junction del directorio de manifiesto
La creación de cada nivel valida primero el ancestro físico resuelto. Una ruta nominal externa que termina dentro del repositorio mediante symlink queda bloqueada antes de crear el manifiesto. La regresión comprueba que el destino versionado permanece intacto.


## Helper de permisos compartido — validación 2026-12-03

El helper `ensurePrivateOutputDirectory` centraliza la creación de cada nivel nuevo con modo POSIX `0700`, preservando los permisos de niveles que ya existían y rechazando symlinks físicos hacia rutas versionables. Se migraron Tatoeba, preparación privada, manifiestos y modelos n-gram, además de los importadores Common Voice. Los archivos temporales y finales mantienen `0600`.

La prueba del helper se ejecuta en Common Voice [#47069944607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944607): **35/35 pruebas PASS**; lector 7/7. La integración global [#47069944676](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944676) terminó **success**: 1.922/1.922 Área 1, 1.110/1.110 Área 2, 2.303/2.303 Área 3 y 23/23 contratos.


### Delegación al helper compartido — 2026-12-03
El generador de manifiestos Common Voice dejó de mantener su propia copia del creador de directorios y delega ahora en `ensurePrivateOutputDirectory` del intake Tatoeba. Así los manifiestos, datasets y modelos comparten exactamente la misma validación física y creación nivel a nivel.

## Allowlist de locale exacto de extremo a extremo — 2026-12-03

La protección ya no termina en los dos importadores. El flujo completo de auditoría y consumo Common Voice exige paquete base exacto y bloquea variantes regionales o paquetes sin identidad de dataset oficial:

- **Auditor de corpus:** valida el catálogo local (release 27.0/CC0, bases únicas, locale igual a languageBase, ID y URL del dataset); cada resumen debe declarar sourceLocale igual a languageBase y coincidir con el ID/URL oficial. Cada JSONL debe conservar esa misma identidad.
- **Generador del manifiesto maestro:** rechaza resultados del auditor con locale regional, campos de identidad ausentes o ID/URL mal formados. No produce un manifiesto degradado con esos datos.
- **Lector streaming:** exige locale exacto en cada entrada Common Voice, identidad de paquete obligatoria y coherencia con el catálogo oficial antes de verificar hashes o exponer registros. Los registros individuales deben coincidir con el sourceLocale, ID y URL del manifiesto.

### Regresiones y evidencia CI

- Se añadieron pruebas para: resumen de auditoría ta-IN con un ID oficial; metadatos del generador con pt-BR o sin ID; manifiesto de consumo con locale regional/sin identidad; y catálogo local manipulado para cambiar pt a pt-BR.
- Common Voice batch e integridad [#47073617357](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617357): **38/38 PASS**, 0 fallos.
- Lector streaming dentro del mismo workflow: **9/9 PASS**, 0 fallos.
- Área 1 [#47073617274](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617274): **1.930/1.930 PASS**, type-check/build y benchmarks aprobados.
- Integración cruzada [#47073617305](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617305): **success**, builds de las tres áreas; Área 1 **1.930/1.930**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303** e integración de contratos **23/23**.

### Límite de alcance

Las regresiones usan catálogos/manifiestos/TSV sintéticos. Demuestran el rechazo de variantes en la cadena de confianza, no una descarga Common Voice ni un aumento de transcripciones importadas. El número de paquetes Common Voice realmente importados por el propietario no se incrementa con esta CI.


## Protección física del TSV de entrada — 3 de diciembre de 2026

El importador individual Common Voice aplica ahora la misma frontera de privacidad que el importador batch: resuelve el TSV con `realpath` antes de leerlo y rechaza cualquier destino físico dentro de rutas versionadas del repositorio, salvo el espacio privado excluido de Git `1/data/external-corpus/acquired/`. La lectura streaming utiliza la ruta física ya resuelta, no vuelve a abrir el alias simbólico.

La regresión crea un alias `train.tsv` fuera del repositorio que apunta a `README.md` dentro del repositorio. La importación debe fallar antes de crear el directorio de salida. La prueba se omite en Windows cuando el runner no dispone de permisos para crear symlinks; la validación de rutas de entrada en el código sigue activa en todos los hosts.


## Validación terminal del guardián físico del TSV individual — 3 de diciembre de 2026

Cambio de código probado: commit [7882ee1](https://github.com/jmpixelapp-jpg/desarrollo/commit/7882ee1ce52dec4f2f8d48e077b481f50bbafe5c).

- Common Voice [#47123472988](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47123472988): **success**; 39/39 pruebas de importación, privacidad y procedencia; 9/9 pruebas del lector streaming; comprobación de ayuda de ambos importadores correcta. Incluye la regresión que bloquea un TSV enlazado físicamente a `README.md` versionado.
- Área 1 [#47123472727](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47123472727): **success**; type-check/build, suite completa **1.938/1.938**, cero fallos y benchmarks aprobados; auditoría de recursos propios y verificación de muestras originales aprobadas.
- Integración cruzada [#47123472703](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47123472703): **success**; builds independientes de las tres áreas; Área 1 **1.938/1.938**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303** e integración real de contratos **23/23**, todo sin fallos.

**Límite de datos:** estos workflows validaron código y fixtures; las etapas de descarga/adquisición en vivo quedaron omitidas. No aumentan los paquetes Common Voice realmente importados ni convierten la adquisición temporal Tatoeba en persistencia local.
