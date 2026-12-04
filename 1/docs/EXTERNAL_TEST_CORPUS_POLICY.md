# Política obligatoria de corpus externo para pruebas — RUNTIME-30

**Alcance de este documento:** política operativa del adaptador Tatoeba CC0 de pruebas, no política global de permisos. La autorización permanente del propietario está en [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y es obligatoria para todo el proyecto. Desde el 2 de diciembre de 2026 el propietario autorizó corpus externos reales para adquisición, auditoría, preparación, entrenamiento lingüístico, evaluación y pruebas de los 30 idiomas, siempre conforme a la licencia de cada fuente. Esta autorización no incluye código fuente, software, bibliotecas, runtimes, pesos ni servicios funcionales de terceros.

## 1. Autorización y finalidad de este adaptador

El ejecutor descrito aquí tiene un alcance deliberadamente más estrecho: las muestras que obtiene se usan **exclusivamente para pruebas funcionales y de regresión** del runtime multilingüe, se procesan en memoria y no se entrenan. Esa restricción pertenece a `acquire-cc0-test-corpus.mjs`; **no restringe el permiso general del propietario para entrenar con otros corpus externos autorizados**.

Cada fuente externa debe superar las verificaciones de licencia y alcance de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y su registro. Cuando una fuente concreta tenga licencia dudosa, se bloquea esa fuente y se continúa con las demás compatibles.

## 2. Licencias admitidas y excluidas

### Permitido por el propietario a nivel de proyecto

- CC0 1.0 y dominio público verificable para adquisición, entrenamiento, evaluación y pruebas.
- CC BY para esos usos, siempre que se preserve la atribución y se cumplan las condiciones de la versión exacta.
- Otras licencias solo cuando una revisión documentada establezca que permiten el uso lingüístico previsto y el tratamiento/distribución de los derivados.

### Admitido en el adaptador automatizado de pruebas descrito en esta página

- **CC0 1.0**, cuando la API oficial del origen declara exactamente CC0 1.0 para la oración original.
- Material de dominio público solo cuando exista evidencia verificable y específica del recurso, incluyendo procedencia, autor/fecha cuando estén disponibles, fundamento de dominio público y jurisdicción relevante. Este segundo tipo requiere una fuente y un adaptador documentados antes de activarse; no se presume a partir de la antigüedad, disponibilidad gratuita o ausencia de aviso legal.

### Excluido o bloqueado en este adaptador CC0 de pruebas

- CC BY 2.0 FR y cualquier otra licencia CC BY **no entran en este adaptador de pruebas CC0**. Su uso para entrenamiento puede autorizarse por la política global si se conserva atribución y se comprueban las condiciones exactas.
- CC BY-SA, incluido CC BY-SA 4.0.
- CC BY-NC, CC BY-ND, GPL, licencias de bases de datos o cualquier otra licencia que no cumpla el criterio de dominio público/CC0 definido aquí.
- PROBLEM, desconocida, no verificada, ausente, contradictoria o una etiqueta genérica que no describa el derecho de cada elemento.
- Material descargado de una página solo porque sea visible, gratuito o indexable.

**Regla técnica actual:** el descargador de pruebas acepta únicamente el valor exacto CC0 1.0. No tiene una opción que permita ampliar la lista durante la ejecución. Las demás categorías requieren una revisión y un cambio de código documentados.

## 3. Tatoeba: alcance exacto de esta integración

La fuente activa para pruebas escritas es la API oficial de Tatoeba. El flujo:

1. Envía el filtro license=CC0 1.0 y origin=original en cada consulta.
2. Comprueba otra vez que cada resultado recibido declara exactamente CC0 1.0.
3. Si la API incluye el campo base, exige que sea 0; valores mayores que cero representan traducciones y se rechazan. La consulta también exige origin=original.
4. Solicita showtrans=none y no descarga audio.
5. Descarta elementos no aprobados, huérfanos, con idioma incorrecto, texto inválido, duplicados o patrones evidentes de correo, URL o teléfono.
6. Envía cada texto, en memoria, a processLanguageDocument para comprobar aceptación del documento y reconstrucción exacta del contenido.
7. Conserva solo la URL de origen, la consulta API, fecha de captura, idioma, licencia y SHA-256 en el manifiesto; nunca persiste el texto ni necesita guardar el nombre del colaborador.

Tatoeba diferencia las oraciones originales de las traducciones: la indicación CC0 no debe extrapolarse a traducciones ni a audio. Por eso esta integración no solicita ninguno de esos materiales. La licencia CC0 tampoco elimina automáticamente derechos de privacidad, imagen, publicidad u otros derechos que puedan afectar a una persona; los filtros automáticos de contacto son preventivos, no una garantía de revisión legal o humana.

Referencias oficiales: https://tatoeba.org/en/terms_of_use, https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus, https://api.tatoeba.org/ y el filtro API de oraciones originales (origin=original).
Referencia CC0: https://creativecommons.org/publicdomain/zero/1.0/

### Common Voice Scripted Speech 27.0: importación privada CC0 activa

El propietario autoriza usar Common Voice para adquisición, entrenamiento y evaluación cuando la licencia del paquete exacto sea compatible. La versión Scripted Speech 27.0 fue anunciada como disponible en Mozilla Data Collective el 18 de septiembre de 2026; la documentación oficial indica que los datasets se descargan desde Data Collective y que las colecciones de idioma suelen publicarse bajo CC0. La documentación advierte que un dataset específico puede tener otra licencia, por lo que **no se debe asumir CC0 sin comprobar la ficha del paquete exacto**. En el catálogo local de Área 1 hay 27 paquetes exactos, con release 27.0, locale base y licencia CC0-1.0 verificados.

Los importadores de Área 1 están activos bajo el permiso general:
- `scripts/import-common-voice-transcripts.mjs`: importa un train.tsv local y valida release, license, locale e ID oficial.
- `scripts/import-common-voice-batch.mjs`: importa varios paquetes desde un manifiesto local verificado.
- `scripts/extract-common-voice-train-from-archive.mjs`: extrae únicamente train.tsv del archivo local, omite los archivos de audio y los splits no train, e importa las transcripciones.
- Los registros conservan proveedor, dataset ID/URL, release, locale, nombre y SHA-256 del archivo, licencia CC0-1.0 y hash del texto; no conservan identificadores de hablantes, rutas de clips, audio ni metadatos demográficos.

El texto de entrenamiento se guarda en el área privada excluida de Git, no se sube como artefacto ni se redistribuye. La interfaz oficial puede exigir iniciar sesión o solicitar acceso a paquetes; el operador debe descargar cada paquete directamente de Data Collective y comprobar que su ficha indique CC0-1.0 antes de importarlo. El ejecutor no elimina la restricción de no reidentificar hablantes ni la prohibición de rehost/reshare.

**Cobertura relevante:** el catálogo local cubre los 10 idiomas que no obtuvieron muestras en la primera consulta Tatoeba CC0 (ko, ur, tr, fa, id, vi, el, ro, th y ta). La existencia de un paquete no prueba que haya sido descargado o importado; la cobertura solo se cuenta después de que el importador genere un recibo válido y el auditor/lector confirme sus registros.

Fuentes oficiales: [anuncio de Common Voice 27.0 (18-09-2026)](https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490), [documentación de datasets](https://common-voice.github.io/common-voice-docs/en/datasets/), [derechos y licencia CC0](https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/) y [Mozilla Data Collective](https://mozilladatacollective.com/datasets?q=Common+Voice).

## 4. Separación obligatoria de usos de este adaptador

La tabla siguiente describe solo los archivos recuperados por `acquire-cc0-test-corpus.mjs`. No limita los demás pipelines de datos externos que estén adaptados y autorizados conforme a [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).

| Uso | ¿Permitido? | Regla |
|---|---:|---|
| Prueba de lectura UTF-8 y reconstrucción | Sí | Procesamiento temporal en memoria |
| Prueba de runtime con texto multilingüe real | Sí | Informe solo con métricas, sin frases |
| Prueba de regresión reproducible | Sí | Mantener fixture mínimo bajo licencia comprobada o crear un fixture propio |
| Entrenar o ajustar un modelo | **No** | Fuera de esta autorización |
| Crear perfiles n-grama, embeddings o pesos | **No** | Fuera de esta autorización |
| Incorporar frases a data/own-language-packs | **No** | Las bibliotecas propias deben seguir siendo propias |
| Publicar, redistribuir o incluir en una versión | **No** | El corpus de prueba no es contenido del producto |
| Usar frases como ejemplos, prompts o documentación del producto | **No** | No copiar contenido de prueba a documentación |

Los campos usagePurpose, split, notForModelTraining, notForProductContent y notForRedistribution hacen explícita esta separación en cada registro. El manifiesto y el informe no contienen texto crudo.

## 5. Almacenamiento, privacidad y retención

- El texto crudo nunca se escribe en archivos: se conserva solo en memoria mientras se ejecuta la prueba funcional y se descarta al terminar.
- GitHub Actions y Windows/local guardan únicamente manifiesto de procedencia sin texto, hashes y métricas bajo una carpeta privada temporal (RUNNER_TEMP o %TEMP%), fuera del repositorio.
- Las carpetas se crean con permisos restrictivos cuando el sistema operativo lo permite; los archivos usan modo 0600 y las carpetas modo 0700 en sistemas POSIX.
- No imprimir frases en consola, logs, resumen de Actions ni informe.
- No guardar datos externos en src, fixtures, data/own-language-packs, docs ni directorios de distribución.
- El resumen conserva conteos por idioma, estados del runtime, códigos de error no sensibles y hashes de conjuntos de registros. No conserva frases ni archivos de corpus.
- No crear artefactos de Actions que incluyan corpus, transcripciones, perfiles o pesos.

El directorio local temporal contiene solo metadatos e informes; puede eliminarse al terminar la campaña de pruebas. Nunca lo sincronices ni lo añadas a Git.

## 6. Criterios de aceptación de una ejecución

Una ejecución solo se declara complete si se cumplen todos estos puntos:

1. Hay al menos un texto elegible en cada uno de los 30 idiomas objetivo.
2. Cada fila aceptada conserva licencia exacta CC0 1.0; cero filas CC BY, CC BY-SA u otras licencias.
3. El idioma de cada fila coincide con el código registrado para la consulta.
4. No hay errores de adquisición por idioma.
5. Cada registro se procesa por la API pública processLanguageDocument; ningún registro termina rejected o unavailable.
6. Cada documento conserva reconstructionExact === true.
7. El informe confirma trainingExecuted: false, modelArtifactsCreated: false y productContentCreated: false.
8. No se sube texto crudo ni se escribe contenido externo al repositorio.

Si un idioma no ofrece material CC0 suficiente, la ejecución debe informar el hueco y fallar el criterio 30/30. Está prohibido llenar ese hueco con CC BY, CC BY-SA, licencias desconocidas, frases inventadas o material sintético contado como adquisición real.

partial no equivale a complete. Un resultado parcial es evidencia de adquisición limitada, no validación integral de ese idioma.

## 7. Cómo ejecutar

### GitHub Actions

Abrir Actions → RUNTIME-30 — CC0 test corpus → Run workflow. La opción para adquirir material real se solicita expresamente y está activada por defecto. El flujo compila el runtime, adquiere un máximo de 30 oraciones por idioma y prueba cada oración. Solo escribe un resumen agregado en el registro de ejecución.

### Windows

Ejecutar 1/ADQUIRIR_30_IDIOMAS.bat desde una copia completa del repositorio. El iniciador compila el runtime y ejecuta el descargador CC0 con una carpeta privada nueva bajo %TEMP%. No ejecuta el pipeline histórico de entrenamiento ni descarga Universal Dependencies.

### CLI

Desde 1/:

npm run build

node scripts/acquire-cc0-test-corpus.mjs --output-dir=RUTA_PRIVADA --max-per-language=30

La ruta de salida debe estar fuera de los directorios versionados. El proceso se detiene con código distinto de cero si no alcanza 30/30, si detecta errores de runtime o si falla la reconstrucción exacta.

## 8. Tratamiento de ejecuciones y datos históricos

Los resultados históricos de Tatoeba que mezclaron CC0 y CC BY no se reutilizan como corpus válido bajo esta política. En particular, el lote histórico de 115.414 registros no es una ejecución CC0 de pruebas: 49.617 registros estaban marcados CC BY 2.0 FR. Tampoco se vuelven a contar las ejecuciones temporales como datos presentes en el repositorio o en el equipo del propietario.

Los datos Universal Dependencies adquiridos bajo CC BY-SA 4.0 quedan excluidos de esta campaña. Los ejecutores antiguos se bloquearon temporalmente mientras se formalizaba la autorización y se aclaraban las licencias. Tras registrar el permiso permanente en `PROJECT_PERMISSIONS.md`, se reactivaron las CLI de adquisición Tatoeba, preparación privada y entrenamiento estadístico con su auditoría de licencia, procedencia y atribución. El nuevo workflow `.github/workflows/area-1-authorized-corpus-training.yml` usa Tatoeba CC0 y CC BY 2.0 FR por defecto, o CC0 únicamente cuando se selecciona `cc0_only`. Common Voice permanece desactivado hasta conectar su paquete exacto con el adaptador autorizado; Universal Dependencies CC BY-SA, NC, ND y licencias desconocidas siguen bloqueadas hasta revisión específica.

## 9. Registro y cambios de política

Cada nueva fuente debe aportar:
- nombre del proveedor y endpoint oficial;
- identificador y versión exacta del corpus;
- licencia por elemento o paquete, URL de la licencia y evidencia;
- si el contenido es original, traducción, derivado, audio o metadato;
- idioma y variante;
- finalidad functional-testing-only;
- política de privacidad, minimización y retención;
- hash de los archivos adquiridos y reporte de auditoría;
- confirmación automatizada de que no se ejecutó entrenamiento ni se incorporó contenido al producto.

Ningún desarrollador o agente puede ampliar las licencias admitidas editando solo un flag, una variable o el lanzador. Requiere actualizar esta política, el registro de procedencia, el validador, las pruebas y el workflow, además de dejar constancia del cambio.

---
**Decisión del propietario — 2026-12-03/04 (precisión de alcance):** la autorización general para usar corpus lingüísticos externos en entrenamiento y desarrollo fue concedida el 2026-12-02 y está registrada de forma permanente en `PROJECT_PERMISSIONS.md`. La integración que esta página documenta sigue siendo únicamente CC0 para pruebas en memoria. No interpretar sus restricciones locales como prohibición global. El código fuente de terceros sigue fuera de la autorización.


## 10. Reactivación controlada del entrenamiento Tatoeba — 2026-12-04

La autorización permanente del propietario se materializa ahora en una ruta real de adquisición y entrenamiento con Tatoeba:

- `scripts/acquire-tatoeba-corpus.mjs`: descarga texto por los 30 idiomas, solo con licencias registradas CC0 1.0 y CC BY 2.0 FR; los registros CC BY conservan colaborador, URL de origen y aviso de atribución.
- `scripts/prepare-private-external-training-data.mjs`: mantiene corpus, auditoría, manifiesto y lectura verificada en almacenamiento privado fuera de Git.
- `scripts/prepare-and-train-external-corpus-profiles.mjs`: ejecuta auditoría de calidad y entrena perfiles estadísticos de n-gramas de caracteres; **no es un LLM** ni equivale a comprensión semántica.
- `1/ENTRENAR_30_IDIOMAS.bat`: ejecutor local Windows, con 1.000 registros máximos por idioma como primera campaña.
- `.github/workflows/area-1-authorized-corpus-training.yml`: ejecución manual o activada por el marcador `[live-authorized-linguistic-training-30]`, con corpus y modelos solo en `RUNNER_TEMP`, sin subirlos como artefactos.

La primera campaña usa CC0 y CC BY con atribución, porque ambas licencias están en la lista autorizada de Tatoeba y el lector/manifest conserva la procedencia. CC BY-SA no se incluye automáticamente. El informe debe distinguir registros adquiridos, registros aceptados por auditoría, registros usados para entrenamiento y cobertura realmente entrenada por idioma. Tener una muestra no significa que la lengua esté terminada.
