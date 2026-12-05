# DATA-194 — entrenamiento estadístico privado con corpus DATA-185 autorizado

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación y pruebas específicas de DATA-194 aprobadas por CI; adquisición y entrenamiento reales ejecutados con éxito en workflow push #47501157455. El workspace real fue efímero y quedó limpiado al terminar.  
**Autorización:** ampliación expresa del propietario del 5 de diciembre de 2026, DATA-159 y catálogo cerrado DATA-185.

## 1. Finalidad y límites

DATA-194 utiliza los cinco recursos externos PD/PD/CC0 con revisión individual que contiene el catálogo data/development-corpus/verified-development-source-catalog.json. La nueva finalidad permitida es entrenar un perfil estadístico privado para desarrollar la adquisición, el diagnóstico ortográfico y el análisis técnico de fuentes de DATA-30.

No se mezclan con los escritos originales humanos propios, los textos asistidos por IA, las anotaciones gold ni los fixtures sintéticos. La cobertura de los materiales externos se registra aparte. La primera tanda solo representa cinco idiomas base y cinco tags base; no acredita ninguna variante regional.

La autorización no se extiende automáticamente a Tatoeba, Common Voice, Wikisource, PleIAs, LitBank, StorySparkQA ni a otras colecciones o fuentes. Cada nueva fuente requiere una entrada revisada, derechos compatibles con el entrenamiento, atribución cuando proceda, versión fijada y pruebas específicas.

## 2. Perfil entrenado

El módulo scripts/train-authorized-development-profile.mjs construye un perfil privado de frecuencias de caracteres Unicode:

- normalización de comparación NFC y minúsculas dependientes del idioma;
- ventanas de 1, 2 y 3 puntos de código Unicode;
- recuento de frecuencias por idioma base;
- sustitución de cada n-grama literal por SHA-256 de orden + NUL + n-grama;
- agregación por idioma, recursos, bytes, SHA-256 de fuente y versión de Node/ICU.

El artefacto derived/character-ngram-profile.json no contiene frases, fragmentos, OCR, texto bruto ni n-gramas literales. Sus claves son hashes y sus valores son frecuencias. Se conserva exclusivamente dentro de 2/.private-development-corpus/, excluido de Git, con modo privado. No se publica como paquete, no entra en runtime ni producto y no se considera un modelo neuronal.

## 3. Filtro de elegibilidad

La adquisición DATA-185 sigue registrando todas las fuentes válidas, aunque su calidad sea mixta. DATA-194 solo entrena con una fuente si cumple simultáneamente:

1. observación completa;
2. cero omisiones;
3. languageFit=consistent;
4. scriptFit=consistent;
5. directionFit=consistent;
6. manifiesto local con permiso explícito training=true;
7. derechos separados revisados: obra y edición en dominio público, transcripción CC0 1.0;
8. bytes UTF-8 y SHA-256 verificados inmediatamente antes del entrenamiento.

Las fuentes que no cumplan se conservan como adquiridas y auditadas, pero se anotan en excludedSources con códigos de causa; no se corrigen ni alteran automáticamente. Una fuente excluida no incrementa el número de idiomas entrenados.

## 4. Ejecución

El entrenamiento se integra en el flujo de adquisición existente:

~~~
npm --prefix 2 run acquire:authorized-development-corpus -- --sources all
~~~

La ejecución descarga las cinco obras fijadas, verifica manifiesto, frontmatter, licencia y derechos, escribe el corpus bruto solo en el workspace privado, ejecuta el observador, aplica el filtro y genera el perfil. El índice privado index.json conserva el SHA-256 del perfil, el número de fuentes/idiomas incluidos y excluidos y las métricas agregadas.

Auditoría posterior sin redescargar ni reentrenar:

~~~
npm --prefix 2 run audit:authorized-development-corpus
~~~

La auditoría vuelve a comprobar cada fuente y el SHA-256 del perfil derivado, liga sus fuentes entrenadas a los hashes de los manifiestos adquiridos y valida la forma de las tablas. Nunca imprime el contenido fuente.

## 5. Validación y límites de conocimiento

Las pruebas de DATA-194 cubren:
- perfil de cinco idiomas con frecuencias no vacías y n-gramas representados únicamente por hashes;
- ausencia de cadenas fuente y extractos en el perfil;
- exclusión de un recurso con escritura/dirección mezclada sin perder su adquisición;
- reauditoría local sin red;
- rechazo de alteración de bytes de fuente o del perfil entrenado;
- permanencia separada de runtime, producto, gold y redistribución.

El entrenamiento no demuestra precisión de identificación de idioma, naturalidad, comprensión sintáctica/semántica, comprensión narrativa ni calidad dialectal. Se entrena con una obra por idioma como baseline de desarrollo; no existe holdout independiente ni validación nativa incorporada. Los idiomas o fuentes no presentes siguen sin modelo. El sistema no puede afirmar cobertura 30/30 o 97/97 por contar fuentes externas.

## 6. Próximos pasos

1. Ejecutar CI DATA-185/DATA-194 y corregir las regresiones que aparezcan.
2. Ejecutar la adquisición real en el entorno privado y registrar cuántas de las cinco fuentes superan el filtro.
3. Investigar las fuentes excluidas —especialmente OCR, citas en otras escrituras y conflictos de metadatos— sin corregirlas automáticamente.
4. Ampliar la cola de fuentes para id, ro y da; solo aprobar recursos después de verificar obra, edición, transcripción, jurisdicción y permiso de entrenamiento.
5. Diseñar evaluación independiente y revisión lingüística humana para evitar confundir un baseline ortográfico con comprensión.
6. Mantener DATA-163 test-only y los inventarios de escritos propios separados. No cambiar G-DATA-30, G-EXTRACT-30 ni las puertas de COMPRENSIÓN-30 por este perfil.

## 7. Registro de ejecución

La adquisición y entrenamiento reales se ejecutaron en el workflow push #47501157455 sobre el commit 7ddd648303c4a305f54dbe809b43686ff3ba2c98. Los pasos Build Área 2, regresiones DATA-185/DATA-194, suite completa de Área 2, adquisición/auditoría/entrenamiento y limpieza del workspace terminaron **success**. La ejecución de PR #47501182636 también aprobó build, regresiones y suite completa de Área 2; en PR, la adquisición real quedó correctamente omitida para no descargar corpus en validaciones sintéticas. El runner de push eliminó el workspace privado al finalizar; no hay copia persistente en el repositorio. La API consultada confirma que el paso real terminó success, pero no expone aquí los contadores del resumen agregado; no se inventa el número de fuentes que superaron el filtro. La siguiente revisión debe leer ese agregado y registrar `trainedSourceCount` / `excludedSourceCount`.
