# DATA-195 — comparación estadística privada para diagnóstico de adquisición

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación y pruebas añadidas en rama; CI pendiente.  
**Dependencia:** DATA-194, perfil privado generado desde fuentes DATA-185 adquiridas y auditadas.

## 1. Objetivo

Permitir que el equipo compare un escrito recién recibido con los perfiles ortográficos externos autorizados ya entrenados, como señal auxiliar para investigar un idioma declarado o una anomalía de adquisición. El resultado no asigna idioma, dialecto ni variante. No reemplaza el tag declarado, la ficha de procedencia, el diagnóstico de escritura/dirección ni una revisión humana.

## 2. Método

El módulo \`scripts/score-authorized-development-profile.mjs\` calcula una puntuación media logarítmica suavizada para n-gramas de caracteres Unicode de orden 1, 2 y 3. Aplica NFC y minúsculas dependientes del idioma de cada perfil, calcula SHA-256 de las ventanas y consulta las frecuencias del modelo DATA-194. No necesita recuperar ni almacenar los n-gramas literales.

La salida declara explícitamente:
- \`languageDetection=false\`;
- \`languageAssignment=false\`;
- \`regionalVariantInference=false\`;
- \`dialectInference=false\`;
- \`nativeValidation=false\`;
- \`calibratedProbability=false\`.

El orden de los resultados representa únicamente la compatibilidad estadística relativa con los perfiles existentes. No es una probabilidad calibrada ni demuestra que la etiqueta superior sea el idioma real.

## 3. CLI reproducible

Comparar un archivo UTF-8 contra un workspace previamente adquirido, entrenado y auditado:

~~~
npm --prefix 2 run compare:authorized-development-text -- --text-file=RUTA/ESCRITO.txt
~~~

También admite \`--workspace=RUTA\` y \`--alpha=0.1\`. El comando vuelve a auditar DATA-185/DATA-194 antes de comparar; rechaza un perfil o una fuente cuya integridad SHA-256 no coincida. Lee la entrada en memoria, exige UTF-8 válido, rechaza BOM y archivos mayores de 2 MiB, y solo imprime los puntajes y metadatos técnicos. No persiste el escrito de entrada.

## 4. Privacidad y límites

La comparación es local, no realiza llamadas de red y no imprime ni guarda el texto comparado. La entrada transitoria no se añade al corpus, al perfil ni a ningún entrenamiento. El artefacto DATA-194 permanece privado y excluido de Git.

El perfil inicial dispone de hasta cinco idiomas base y no representa por sí solo sus variantes regionales. Sus obras son literarias e históricas; las diferencias de época, autor, OCR, género y registro pueden alterar las puntuaciones. No se debe automatizar una corrección, descartar un texto, sustituir un idioma o promover una variante por una puntuación alta/baja.

## 5. Pruebas

Las regresiones de DATA-195 se integran en \`tests/authorized-development-corpus.test.mjs\` y comprueban:
- puntajes finitos para todos los perfiles existentes;
- salida rotulada como comparación, no detección/asignación;
- ausencia del texto de entrada en el resultado;
- rechazo de entrada vacía y exceso de puntos de código;
- auditoría de la procedencia y el hash del perfil antes de comparar.

Los fixtures de esas pruebas son sintéticos; no son una evaluación lingüística independiente. La CI debe validar el CLI y la suite completa antes de integrar.

## 6. Próximos pasos

1. Ejecutar CI DATA-195.
2. Ejecutar el comparador sobre muestras de adquisición nuevas del proyecto, conservando su etiqueta declarada y sin insertar correcciones automáticamente.
3. Medir falsos positivos con textos de otros géneros/épocas y con escritura mixta.
4. Ampliar primero el catálogo de fuentes entrenables con idiomas sin perfil; cada fuente requiere revisión independiente de obra, edición, transcripción, licencia y permiso de entrenamiento.
5. Mantener revisión humana/nativa y validación independiente separadas del score técnico.
