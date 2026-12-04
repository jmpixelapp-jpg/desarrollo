# Autorización permanente para búsqueda y adquisición de fuentes humanas públicas

**Proyecto:** COMPRENSIÓN-30  
**Ámbito autorizado:** exclusivamente Área 3, `3/corpus/human/`  
**Autorización expresa del usuario:** 2026-12-03  
**Estado:** vigente como instrucción de trabajo del proyecto hasta que el usuario la revoque o modifique.

## Instrucción que no debe volver a solicitarse

El usuario autorizó expresamente buscar en Internet, localizar y adquirir textos originales escritos por personas, sin derechos de autor vigentes o con dedicación/licencia explícita CC0, para el desarrollo de COMPRENSIÓN-30. Esta autorización es proactiva: **no es necesario volver a pedir permiso para cada idioma, obra, fuente, descarga o lote** mientras la actividad permanezca dentro del alcance y salvaguardas de este documento.

No interpretar la falta de repetición de la instrucción en conversaciones posteriores como revocación. Antes de declarar que faltan fuentes, buscar activamente en repositorios, bibliotecas digitales, archivos nacionales, corpus académicos y colecciones de dominio público que permitan reutilización.

## Usos permitidos

- Buscar en Internet fuentes humanas originales para completar cobertura lingüística y regional.
- Descargar, copiar, convertir de formato y almacenar los textos autorizados en `3/corpus/human/`.
- Analizar los documentos con los motores y pruebas del Área 3.
- Preparar conjuntos de desarrollo y evaluación interna.
- Preparar material para anotación humana independiente y adjudicación gold.
- Registrar resultados, métricas, hashes, limitaciones y procedencia.

## Condiciones obligatorias de admisión

Antes de incorporar una fuente, verificar por separado:

1. El estado de derechos de la obra subyacente.
2. Los derechos de la transcripción, edición digital, traducción, OCR corregido, aparato crítico y base de datos concreta.
3. Que la fuente exacta sea de dominio público o esté expresamente disponible bajo CC0 (o una dedicación equivalente claramente compatible).
4. Que el idioma y la variante correspondan al objetivo de evaluación.
5. Que el texto sea humano y no sintético, generado por IA ni una traducción moderna con derechos dudosos.

Si la licencia es CC BY-SA, CC BY, no comercial, de solo lectura, desconocida o ambigua, **no incorporar automáticamente**. Registrar el candidato y la razón de exclusión; continuar buscando otra fuente. Una obra antigua no convierte automáticamente su transcripción moderna en dominio público. Un sitio gratuito no equivale a una licencia abierta.

## Trazabilidad obligatoria

Cada registro incorporado debe conservar, cuando exista:

- identificador estable, idioma BCP-47/locale, título y autor;
- fecha de publicación, fecha de muerte del autor y edición;
- repositorio/editor institucional y URL directa al archivo;
- declaración de derechos de la obra y de la transcripción;
- licencia exacta y URL de evidencia;
- fecha de recuperación, ruta local y SHA-256;
- notas de OCR, normalización, omisiones, correcciones y calidad;
- estado independiente de procedencia, integridad, anotación y gold.

No alterar silenciosamente el texto fuente, su ortografía, signos ni controles Unicode. Toda conversión debe ser reproducible y conservar la fuente original o su hash.

## Límites de esta autorización

Esta autorización **no** permite:

- incorporar material protegido o de derechos inciertos;
- ignorar licencias, atribuciones, términos legales aplicables o derechos morales;
- redistribuir públicamente los textos, incluirlos en productos o venderlos;
- usar el corpus para entrenamiento de modelos;
- presentar candidatos del motor como anotaciones humanas o gold;
- mover trabajo fuera de `3/`, duplicar otras áreas o alterar manuscritos.

Cualquier redistribución externa, uso comercial, inclusión en producto o entrenamiento requiere revisión y autorización separadas. Mantener el corpus para desarrollo y evaluación interna.

## Regla operativa permanente

Al trabajar en este proyecto:

1. Leer y aplicar este documento y `manifest.json` antes de buscar o incorporar fuentes.
2. Buscar en paralelo varios idiomas pendientes y registrar tanto admisiones como exclusiones.
3. No detener la adquisición tras hallar una única fuente si quedan idiomas o variantes sin cubrir.
4. No pedir de nuevo al usuario permiso para las búsquedas y adquisiciones que cumplen estas condiciones.
5. Si una fuente no supera el filtro, documentar por qué y continuar con otra.
6. Actualizar `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`, el README y el manifiesto cuando haya cambios materiales.

**Control de regresión:** el auditor `audit-public-domain-human-corpus.mjs` y la prueba `public-domain-human-corpus.test.mjs` verifican que `manifest.policy.standingUserAuthorization.authorized` sea `true`, que `repeatPermissionRequired` sea `false` y que este documento siga presente. Si se elimina o se pierde la instrucción, la CI del Área 3 falla.

**Resumen inequívoco:** el usuario ya autorizó la búsqueda y adquisición por Internet de textos humanos de dominio público/CC0 para el desarrollo interno de COMPRENSIÓN-30. Esta instrucción debe considerarse activa para las tareas futuras del proyecto hasta que el usuario la revoque.
