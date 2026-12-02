# Autorización acotada para corpus externos de entrenamiento

**Fecha:** 2026-12-02  
**Área responsable:** 1 — Datos lingüísticos e ingesta  
**Rama:** main  
**Autoridad:** autorización expresa del propietario del proyecto en conversación  
**Estado:** AUTORIZADO CON CONTROLES  
**Prevalencia:** esta adenda modifica únicamente el tratamiento de corpus de entrenamiento; no autoriza software de terceros.

## 1. Alcance de la autorización

El propietario autoriza utilizar corpus lingüísticos externos para acelerar la preparación y el entrenamiento del modelo multilingüe de los 30 idiomas. La autorización comprende textos y, cuando su licencia individual lo permita, transcripciones o recursos de voz. Cada fuente debe tener una licencia identificable que permita el uso concreto previsto, incluida la minería y el entrenamiento de modelos cuando corresponda.

La autorización **no** permite:
- copiar, adaptar, incorporar ni distribuir código fuente de terceros;
- añadir bibliotecas, frameworks, SDK, modelos preentrenados, pesos, motores o dependencias funcionales ajenas;
- delegar el funcionamiento del producto a APIs, servicios o modelos externos;
- incorporar textos de licencia desconocida, con problemas de derechos o sin autorización suficiente;
- tratar contenido de entrenamiento externo como contenido creado originalmente por el equipo;
- presentar automáticamente los datos descargados como correctos, revisados por hablantes nativos, gold o representativos.

El código, los importadores, validadores, formatos de almacenamiento y herramientas internas seguirán siendo desarrollo propio. Una fuente externa de datos no convierte el código del proyecto en código de terceros, pero sí debe declararse la procedencia externa de los datos y del entrenamiento.

## 2. Fuente inicial: Tatoeba

Se habilita la adquisición de oraciones mediante la API oficial estable de Tatoeba:
- API: https://api.tatoeba.org/v1/sentences
- Documentación técnica: https://api.tatoeba.org/
- Descargas y licencias: https://tatoeba.org/en/downloads
- Licencias admitidas por el importador inicial: CC0 1.0 y CC BY 2.0 FR.
- Licencia PROBLEM: excluida.
- Filtros obligatorios: oraciones aprobadas, con propietario identificado y sin traducciones incluidas en la descarga inicial.
- Audio: excluido de este importador. Cada grabación posee licencia individual y requiere comprobación separada.

CC BY 2.0 FR exige conservar atribución suficiente. El importador conserva nombre de usuario, identificador de oración, URL de origen y URL de licencia. CC0 también conserva procedencia como buena práctica. No se elimina ni sustituye la atribución al normalizar el formato.

## 3. Fuentes posteriores

Mozilla Common Voice puede evaluarse como fuente CC0 para tareas de voz y reconocimiento, usando únicamente la versión, idioma y archivos cuyos términos y condiciones se verifiquen en el momento de la descarga. Una transcripción de voz no equivale automáticamente a corpus amplio de prosa ni a una anotación gold.

FLORES-200 se reserva, en su caso, para evaluación separada y nunca se mezcla con los datos de entrenamiento. Las fuentes con cláusulas no comerciales, no derivadas, licencia desconocida o condiciones incompatibles quedan excluidas hasta una autorización y revisión específicas.

## 4. Trazabilidad obligatoria

Cada registro incorporado debe conservar:
1. Identificador original y fuente exacta.
2. Idioma y código lingüístico de origen.
3. Texto original sin alteraciones silenciosas.
4. Licencia exacta y enlace a sus términos.
5. Autor o propietario de la oración, cuando exista.
6. Enlace de atribución y fecha de captura.
7. SHA-256 del texto original.
8. Finalidad explícita: entrenamiento.
9. Resultado de filtros de calidad y privacidad.
10. Versión del importador y parámetros de adquisición en el resumen del lote.

No se inventarán titulares, autorizaciones, fechas de revisión ni referencias jurídicas. El importador aplicará filtros automáticos de exclusión para contenido con patrones evidentes de contacto personal, pero esos filtros no equivalen a una auditoría completa de privacidad.

## 5. Separación y seguridad de datos

Los corpus descargados se guardan en data/external-corpus/acquired/, directorio ignorado por Git. No se publican textos de terceros en commits del repositorio. El repositorio conserva el importador, el registro de fuentes, las pruebas y la documentación, no las copias de los corpus.

El conjunto inicial se marca exclusivamente para entrenamiento. No se crean particiones validation/test con estos mismos registros. Los conjuntos de evaluación deben permanecer separados para evitar contaminación de métricas.

## 6. Integración y métricas

La adquisición externa no incrementa automáticamente DATA-30, RUNTIME-30, COMPRENSIÓN-30 ni los contadores de corpus propio. Los registros externos tienen una categoría de procedencia separada. Tampoco se cuentan como borradores originales del proyecto.

Antes de usarse para liberar un modelo se debe:
- ejecutar deduplicación adicional y detección de contaminación;
- revisar distribución por idioma, variante, longitud, género y fecha;
- verificar atribución y licencias de cada lote;
- medir la presencia de datos personales y contenido no apto;
- definir y registrar la mezcla de datos propios y externos;
- documentar los límites de calidad y las tareas para las que el corpus sí sirve.

La adquisición no demuestra por sí sola que el modelo haya sido entrenado, que sea preciso ni que cubra correctamente los 30 idiomas.

## 7. Regla final

**Se autoriza el corpus externo como dato de entrenamiento, no como código ni como motor del producto.** El software de adquisición y tratamiento se implementa en el repositorio con código propio y sin añadir dependencias de runtime. Los datos externos se atribuyen, separan, verifican y describen honestamente.
