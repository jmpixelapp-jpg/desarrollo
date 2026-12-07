# DATA-30 — Adquisición Tatoeba CC0 y piloto multilingüe de cinco tareas

Fecha: 2026-12-07  
Rama: `work/data30-tatoeba-cc0-multilingual-pilot-20261207`

## Objetivo

Ejecutar en paralelo una fuente CC0 complementaria de frases originales para ampliar la cobertura de idioma base y entrenar un piloto real, separado del piloto narrativo largo ELTeC/MOT/Tamil.

## Fuente y límites de uso

- Exportación oficial exclusiva `sentences_CC0.tar.bz2`.
- Solo frases originales bajo CC0; no se descargan traducciones, audio, nombres de usuarios ni metadatos demográficos.
- Mapeo ISO 639-3 a los 30 idiomas base explícito; no se infieren variantes regionales.
- La importación prepara cinco objetivos: reconocimiento de idioma (etiqueta de origen), reconstrucción de orden de palabras, cloze, continuación y continuación de cláusula dentro de oración.
- Los cuatro últimos son señales débiles derivadas automáticamente; no son análisis expertos, gold, traducción paralela, morfología ni semántica profunda.

## Entrenamiento

El workflow entrena un checkpoint piloto de cinco tareas con los splits de documento train/dev/test. No sustituye al dataset multitarea completo ni se presenta como entrenamiento final 30/97.

## Evidencia que debe conservar CI

- hash SHA-256 del archivo oficial.
- número de frases originales aceptadas, duplicados y rechazados.
- cobertura real por idioma y códigos ISO sin mapear.
- conteos por tarea y split.
- métricas por tarea en dev/test, checkpoint y limitaciones.
- informes sin texto bruto ni identificadores por frase.

## Próximos pasos

1. Completar adquisición y comprobar cobertura real en los 30 idiomas.
2. Añadir fuentes PD/CC0 de textos largos para los idiomas ausentes.
3. Obtener supervisión nativa revisada para morfología, sintaxis, semántica, comprensión y variantes.
4. Integrar los pilotos solo después de comprobar licencias, particiones por documento y métricas independientes.

## Registro de ejecución CI

- Primera ejecución del job paralelo: falló antes de la descarga porque el workflow apuntaba a un archivo de test inexistente (`acquire-tatoeba-cc0-original-sentences.test.mjs`). No se descargó ni entrenó ningún dato en ese intento.
- Corrección: el job ahora ejecuta la suite completa existente de Área 2 (`npm test --prefix 2`), que también valida el importador Tatoeba.
- Nueva ejecución del workflow #47767413620: pruebas de Área 2 en curso; la adquisición y el entrenamiento Tatoeba aún no se consideran completados.

## Endurecimiento de extracción del archivo

- Antes de extraer, el importador inspecciona tanto el listado de nombres como el listado verbose del TAR.
- Solo admite exactamente una entrada, `sentences_CC0.csv`, cuyo tipo sea archivo regular.
- Rechaza symlinks, hardlinks, FIFO, dispositivos, directorios, entradas adicionales y cualquier otro tipo especial.
- Pruebas unitarias específicas cubren archivo regular, symlink, hardlink, FIFO y entradas adicionales.
- El workflow de adquisición se activa también cuando cambia esta batería de seguridad.

## Resultado real de la primera adquisición (CI)

Run #47767761974 completó la descarga y el procesamiento del archivo oficial:
- Archivo: 7,964,404 bytes; SHA-256 `483274b89de5ffde1c82cfbb97ffed41cbd9372effaf2cb12ca57334e41e0537`.
- Filas originales elegibles: 86.963.
- Idiomas base con frases: 20/30.
- Ejemplos derivados generados antes del límite de muestra: 295.329 train, 16.912 dev y 16.409 test.
- Los datos de idiomas ausentes quedaron explícitos; no se infirieron tags regionales.

El entrenamiento falló en el control de entrada del motor (`El archivo de ejemplos debe ser regular, no vacío y menor de 256 MiB`). El artefacto de esa ejecución confirmó la adquisición, pero no contiene checkpoint entrenado. La ejecución se canceló al actualizar la rama; no se declara entrenamiento completado.

## Corrección de rendimiento y reintento

- Se limita la muestra a un máximo determinista de 1.000 frases por idioma base, conservando los idiomas representados y una selección reproducible.
- El manifiesto separa frases elegibles totales de frases seleccionadas para entrenamiento.
- El piloto Tatoeba se reduce a cuatro épocas, embedding 16 y vocabulario máximo 1.024 para acelerar el entrenamiento CPU.
- El resumen CI ya no falla al intentar analizar un archivo JSON vacío cuando el entrenamiento se interrumpe.
- Se añadieron pruebas para el límite por idioma, determinismo y validación del archivo TAR.

## Ajuste adicional de velocidad (revisión 2)

La primera corrección de 1.000 frases por idioma seguía dejando un piloto innecesariamente costoso para el motor CPU actual. Se reduce el piloto de validación a:
- máximo 200 frases deterministas por idioma base representado;
- dos épocas;
- embedding de dimensión 8;
- vocabulario máximo de 256 tokens.

Este ajuste reduce el coste de la primera demostración real de aprendizaje, conserva muestreo por idioma y particiones independientes, y deja explícito que no es el entrenamiento final a escala. Las pruebas comprueban el nuevo límite. Después de medir rendimiento y calidad, se aumentará progresivamente el volumen y tamaño del modelo.

## Auditoría de ejecución previa y cancelación controlada

La ejecución #47768210240 completó la adquisición CC0 y generó los splits, pero el entrenamiento quedó cancelado por una actualización posterior de la rama antes de producir checkpoint. El resumen de esa ejecución registra 20 idiomas base y los siguientes ejemplos: train 4.460 language-recognition, 3.706 syntax, 3.706 cloze, 3.706 generation y 783 context; dev 249/211/211/211/54; test 250/212/212/212/47. No se considera entrenamiento exitoso.

La rama ahora usa 200 frases por idioma, dos épocas, embedding 8 y vocabulario 256. El workflow vuelve a ejecutarse sobre el nuevo commit. La muestra de 200 frases es el piloto de velocidad; la expansión posterior debe aumentar el volumen por idioma después de medir memoria, tiempo y métricas.
## Reanudación coordinada y control de evidencia — 2026-12-07

- La rama conserva el endurecimiento de concurrencia: las actualizaciones posteriores no cancelan jobs costosos (cancel-in-progress: false).
- En la revisión de CI de esta fecha, el run de integración cruzada #47768823109 seguía ejecutando las pruebas del Área 2; la auditoría de corpus QA, pruebas del Área 3 y pruebas reales de integración permanecían pendientes.
- El run #47769006145 del piloto ELTeC/MOT/Tamil figuraba pendiente y aún no exponía jobs consultables; por ello no se atribuyen adquisiciones ni checkpoints a esa ejecución.
- Se solicita una nueva ejecución del workflow de adquisición mediante este cambio documental, incluido en sus rutas de activación. No actualizar la rama durante la ejecución; esperar a que termine y conservar artefactos antes de corregir cualquier fallo.
- La adquisición Tatoeba continúa limitada al export oficial CC0 de frases originales. La política oficial confirma que CC0 no se aplica a traducciones ni audio; la página oficial de descargas publica el archivo y sus idiomas disponibles: https://en.wiki.tatoeba.org/articles/show/cc0-contributions y https://tatoeba.org/en/downloads.
- Próxima validación obligatoria: adquisición, cobertura por idioma, manifiestos/licencias, particiones por documento, checkpoint real, métricas dev/test y comparación con baseline. Si falta alguno, estado NOT_COMPLETED; no inferir entrenamiento por la mera generación de ejemplos.
- Trabajo paralelo mantenido: (1) completar integración de las áreas 1–3, (2) adquirir y evaluar ELTeC/MOT/Tamil, (3) adquirir y evaluar Tatoeba CC0, (4) completar Multilingual Classics CC0, (5) diseñar supervisión específica y evaluaciones separadas para las nueve capacidades. Las señales débiles no se etiquetarán como gold ni como comprensión semántica.
## Verificación de CI y artefactos — actualización 2026-12-07

- La integración narrativa Área 2 → Área 3 (run #47769308840) terminó con éxito. Sus pasos completaron compilación independiente de Área 2 y Área 3, preparación de DATA-101/CJK, adquisición DATA-110, preparación y auditoría de intake, auditoría de calidad del corpus, pruebas de Área 2, auditoría QA de 30 idiomas/97 variantes, pruebas de Área 3 y pruebas reales de integración.
- En el run de integración cruzada #47769308937, la compilación de áreas 1–3 y la interpretación de borradores sintéticos en los 30 idiomas terminaron correctamente; al registrar esta actualización seguían pendientes las suites restantes y la integración final.
- La suite Folder 2 ejecutó 2.874 pruebas con 2.874 aprobadas y 0 fallidas; las pruebas reales Folder 2 → Folder 3 ejecutaron 34 con 34 aprobadas y 0 fallidas. Estos resultados proceden de los logs del job de integración narrativa. No sustituyen la conclusión final del workflow cruzado.
- El piloto ELTeC/MOT/Tamil (#47769308766) seguía en estado pending y aún no exponía jobs. No hay adquisición ni entrenamiento atribuibles a esa ejecución.
- Se inspeccionaron los tres artefactos de la ejecución cancelada #47768688623. Los resúmenes indican NOT_COMPLETED, sin ejemplos ni checkpoint. Sus ceros son valores por defecto del resumen cuando no existe manifiesto (la cancelación ocurrió antes de completar adquisición); no deben interpretarse como prueba de que los corpus externos carezcan de documentos.
- El artefacto Tatoeba confirma explícitamente que no se incluyeron traducciones ni audio y que el piloto no completó. El uso continúa restringido a las frases originales CC0, conforme a la documentación oficial.
- Para Multilingual Classics, la revisión directa del manifiesto fijado encontró 144 libros en 66 locales y 96 registros cuyo locale coincide exactamente con uno de los 97 tags DATA-30; la adquisición aún debe ejecutarse para validar frontmatter, longitud, derechos por libro y particiones. La intersección del manifiesto no es un conteo de documentos adquiridos ni entrenados.
- Próxima puerta de aceptación: completar el workflow de adquisición, inspeccionar manifiestos y splits, verificar conteos por idioma, obtener checkpoint, ejecutar evaluación held-out y registrar métricas. No declarar entrenamiento completado antes de superar todos esos pasos.