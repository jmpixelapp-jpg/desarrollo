# DATA-194 — corrección de privacidad y licencia por página en Wikisource

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-148 / DATA-30  
**Estado:** correcciones implementadas; ejecución integral pendiente

## Problema detectado en la ejecución anterior

La adquisición privada preparó 29 páginas en 27 idiomas y generó 2,783,601 bytes de texto privado. La etapa siguiente bloqueó el manifiesto porque el filtro de privacidad detectó un patrón de teléfono. El detector de la etapa de secuencias considera contacto cualquier secuencia de diez o más dígitos con espacios, puntos, guiones o paréntesis; por ello también puede detectar ISBN y otros identificadores numéricos editoriales. El runner eliminó el staging privado después del fallo. No se publicó texto ni identificadores.

## Corrección de privacidad

- `prepare-wikisource-training-corpus.mjs` ahora elimina direcciones de correo y secuencias numéricas largas que coinciden con el patrón de contacto antes de escribir el JSONL privado.
- La limpieza conserva el resto del texto y no publica coincidencias ni fragmentos sensibles.
- El informe agregado registra únicamente cantidades: registros con redacciones, correos, secuencias numéricas y total de redacciones.
- La etapa de secuencias vuelve a recibir texto sin los patrones que activaban el bloqueo.
- Se añadieron pruebas para correo, teléfono, ISBN y conservación de texto no sensible.

## Corrección de licencia italiana

La página exacta `I promessi sposi (1840)` muestra en sus metadatos Dublin Core `CC BY-SA 3.0` y GFDL. El endpoint REST genérico informa `CC BY-SA 4.0` como licencia por defecto del wiki. La revisión anterior confundía el valor por defecto del sitio con la declaración específica de la página.

Se corrigió el manifiesto para seleccionar `cc-by-sa-3.0`, conservar la evidencia de la página y documentar el valor por defecto `cc-by-sa-4.0` por separado. Se conserva atribución y compartir-igual; GFDL queda anotada como alternativa indicada en la página. La revisión sigue siendo asistida por IA, no certificación legal ni revisión humana independiente.

El preparador ahora acepta una licencia declarada por página únicamente si el manifiesto incluye un ID permitido y una URL HTTPS específica. En el informe de esta adquisición se esperan 28 capas CC BY-SA 4.0 y una CC BY-SA 3.0.

## Validaciones añadidas

- Pruebas unitarias de redacción de contacto y resolución de licencia específica frente al valor por defecto del wiki.
- El workflow comprueba el reparto de licencias 28/1, la presencia de métricas agregadas de redacción y que no se publique texto fuente.
- Los registros privados conservan el pin exacto de página/revisión y la evidencia de licencia seleccionada.

## Adaptador y contrato de derechos

El manifiesto de secuencias de Área 3 se amplió para aceptar CC BY-SA 3.0 y CC BY-SA 4.0, manteniendo la licencia exacta por registro. Se añadieron contadores agregados de correos/números retirados y se conserva la distinción entre la declaración Dublin Core de página y la licencia por defecto del wiki.

El builder del paquete externo y el contrato TypeScript ahora admiten la evidencia page-specific-dc-rights-manually-reviewed y registran también el valor por defecto del sitio. Se mantienen atribución y compartir-igual. La primera integración completa (workflow 48059903802) adquirió 29 páginas/27 idiomas, generó el manifiesto de secuencias y construyó 41.080 ejemplos weak-label (5.135 por tarea). El entrenamiento no llegó a ejecutarse: el conjunto combinado superó el presupuesto de 1.500 millones de operaciones incluso con ventana de 32 tokens. No se publicó ni conservó checkpoint de esa ejecución.

Para resolverlo, el builder aplica ahora muestreo estratificado determinista de hasta 24 ejemplos por obra/tarea, con clases presente/ausente equilibradas y conservación de positivos raros cuando están por debajo del cupo. El máximo esperado es 5.184 ejemplos externos (27 obras × 8 tareas × 24); el informe conserva los recuentos antes/después y las cantidades por clase. Se añadieron pruebas de determinismo, equilibrio y retención de positivos, y el workflow valida el límite y la conciliación de etiquetas.

La ejecución de calidad de Área 3 48059903799 pasó type-check y pruebas automatizadas.

El nuevo workflow integrado Wikisource 48060966042 está repitiendo la adquisición con el límite de cómputo ya incorporado; la descarga sigue en curso y todavía no se declara finalizado el entrenamiento con esas páginas.

## Próximo paso

Esperar el workflow `COMPRENSIÓN-30 assistant-reviewed Wikisource narrative training`. Solo si termina correctamente se registrarán las páginas y ejemplos admitidos, se ejecutará el entrenamiento y se publicarán métricas agregadas. No se declara aún que el nuevo corpus haya entrado en el motor.
