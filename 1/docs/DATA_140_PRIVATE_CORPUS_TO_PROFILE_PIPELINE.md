# DATA-140 — pipeline privado de corpus a perfil entrenado

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación publicada; CI de la nueva cadena completa pendiente de cierre  
**Fecha:** 2026-12-02

## Objetivo

Unificar en una única ejecución local la adquisición autorizada de datos externos, auditoría, preparación del manifiesto, lectura streaming verificada y entrenamiento del perfil estadístico Unicode. El proceso está diseñado para que el propietario no tenga que ejecutar manualmente dos comandos ni mover rutas entre etapas.

## Comando único

Desde la raíz del repositorio:

```bash
npm install --prefix 1 --no-audit --no-fund
npm run prepare:and-train:external-profiles --prefix 1 -- --languages=all --max-per-language=4000
```

En Windows PowerShell se puede elegir una ruta privada externa:

```powershell
npm run prepare:and-train:external-profiles --prefix 1 -- --output-root="D:\MotorLiterario-Corpus" --languages=all --max-per-language=4000
```

La ubicación predeterminada es `1/data/external-corpus/acquired/`, excluida de Git. La ruta personalizada debe quedar fuera del repositorio. No se imprimen transcripciones ni se sube el corpus o el modelo a GitHub.

## Etapas y puertas

1. Consulta Tatoeba según los filtros de idioma, aprobación, orfandad y licencias autorizadas.
2. Guarda archivos JSONL privados por idioma y resumen de procedencia.
3. Audita esquema, licencias, atribución, hashes, duplicados y filtros preventivos.
4. Prepara un manifiesto de metadatos sin copiar transcripciones.
5. El lector verifica hashes/conteos y transmite todos los registros train uno por uno.
6. DATA-147 vuelve a recorrer el mismo manifiesto verificado y produce un diagnóstico agregado por idioma: volumen, duplicados, fuentes/licencias, longitud, diversidad Unicode y escrituras. Exige que el recuento y el SHA-256 coincidan con la preparación; si no, bloquea entrenamiento.
7. El entrenador crea n-gramas Unicode de órdenes 1–3 por idioma, con claves SHA-256, sin guardar oraciones o cadenas de n-gramas.
8. Comprueba que el número de filas entrenadas y el hash del manifiesto coincidan exactamente con la preparación.

El entrenamiento se bloquea automáticamente cuando la adquisición, auditoría, manifiesto o lector no superan sus puertas.

## Interpretación del resultado

Con 30/30 idiomas y sin huecos, el estado es `prepared-and-trained`. Una selección parcial pero completa para los idiomas pedidos se etiqueta `prepared-and-trained-requested-languages`; una cobertura incompleta se etiqueta `prepared-and-trained-with-coverage-gaps`.

El modelo creado es un **perfil estadístico ortográfico de n-gramas de caracteres**. No es una red neuronal, LLM, traductor, modelo semántico ni motor de comprensión narrativa. No aprende significado, gramática profunda, morfología ni continuidad literaria. El término “entrenado” en el informe se refiere exclusivamente a este perfil estadístico.

## Archivos privados producidos

- `tatoeba/`: corpus JSONL y resumen por idioma.
- `training-manifests/`: manifiestos de metadatos, con hashes y conteos.
- `quality-reports/`: informe agregado DATA-147, sin transcripciones ni IDs individuales.
- `trained-models/`: perfil JSON hasheado, SHA-256 del modelo y SHA-256 del manifiesto de entrada.

El perfil conserva frecuencias por idioma, fuente, códigos de idioma y licencias; no conserva frases ni n-gramas literales. La atribución requerida para registros CC BY permanece en los datos/manifiesto privados de entrada. Mantenerlos juntos.

## Reanudación después de una interrupción

La ingesta conserva checkpoints privados por página. Para continuar una adquisición interrumpida, repetir el comando con `--resume` y los mismos idiomas, licencias, `--max-per-language` y `--page-size`:

```bash
npm run prepare:and-train:external-profiles --prefix 1 -- --languages=all --max-per-language=4000 --resume
```

La etapa de entrenamiento se ejecuta solo después de que la reanudación cierre la adquisición, auditoría, manifiesto y lector. Detalles del contrato: [DATA-144](DATA_144_RESUMABLE_TATOEBA_ACQUISITION.md).

## Reejecución

Los nombres de archivo incluyen fecha. Si ya existen archivos de ese día, el proceso se detiene salvo que se indique `--overwrite`. Esta opción reemplaza los archivos existentes de esa fecha y el perfil asociado; no es un modo incremental ni una sincronización de registros añadidos.

`--dry-run` solo presenta consultas y no descarga ni entrena. `--cc0-only` restringe la adquisición a CC0 cuando se desea excluir CC BY.

## Evidencia CI del pipeline DATA-140

Commit de pruebas `0608c20eac60b321271f5a033e9a21306382b5a6`: Área 1 [#47024986855](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47024986855) finalizó `success`, con suite **1.756/1.756 PASS**. La integración cruzada [#47024986891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47024986891) también finalizó `success`. La posterior incorporación del comando npm y su package script pasó en Área 1 [#47024991867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47024991867) e integración [#47024991804](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47024991804), ambas `success`.

## Límites de calidad y progreso

Este pipeline no convierte automáticamente los textos externos en corpus humano validado, gold, material literario representativo ni conjunto de evaluación. Los registros siguen siendo datos externos con procedencia y licencia; los borradores propios asistidos por IA siguen en inventario separado. No incrementar DATA-30, RUNTIME-30 o COMPRENSIÓN-30 por preparar datos o crear este perfil.

La evaluación posterior debe usar material independiente que no haya aparecido en entrenamiento, con cobertura y criterios lingüísticos específicos por idioma.


## Puerta DATA-147 — calidad agregada antes del entrenamiento

El pipeline ejecuta obligatoriamente `audit:external-corpus-quality` con el mismo manifiesto y exige que el informe cubra el mismo número de registros y SHA-256 que la preparación. El informe queda junto a los artefactos privados; no contiene texto de origen ni hashes de oración. Si la auditoría no termina o no coincide, el pipeline devuelve `blocked-before-training` y no ejecuta el entrenador. Detalle: [DATA-147](DATA_147_EXTERNAL_CORPUS_QUALITY_AUDIT.md).

## DATA-174 — privacidad de toda la cadena de artefactos (2026-12-03)

La salida privada se valida físicamente antes de auditar/leer y antes de cada escritura/renombrado. Los directorios nuevos de adquisición, preparación, manifiestos y perfiles se crean con modo POSIX `0700`; corpus JSONL, resúmenes, recibos, manifiestos y perfiles se crean con `0600`. Los temporales usan creación exclusiva (`wx`) para no seguir enlaces simbólicos preexistentes. Los destinos que físicamente terminan en carpetas versionadas se rechazan.

En Windows los permisos efectivos dependen de las ACL de la carpeta privada. Los directorios y ficheros que ya existían no se modifican recursivamente; la política se aplica a las nuevas salidas y a la validación de rutas.

Evidencia CI: Área 1 [#47055056584](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056584) **success**, 1.902/1.902 pruebas y benchmark aprobado. La integración de las tres áreas [#47055056627](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056627) **success**, con auditorías y contratos cruzados aprobados.
