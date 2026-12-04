# Política obligatoria de corpus externo para pruebas — RUNTIME-30

**Estado: ACTIVA desde el 3 de diciembre de 2026.** Esta política tiene prioridad sobre las instrucciones históricas de entrenamiento que aparezcan en documentos o scripts antiguos del Área 1.

## 1. Autorización y finalidad

El propietario del proyecto autorizó el uso de material lingüístico real de Internet **exclusivamente para pruebas funcionales y de regresión** del runtime multilingüe. No es una autorización para entrenar modelos, ajustar parámetros, crear embeddings, construir perfiles de n-gramas, alimentar funciones de producción ni incorporar el material a las bibliotecas lingüísticas propias.

La autorización comprende únicamente recursos cuya licencia y alcance puedan verificarse para el recurso individual. Cuando haya duda, el recurso se excluye y se registra como brecha de cobertura; no se interpreta el silencio como permiso.

## 2. Licencias admitidas y excluidas

### Admitido en el flujo automatizado actual

- **CC0 1.0**, cuando la API oficial del origen declara exactamente CC0 1.0 para la oración original.
- Material de dominio público solo cuando exista evidencia verificable y específica del recurso, incluyendo procedencia, autor/fecha cuando estén disponibles, fundamento de dominio público y jurisdicción relevante. Este segundo tipo requiere una fuente y un adaptador documentados antes de activarse; no se presume a partir de la antigüedad, disponibilidad gratuita o ausencia de aviso legal.

### Excluido

- CC BY 2.0 FR y cualquier otra licencia CC BY.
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

### Common Voice 27.0: fuente CC0 reconocida, pero no conectada a la vía activa

El catálogo de Mozilla Data Collective identifica paquetes Common Voice 27.0 con licencia CC0-1.0 para idiomas concretos. Sin embargo, el importador histórico de Área 1 extrae transcripciones a disco y las etiqueta para entrenamiento; eso no cumple la autorización actual. Por esta razón, los puntos de entrada de importación individual, importación por lote y extracción de archivos Common Voice quedan retirados para adquisición real. Su lógica interna y los fixtures sintéticos siguen disponibles para pruebas unitarias; las opciones `--help` solo informan de la retirada.

**No se debe contar Common Voice como corpus adquirido por RUNTIME-30** hasta que exista un adaptador de pruebas separado que lea exclusivamente la licencia del paquete exacto, procese transcripciones solo en memoria, descarte audio e identificadores de hablante, no conserve el texto y reporte procedencia/hashes/métricas. La disponibilidad de un registro de catálogo CC0 no equivale a que sus archivos hayan sido descargados o probados.

Fuente oficial de distribución y licencia: https://datacollective.mozillafoundation.org/datasets/cmumaster-common-voice
Documentación de Common Voice: https://commonvoice.mozilla.org/en/datasets

## 4. Separación obligatoria de usos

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

Los datos Universal Dependencies adquiridos bajo CC BY-SA 4.0 quedan excluidos de esta campaña. Los antiguos scripts y workflows que preparan model-training-only se consideran legacy de entrenamiento y quedan desactivados como entradas ejecutables: se bloqueó la CLI de adquisición mixta, la preparación externa para entrenamiento, el script PowerShell antiguo, el reintento UD, el workflow de Área 2 y el workflow Windows de lanzamiento antiguo. El preflight legacy de solo lectura permanece disponible para auditoría, no para consumir ni adquirir corpus. No deben ejecutarse para esta finalidad.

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
**Decisión del propietario — 2026-12-03:** material real de Internet autorizado solo para pruebas; admitir material libre de derechos de autor en el sentido documentado aquí; CC0 1.0 es el único filtro activado por la primera integración. Código fuente de terceros, contenido de terceros para producto y entrenamiento externo no quedan autorizados.
