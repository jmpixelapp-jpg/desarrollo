> **HISTÓRICO / NO EJECUTAR:** este protocolo documenta una adquisición externa anterior con Universal Dependencies CC BY-SA. La regla vigente del propietario permite consultar esos materiales solo como referencia lícita para desarrollo independiente; no autoriza copiar, descargar/importar, entrenar, generar perfiles a partir de ellos ni integrar derivados. No usar el marcador `[live-ud-word-segmentation]` ni reactivar el procedimiento. Fuente vigente: [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).

# Adquisición privada de límites de palabra UD — 2026-12-03

## Propósito

Ejecutar una adquisición real, reproducible y temporal de anotaciones de límites de palabra para cubrir una carencia concreta de RUNTIME-30 en chino, japonés, vietnamita y tailandés. Este flujo no sustituye la revisión lingüística ni incorpora datos externos a los paquetes lingüísticos propios.

## Fuentes fijadas

El catálogo ejecutable es `data/external-corpus/word-segmentation-candidates.json`. Cada fuente queda fijada a un commit Git y a un archivo CoNLL-U `train`:

| Base | Variante cubierta | Treebank | Alcance |
|---|---|---|---|
| `zh` | `zh-Hant` | Chinese GSD | Chino tradicional |
| `zh` | `zh-Hans` | Chinese GSDSimp | Chino simplificado; conversión del GSD tradicional, no corpus independiente |
| `ja` | `ja-JP` | Japanese GSD | Convención de segmentación propia del treebank |
| `vi` | `vi-VN` | Vietnamese VTB | Conserva tokens léxicos que pueden contener espacios internos |
| `th` | `th-TH` | Thai TUD | Límites procedentes de anotaciones, no de espacios |

Licencia declarada para las cuatro fuentes: **CC BY-SA 4.0**. Se debe preservar atribución y revisar las condiciones ShareAlike y los derechos de los textos subyacentes antes de distribuir cualquier perfil derivado. El catálogo bloquea la aprobación de distribución pública y mantiene la integración de runtime en `false`.

## Límites de adquisición y privacidad

- Solo se descarga la partición `train`; `dev` y `test` permanecen fuera de la adquisición y del entrenamiento.
- El importador fija repositorio, commit, nombre de archivo, idioma, variante y licencia. Verifica tamaño e integridad SHA-256.
- Los archivos CoNLL-U y los perfiles se escriben fuera del repositorio, en directorios privados del runner.
- El perfil conserva conteos de hashes SHA-256 de tokens, no las formas literales ni las oraciones.
- No se guardan corpus, perfiles ni artefactos de entrenamiento en Git; el workflow no sube artefactos.
- La política de privacidad del proyecto no permite mezclar filas externas con paquetes propios ni fixtures gold.

## Ejecución y verificación

La prueba de integración con fuentes simuladas es:

```sh
npm run build --prefix 1
npm run verify:ud-word-segmentation-profiles --prefix 1
```

La adquisición real de una sola ejecución de CI se activa mediante un commit cuyo mensaje contiene:

```text
[live-ud-word-segmentation]
```

El workflow `.github/workflows/area-1-runtime-and-corpus.yml` ejecuta `prepareUdWordSegmentationProfiles`, recalcula de forma independiente el SHA-256 de cada perfil y comprueba que los datos permanecen en `RUNNER_TEMP`, sin subirlos como artefactos.

## Criterio para informar el resultado

La adquisición solo se considerará ejecutada cuando el workflow termine en `success` y reporte cinco perfiles con hashes verificados, reconstrucción exacta en todos los registros `train`, cero texto literal retenido y cero artefactos subidos. Un fallo o una ejecución cancelada no cuenta como adquisición.

Incluso con éxito, el resultado solo acredita adquisición y preparación de perfiles estadísticos privados para cinco variantes regionales en cuatro bases de idioma. **No** acredita integración en `processLanguageDocument`, segmentación gold, cobertura de las 30 variantes, paridad entre Node/browser/Android WebView/Electron, aprobación de hablantes nativos ni permiso para distribuir modelos derivados.

## Estado al redactar

Protocolo y pruebas automatizadas existentes; adquisición real pendiente de completar en CI. Se actualizará el estado con el ID del workflow, las cifras efectivamente reportadas y cualquier incidencia, sin inferir datos que no estén en los logs.

### Nueva variante incorporada al catálogo — zh-Hans

Se verificó el repositorio oficial `UniversalDependencies/UD_Chinese-GSDSimp`, su archivo `LICENSE.txt` (CC BY-SA 4.0), el archivo `zh_gsdsimp-ud-train.conllu` y el commit fijado `b79a1c2f7ba7f9b264808d91c6886a67b7f847a3`. El treebank declara que es una conversión a chino simplificado del GSD tradicional con OpenCC y correcciones manuales; comparte el grupo paralelo `zhgsd` con GSD. Por ello, se crea un perfil de variante `zh-Hans` independiente del perfil `zh-Hant`, pero no se contarán como dos corpus independientes ni se mezclarán sus filas. La licencia del corpus no resuelve por sí sola los derechos del texto subyacente.

El catálogo y el importador distinguen ahora **cinco variantes**: `zh-Hant`, `zh-Hans`, `ja-JP`, `vi-VN` y `th-TH`, correspondientes a cuatro bases lingüísticas. El nombre de cada perfil incorpora la variante para evitar la colisión de los dos perfiles `zh`. La adquisición real sigue pendiente de que el workflow live termine satisfactoriamente.

## Revisión de candidatos para los déficits de tamil y urdu

No se añadieron automáticamente los treebanks disponibles para Tamil y Urdu al entrenamiento privado. La comprobación de sus metadatos oficiales detectó restricciones que deben resolverse antes de su uso:

- **Tamil TTB** (`UniversalDependencies/UD_Tamil-TTB`): su `LICENSE.txt` declara CC BY-NC-SA 3.0. La cláusula NoComercial requiere una revisión de compatibilidad antes de entrenar o distribuir perfiles derivados en un producto que pudiera tener uso comercial. No se incorpora al catálogo automático actual.
- **Tamil MWTT** (`UniversalDependencies/UD_Tamil-MWTT`): su `LICENSE.txt` declara CC BY-SA 4.0, pero el árbol oficial fijado solo contiene `ta_mwtt-ud-test.conllu`; no publica una partición `train` ni `dev` en ese commit. Por tanto, no es una fuente de entrenamiento y debe reservarse como posible evaluación held-out, sujeta a revisión de derechos y protocolo.
- **Urdu UDTB** (`UniversalDependencies/UD_Urdu-UDTB`): publica un archivo `ur_udtb-ud-train.conllu`, pero su licencia declara CC BY-NC-SA 4.0. No se incorpora al entrenamiento automático hasta aclarar la compatibilidad de la cláusula NoComercial con el uso previsto y cualquier distribución de modelos derivados.

Fuentes oficiales: [Tamil TTB](https://github.com/UniversalDependencies/UD_Tamil-TTB), [Tamil MWTT](https://github.com/UniversalDependencies/UD_Tamil-MWTT), [Urdu UDTB](https://github.com/UniversalDependencies/UD_Urdu-UDTB). Esta exclusión no significa que no existan datos de Tamil/Urdu en otras fuentes: Tatoeba ya aportó ejemplos en ambos idiomas, pero su lote ampliado quedó en 574 registros para Tamil y 2.840 para Urdu. No se deben inflar esos volúmenes ni ignorar las restricciones de licencia para acelerar la cobertura.

## Activación de adquisición sobre el catálogo de cinco variantes — 2026-12-03

La configuración del importador, las pruebas y el workflow se actualizó para procesar cinco fuentes fijadas (dos variantes chinas y una fuente cada una para japonés, vietnamita y tailandés). Este commit solicita una nueva ejecución live con el marcador `[live-ud-word-segmentation]`. El workflow debe descargar solo `train`, generar cinco perfiles privados con nombres por variante, verificar de nuevo sus hashes y terminar con cuatro bases de idioma. El resultado solo se reportará como completado después de leer los logs del workflow; el texto de esta nota no es evidencia de adquisición.

## DATA-175 — bloqueo estricto por reconstrucción inexacta — 2026-12-03

El entrenador ahora rechaza una fuente `train` si alguna sentencia CoNLL-U no reconstruye exactamente su comentario `# text` a partir de los campos `FORM` y `SpaceAfter=No`. Devuelve `ud-train-reconstruction-mismatch` y no escribe el perfil de esa fuente. El conteo de discrepancias ya no queda como una advertencia informativa que permita producir un perfil aparentemente utilizable.

La regresión modifica deliberadamente el texto de una sentencia manteniendo los tokens originales y comprueba que el entrenamiento se rechaza y que no se crea ningún perfil. Las fuentes correctas siguen exigiendo reconstrucción exacta, hashes verificados y separación estricta entre `train`, `dev` y `test`.

La revisión activa una nueva adquisición real con `[live-ud-word-segmentation]`. El resultado no se considerará adquirido hasta que el workflow termine en `success`, verifique los cinco hashes de perfil y confirme cero discrepancias de reconstrucción. Los datos continúan en almacenamiento temporal privado del runner y no se suben como artefactos ni se incorporan a Git.

**Límite de integración:** No acredita integración en `processLanguageDocument`. Los perfiles UD son evidencia estadística privada de tokens observados; no se cargan como diccionarios del runtime, no generan palabras ni autorizan segmentación completa.

## DATA-177 — preflight conjunto de las cinco fuentes UD — 2026-12-03

El entrenador valida ahora los cinco archivos `train` completos antes de escribir el primer perfil: ruta física privada, archivo regular sin symlink, tamaño y SHA-256 del lock, sintaxis CoNLL-U, presencia de oraciones/tokens léxicos y reconstrucción exacta de cada comentario `# text` desde `FORM` y `SpaceAfter=No`. Una discrepancia en cualquier variante bloquea el lote antes de que se escriba un perfil; la segunda lectura durante el entrenamiento conserva la comprobación de integridad frente a cambios entre preflight y escritura.

La regresión nueva coloca la discrepancia en la quinta y última fuente (`th-TH`) y exige que el directorio de salida permanezca vacío. Esto evita que un fallo tardío deje perfiles de las cuatro variantes anteriores aparentando una preparación parcial válida. La prueba de la primera fuente sigue cubriendo el rechazo temprano.

El preflight no promueve los perfiles a diccionarios ni habilita la segmentación automática. Los hashes de frecuencia continúan siendo evidencia estadística privada; `processLanguageDocument` no los consume como límites de palabra.

No acredita que los perfiles constituyan segmentación gold ni que las fronteras de palabra tengan validación lingüística independiente.

## DATA-177 — reintento live sobre el entrenador con preflight conjunto — 2026-12-03

Este commit vuelve a activar el paso `[live-ud-word-segmentation]` después de corregir las puertas documentales de CI y añadir la prevalidación atómica de las cinco fuentes. La ejecución debe usar un grupo de concurrencia propio del SHA del commit y una carpeta privada independiente en `RUNNER_TEMP`. El criterio de aceptación no cambia: cinco fuentes verificadas, cuatro bases lingüísticas, cero discrepancias `# text`/FORM, hashes recomputados y ningún dato en Git ni artefactos públicos. Un workflow `success` será requisito antes de contar perfiles como preparados.


## DATA-177 — tratamiento trazable de CoNLL-U FORM no disponible — 2026-12-03

La ejecución real encontró filas de palabra sintáctica cuyo campo `FORM` contiene `_`. Según el formato CoNLL-U, ese marcador significa que la forma superficial no está disponible; no es una palabra literal ni debe contaminar el vocabulario. El lector ahora cuenta esas filas por separado, conserva el número de tokens sintácticos y las excluye del perfil hash-only. Nunca genera una palabra a partir del marcador.

La puerta de calidad permanece estricta: el texto `# text` debe reconstruirse exactamente usando las formas superficiales disponibles y `SpaceAfter=No`. Si el marcador oculta texto necesario, la reconstrucción falla y el preflight bloquea las cinco fuentes antes de escribir perfiles. El resumen y cada perfil informan `unavailableFormTokenCount` para que la omisión no quede invisible.

La regresión de lector cubre tanto una forma ausente compatible con la reconstrucción como una reconstrucción imposible. La prueba integrada de perfiles introduce una fila `FORM = _` en japonés y exige que su conteo se conserve sin almacenar texto ni formas literales.

Este cambio no rebaja la licencia, la privacidad, el criterio train-only, la exigencia SHA-256 ni la prohibición de integrar automáticamente estos perfiles en el segmentador. El nuevo workflow live debe volver a confirmar las cinco fuentes, reconstrucción exacta y hashes de salida antes de contar la adquisición como preparada.


### Diagnóstico de reconstrucción sin revelar corpus — DATA-177

Cuando un archivo no reconstruye exactamente sus comentarios `# text`, el preflight identifica la fuente, el número de sentencias discrepantes, el total de filas con `FORM` no disponible y el SHA-256 truncado del primer `sent_id` discrepante. No imprime `# text`, formas de tokens, IDs originales ni fragmentos de corpus. La discrepancia sigue bloqueando la generación de todos los perfiles; el diagnóstico no la convierte en una advertencia aceptable.


### Reconstrucción de texto con rangos multiword

El lector separa dos secuencias que CoNLL-U no permite confundir: las filas de ID entero conservan las palabras sintácticas para el perfil de segmentación; las filas de rango (por ejemplo, `1-2`) representan el token superficial que aparece en `# text`. Para reconstruir el texto se utiliza la fila de rango y se excluyen de esa secuencia sus palabras internas; para entrenar el perfil se conservan las filas enteras. `SpaceAfter=No` se aplica a la secuencia superficial, no se infiere a partir de las partes internas de un multiword token.

El preflight también valida que los rangos no se solapen y que todos los IDs comprendidos tengan su fila de palabra. Informa por separado las formas no disponibles en palabras sintácticas y en tokens superficiales. La reconstrucción exacta de `# text` sigue siendo obligatoria antes de generar cualquier perfil.


Aclaración del marcador `_`: la especificación CoNLL-U lo reserva como valor no especificado, aunque reconoce que un guion bajo literal en `FORM` puede ser ambiguo y depende de la aplicación. El lector no lo introduce como palabra por defecto; solo admite la oración si la secuencia superficial alternativa reconstruye exactamente `# text`. Si un guion bajo literal fuera necesario para reconstruirla, el perfil queda bloqueado en lugar de adivinar.


### Resolución verificable de FORM guion bajo ambiguo — DATA-177

El lector no interpreta globalmente `FORM = _` como ausente ni como carácter literal. Para cada oración evalúa ambas posibilidades contra el comentario `# text`, respetando el orden superficial y `SpaceAfter=No`. Solo acepta una reconstrucción única y exacta. Si el guion bajo no está presente en el texto, la fila puede omitirse como forma no disponible; si aparece literalmente y esa es la única lectura exacta, se conserva como forma superficial; si hay más de una lectura válida o ninguna, la oración queda bloqueada. El número de alternativas simultáneas tiene un límite fijo de 256 estados por oración para evitar consumo no acotado.

Los perfiles y el resumen distinguen formas no disponibles, formas superficiales no disponibles y guiones bajos literales seleccionados. Esta resolución no infiere ni inventa contenido: `# text` es el único criterio de desambiguación y la reconstrucción exacta sigue siendo obligatoria.


## Persistir el corpus UD y los perfiles en Windows del propietario

La adquisición de CI es temporal. Para conservar los cinco archivos CoNLL-U `train` y los cinco perfiles hash-only en el equipo del propietario, usar Node.js 22.13.0 o superior y ejecutar desde la raíz del repositorio en PowerShell:

```powershell
npm --prefix .\1 run prepare:ud-word-segmentation-profiles -- --input-dir="D:\MotorLiterario-Corpus\ud-word-segmentation\source" --output-dir="D:\MotorLiterario-Corpus\ud-word-segmentation\profiles"
```

El comando descarga únicamente las cinco particiones `train` fijadas por commit, valida sus SHA-256, prevalida todas las fuentes y después guarda los perfiles privados. Mantiene el corpus bruto fuera del repositorio y no consume `dev` ni `test`. El script rechaza destinos físicos inseguros; no cambies las carpetas por rutas versionadas. Si la salida no indica `prepared-and-trained`, no usar los perfiles.

Los cinco treebanks declaran CC BY-SA 4.0. La copia local y el perfil quedan para uso privado del proyecto; antes de distribuir cualquier perfil derivado se requiere una revisión separada de atribución, ShareAlike y derechos del texto subyacente. Ninguno de estos perfiles se integra automáticamente a RUNTIME-30.

Después de la ejecución local, conserva el manifiesto/lock y los hashes devueltos junto al expediente privado. No adjuntes los `.conllu`, perfiles, manifiestos privados ni texto de origen a GitHub ni a issues públicos.


## Resultado live DATA-177 — workflow #47251882792 — 2026-12-04

**Commit probado:** `550df809ec573ae57f63cbc34c5831cb9b0a4367`  
**Workflow:** [Area 1 runtime and corpus preparation #47251882792](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47251882792)  
**Resultado de la tarea UD live:** `success` — adquisición `acquired`, preparación `prepared-and-trained`.  
**QA de Área 1 en la misma ejecución:** type-check/build correctos; **2.210/2.210 pruebas PASS**, 0 fallos; auditoría de los 30 paquetes propios y verificación de muestras aprobadas.  
**RUNTIME-30 Node.js 26:** Windows y Ubuntu terminaron success. El job de macOS permanecía pendiente al registrar esta evidencia; no se usa la ejecución de UD para afirmar paridad completa de hosts.

### Volumen procesado

| Variante | Oraciones train | Palabras sintácticas | Tokens léxicos usados | Hashes únicos |
|---|---:|---:|---:|---:|
| zh-Hant — chino tradicional | 3.997 | 98.614 | 82.061 | 16.786 |
| zh-Hans — chino simplificado | 3.997 | 98.614 | 82.061 | 16.706 |
| ja-JP — japonés | 7.050 | 168.333 | 146.279 | 19.576 |
| vi-VN — vietnamita | 1.400 | 20.215 | 17.028 | 3.280 |
| th-TH — tailandés | 2.902 | 62.011 | 60.639 | 5.429 |
| **Total** | **19.346** | **447.787** | **388.068** | **61.777** |

Las dos variantes chinas son dos representaciones del mismo grupo de treebank, una convertida desde la otra; sus 7.994 oraciones no deben interpretarse como 7.994 ejemplos independientes.

### Integridad por fuente

| Variante | SHA-256 del archivo train | SHA-256 del perfil hash-only |
|---|---|---|
| zh-Hant | `e49c17c615b3492073825a5c2abcd68b5087d58686db0f314553ba103d3c65e9` | `924b37b319a9cc4d28161e0937da70a56cf7b9bf9fb97f15b46b6f5e643737ec` |
| zh-Hans | `afa9d230acde5173c779d9a1b270a1da0c2174df47fbc74151c4c9958d113d02` | `5705bb8892251938eab5b50a688de89b413ea4994fd6283b5f837c726e804043` |
| ja-JP | `99f67fd88257e7cfe81d81c4b8ee98aff85fc22bb525d907475a2856c8cfa9f3` | `8e109e3822ab7ef74cd18ad5b19867cf942353df836315fe9664e2e331fb9275` |
| vi-VN | `1df180722db99b724f7368aca50597133bee28606de3394cd8d12a57da89978d` | `a2e716c265de1175a9e09f6c2a8dc8dc7c1547248f11622cc8004217fe32a9b5` |
| th-TH | `e0d7d4aef175e4c1427585d66425dfc5ec60114b47b42a2aa0f3b9b17a82382e` | `14d0878e2a2b852ecf9be3de4ffeeb5682702326ad8ace8d6f773bf24b7e50a9` |

El workflow recalculó independientemente cada digest de perfil y los cinco coincidieron (`hashVerified=true`). En las cinco fuentes, `reconstructionMismatchCount=0`; todas las oraciones `train` reconstruyeron exactamente `# text`. Los contadores agregados fueron: `unavailableFormTokenCount=0`, `unavailableSurfaceFormTokenCount=0` y `literalUnderscoreTokenCount=2` (ambos casos japoneses, resueltos de forma única contra `# text`).

### Retención y límites

- `runnerTemporaryStorageOnly=true`; los archivos CoNLL-U, locks y perfiles estuvieron bajo `RUNNER_TEMP`.
- `storedInRepository=false`, `uploadedAsArtifact=false`; no se publicaron corpus ni perfiles.
- No se descargaron particiones `dev` ni `test`.
- `rawTokenFormsStored=false` y `rawSentenceTextStored=false`.
- `publicDistributionApproved=false` y `runtimeIntegrationComplete=false`.

Esta ejecución acredita adquisición y preparación estadística privada para cinco variantes y cuatro bases lingüísticas; no acredita segmentación gold ni aprobación nativa. Tampoco conecta estos perfiles con `processLanguageDocument`: para ello sigue siendo necesario un paso separado de evaluación lingüística y adaptación con reglas/lexicones revisados. Los perfiles deben persistirse en el equipo del propietario mediante el comando PowerShell de la sección anterior; CI no deja una copia local persistente.


## DATA-178 — normalización reproducible de perfiles UD con Unicode propio — 2026-12-03 BRT

Los perfiles anteriores `1.0.0` normalizaban token forms con NFC y `toLowerCase()` del runtime de Node. Para evitar que la versión Unicode del host cambie las claves entre equipos, el entrenador ahora importa `foldUnicodeCase` y `UNICODE_CASE_FOLD_DATA_VERSION` desde el build del proyecto. Usa las tablas propias Unicode 18.0.0 (NFC + Full Case Folding C/F, y overrides Turkic T para tr/az).

El formato se incrementa a `hashed-ud-word-segmentation-frequency-profile/1.1.0` y el dominio SHA-256 a `ud-word-token-v2-unicode-18.0.0`. **Los perfiles 1.0.0 y 1.1.0 son incompatibles y sus hashes no deben mezclarse.** Los perfiles anteriores siguen siendo evidencia histórica de adquisición; deben regenerarse antes de cualquier consumidor que exija normalización determinista.

La prueba nueva cubre `Straße → strasse`, `ẞ → ss`, equivalencia NFC/descompuesta y contracción de espacios internos vietnamitas. Los comandos `prepare:ud-word-segmentation-profiles` y `verify:ud-word-segmentation-profiles` compilan antes de ejecutar, ya que el entrenador consume la implementación Unicode compilada del propio proyecto.

Este ajuste no activa integración automática en RUNTIME-30. Mantiene perfiles privados/hash-only. La reejecución live y la verificación de los cinco hashes del esquema 1.1.0 se registran a continuación.


## DATA-178 — reentrenamiento live Unicode 18.0.0 verificado — 2026-12-04

**Commit:** `83c0609445d3b76f589a8ac8e992cc721df4dadc`  
**Workflow:** [Area 1 runtime and corpus preparation #47252750307](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47252750307)  
**Resultado del job principal:** success. Type-check/build y auditoría de normalización sin API del host correctos; suite Área 1 **2.211/2.211 PASS**, 0 fallos; auditoría de paquetes propios y muestras correctas. Node.js 26: Windows y Ubuntu success. macOS seguía en cola al registrar esta actualización; no se declara aún matriz de tres plataformas para este commit.

### Esquema 1.1.0 y perfiles nuevos

El ensayo live importó de nuevo las cinco particiones `train` fijadas y emitió cinco perfiles `hashed-ud-word-segmentation-frequency-profile/1.1.0`. Cada modelo declara `unicodeVersion=18.0.0`, `hashDomainSeparator=ud-word-token-v2-unicode-18.0.0` y Full Case Folding C/F; aplica overrides Turkic solo a tr/az.

| Variante | Oraciones | Tokens léxicos | Hashes únicos | SHA-256 del perfil 1.1.0 |
|---|---:|---:|---:|---|
| zh-Hant | 3.997 | 82.061 | 16.786 | `f1e0e9715119b8c4c143549ca0d98e01e102d4ff1984d6ba7c5f4c3c887960cb` |
| zh-Hans | 3.997 | 82.061 | 16.706 | `7b482d43290c04ccde89e308e49c5223a2d2ffa8201be3b4fb1eb5242f4bb4f2` |
| ja-JP | 7.050 | 146.279 | 19.576 | `b2a940850f546a2b8b325dddba3ec3bd8745b2d64366da873aa4dc77569b5c02` |
| vi-VN | 1.400 | 17.028 | 3.280 | `eeb1aa24615d8267884db3385be9c40266a04138b72f945b2a6e494d0838429d` |
| th-TH | 2.902 | 60.639 | 5.429 | `6c4ad84c66754a91a2ba698b2b6c5a98fe7e499650a11015b92617098d219d76` |
| **Total** | **19.346** | **388.068** | **61.777** | **5/5 verificados** |

El workflow recalculó cada digest a partir del modelo serializado y confirmó cinco coincidencias `hashVerified=true`. En todas las fuentes hubo cero discrepancias de reconstrucción, cero formas ausentes en palabras/superficie y dos guiones bajos japoneses literales resueltos unívocamente frente a `# text`. No se escribieron texto de oración ni formas literales en los perfiles.

Los hashes de perfiles `1.0.0` de la sección DATA-177 quedan **históricos y obsoletos** para el entrenador actual. El hash de los archivos de entrada `train` no cambió; lo que cambió fue la normalización determinista y el dominio de hash del perfil.

Retención: `RUNNER_TEMP` exclusivamente; los archivos fuente y perfiles no se guardaron en Git ni como artifacts. La marca de integración de runtime permanece `false` y la distribución pública permanece `false`. Antes de consumir los perfiles, el propietario aún debe ejecutar el comando local privado de la sección inicial; los perfiles del runner no son una copia persistente en su PC.


### Lanzador único Windows con DATA-178

Para adquirir/persistir Tatoeba y las cinco particiones UD en una misma ejecución del propietario, usar el lanzador de [DATA-153](DATA_153_WINDOWS_PRIVATE_CORPUS_LAUNCHER.md) con `-IncludeUdWordSegmentation`. Ejemplo para una raíz privada externa:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -IncludeUdWordSegmentation -OutputRoot "D:\MotorLiterario-Corpus"
```

Cuando Tatoeba ya está completo y auditado en esa raíz, añadir `-ReuseExistingTatoeba` para evitar una nueva descarga. Los perfiles se crean en `<OutputRoot>\ud-word-segmentation\<UTC-run>\profiles\` y las fuentes train/lock en el subdirectorio `source\`. Cada ejecución tiene una carpeta fechada que evita sobrescribir adquisiciones previas. La opción es real y descarga cinco archivos train; no es parte de `-DryRun`.

### Ejecución sin consola — iniciador de doble clic

En Windows, abra la carpeta `1` y ejecute `ADQUIRIR_30_IDIOMAS.bat`. El iniciador guarda Tatoeba + UD en `%USERPROFILE%\MotorLiterario-Corpus`, separado del repositorio. No requiere editar código ni escribir el comando PowerShell. Requiere Node.js 22.13.0 o superior e Internet. Si la adquisición UD falla después de Tatoeba, conserve la carpeta de salida y revise el mensaje; el lanzador no borra el corpus ya validado.


## Activación paralela real — 4 de diciembre de 2026

Se solicita una nueva ejecución de adquisición UD y descubrimiento Common Voice en paralelo al lote ampliado Tatoeba de 30 idiomas:

- Mensaje de commit: `[live-ud-word-segmentation]` y `[live-cv-catalog]`.
- UD descarga solo los cinco archivos `train` fijados para `zh-Hant`, `zh-Hans`, `ja-JP`, `vi-VN` y `th-TH`; vuelve a validar SHA-256 y reconstrucción de todas las sentencias. `dev` y `test` quedan fuera.
- Common Voice v27 devuelve coincidencias exactas por idioma y candidatos regionales, sin descargar archivos. La salida se registra como metadatos de catálogo y nunca como documentos ya adquiridos.
- Los perfiles UD son privados y hash-only, sin formas literales ni oraciones; no se suben como artefactos y permanecen sin aprobación de distribución pública/integración runtime.

No cambiar el estado de adquisición hasta comprobar el workflow disparado por este commit y leer sus resultados reales.

## DATA-181 — resultado real de adquisición UD y descubrimiento Common Voice — 4 de diciembre de 2026

**Ejecución:** [Área 1 #47257786377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257786377)  
**Job de adquisición/descubrimiento:** 144789373946 — terminó success. El workflow completo seguía esperando el runner macOS Node.js 26 al registrar este informe; los jobs Node.js 26 Windows y Ubuntu y el job principal de adquisición concluyeron correctamente.  
**Pruebas de importación Common Voice:** [#47257786407](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257786407) — success, 46 + 9 pruebas, cero fallos.

### Universal Dependencies — adquisición real completada

Se descargaron cinco fuentes fijadas (solo particiones train, licencia declarada CC BY-SA 4.0), se verificaron los SHA-256 de los archivos y se generaron cinco perfiles hash-only:

| Variante | Sentencias | Tokens léxicos | Tokens únicos |
|---|---:|---:|---:|
| zh-Hant | 3.997 | 82.061 | 16.786 |
| zh-Hans | 3.997 | 82.061 | 16.706 |
| ja-JP | 7.050 | 146.279 | 19.576 |
| vi-VN | 1.400 | 17.028 | 3.280 |
| th-TH | 2.902 | 60.639 | 5.429 |
| **Total** | **19.346** | **388.068** | **61.777** |

- Fuentes: 5; idiomas base: 4 (zh, ja, vi, th); variantes exactas: 5.
- Reconstrucciones inexactas de sentencias: 0/5 perfiles.
- Formas de tokens no disponibles: 0; formas de superficie no disponibles: 0.
- Hash SHA-256 de los cinco perfiles recalculado de forma independiente: 5/5 coinciden.
- Dos tokens contienen guion bajo literal en el conteo diagnóstico (Japanese GSD); no generaron discrepancias de reconstrucción.
- rawTokenFormsStored=false, rawSentenceTextStored=false; publicDistributionApproved=false y runtimeIntegrationComplete=false.
- dev y test no fueron descargados. Los perfiles y fuentes solo existieron en RUNNER_TEMP; no se subieron artefactos ni se guardaron en Git.

Los perfiles son estadísticas privadas derivadas de anotaciones UD; no son diccionarios revisados, segmentación gold, ni una aprobación para cambiar el runtime. El par chino usa dos treebanks relacionados (el simplificado es una conversión del GSD tradicional), por lo que no deben contarse como corpus independientes.

Hashes de perfiles calculados y verificados:
- zh-Hant: f1e0e9715119b8c4c143549ca0d98e01e102d4ff1984d6ba7c5f4c3c887960cb
- zh-Hans: 7b482d43290c04ccde89e308e49c5223a2d2ffa8201be3b4fb1eb5242f4bb4f2
- ja-JP: b2a940850f546a2b8b325dddba3ec3bd8745b2d64366da873aa4dc77569b5c02
- vi-VN: eeb1aa24615d8267884db3385be9c40266a04138b72f945b2a6e494d0838429d
- th-TH: 6c4ad84c66754a91a2ba698b2b6c5a98fe7e499650a11015b92617098d219d76

### Common Voice v27 — descubrimiento real del catálogo

La consulta del catálogo público obtuvo 410 entradas (410 leídas) y 27 coincidencias exactas para 30 idiomas objetivo. Los idiomas base exactos encontrados fueron:

ar, bn, cs, da, de, el, en, es, fa, fr, he, hi, id, it, ja, ko, nl, pl, pt, ro, ru, ta, th, tr, uk, ur, vi.

Quedaron sin coincidencia exacta base no, sv y zh. Se detectaron cuatro candidatos regionales que requieren evaluación antes de usarse: sv-SE, zh-CN, zh-HK y zh-TW.

**Límite:** status=discovery-only y archiveDownloaded=false. No se descargaron paquetes, archivos de audio ni transcripciones; los 27 paquetes son coincidencias de catálogo, no importaciones ni documentos adquiridos. La prueba separada de importadores valida la cadena de importación sobre fixtures y CLI, pero no sustituye una recepción real de los archivos train.tsv.

### Próximos pasos

1. Conseguir y auditar paquetes Common Voice con licencia/dataset ID exactos, empezando por las coincidencias y manteniendo separados los candidatos regionales.
2. Revisar derechos y requisitos CC BY-SA antes de distribuir perfiles UD derivados.
3. Diseñar evaluación held-out independiente de UD para cada variante, sin consumir dev/test durante entrenamiento.
4. No conectar perfiles hash-only al runtime ni cambiar estados de léxicos hasta obtener material literal permitido, revisión lingüística nativa y pruebas por variante.

---

## Estado actual — desactivado por la política de corpus externo (2026-12-03)

**Este protocolo está archivado y no autoriza una nueva adquisición.** Las fuentes descritas aquí usan CC BY-SA 4.0; esa licencia no satisface la regla actual del proyecto, que limita el corpus externo a material CC0 1.0 o de dominio público verificable y, en todos los casos, solo para pruebas funcionales en memoria.

La adquisición UD real, el entrenamiento de perfiles a partir de esos archivos, el reintento Windows y su disparador live quedan desactivados como entradas ejecutables. Los archivos descargados en ejecuciones anteriores no se consideran corpus autorizado para el flujo actual y no deben reutilizarse, copiarse ni contarse como cobertura vigente.

La ficha y su catálogo se conservan únicamente como registro histórico y como material de pruebas unitarias sintéticas. No deben utilizarse para justificar una descarga, un entrenamiento ni una integración de segmentación en RUNTIME-30.

Para la vía vigente, consultar [EXTERNAL_TEST_CORPUS_POLICY.md](EXTERNAL_TEST_CORPUS_POLICY.md) y ejecutar [ADQUIRIR_30_IDIOMAS.bat](../ADQUIRIR_30_IDIOMAS.bat), que usa solo el adaptador CC0 de pruebas y no persiste texto crudo.
