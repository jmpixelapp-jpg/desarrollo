# DATA-30 — auditoría de evidencia BPE en evaluación reservada

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación propuesta en rama; pendiente de CI.

## Problema corregido

El auditor agregado `audit-neural-run-evidence.mjs` verificaba el modelo autoregresivo de caracteres, pero no conciliaba los dos modelos BPE que el entrenador ya produce. Por tanto, el informe de auditoría podía pasar sin comprobar que MLP y Transformer:

- hubieran consumido el mismo presupuesto y distribución de muestras;
- conservaran 30 idiomas y 97 locales en el entrenamiento;
- tuvieran evaluación reservada por cada idioma y variante;
- fueran comparados sobre el mismo número de objetivos por variante;
- mantuvieran sus estados experimentales y no aptos para producción.

## Cambio

El auditor ahora valida los recibos BPE-MLP y BPE-Transformer dentro del informe autoregresivo. Concilia los totales de muestras por idioma, locale, fuente y locale/fuente; exige el mismo tokenizador y distribución de entrenamiento; valida métricas globales y por locale; y calcula diferencias emparejadas de entropía, bits/byte y regresiones por variante.

La auditoría emite advertencias explícitas cuando la profundidad held-out por variante es insuficiente, el Transformer empeora bits/byte o supera el umbral de regresiones. No promueve automáticamente ninguna arquitectura.

## Pruebas añadidas

- Evaluación BPE completa en 30 idiomas y 97 variantes.
- Rechazo de una variante sin evaluación reservada.
- Rechazo de distribuciones de entrenamiento distintas.
- Rechazo de cantidades de objetivos diferentes en la comparación por variante.
- Advertencias ante empeoramiento global o regresiones regionales.

## Interpretación

Este cambio fortalece la evaluación; no añade corpus, no ejecuta entrenamiento y no demuestra una mejora del modelo. Los resultados BPE deben seguir siendo experimentales, con particiones reservadas y procedencia separada. La CI debe confirmar la suite antes de considerar integrado el cambio.

## Segunda ampliación de la auditoría

La validación ahora también reconstruye y concilia los mapas de muestras por:
- los 30 códigos base del inventario DATA-30;
- los 97 locales exactos;
- cada fuente individual y cada pareja locale/fuente;
- las familias `project-original` y `licensed-external`;
- cada pareja locale/familia de fuente.

Además, se compara la distribución por familias entre MLP y Transformer y se contrasta el recibo de selección con los mapas de muestras que ambos modelos declaran haber consumido. Las pruebas negativas incluyen redistribuciones que mantienen el total global pero alteran la atribución por locale o fuente, así como recibos de selección inconsistentes.

La corrección de una prueba de ausencia de variante se alineó con el diagnóstico real de rechazo del auditor. Las ejecuciones anteriores que fallaron se conservan como evidencia; no se ocultan ni se reinterpretan como exitosas.


## Hallazgo de CI y entrenamiento — 2026-12-13

La primera ejecución completa de la suite de carpeta 2 detectó un defecto del auditor agregado: la conciliación locale/familia iteraba el objeto resumen devuelto por el validador, en vez del mapa original `trainingSamplesByLocale`. Eso hacía que varios tests BPE fallaran antes de alcanzar sus aserciones específicas. Se corrigió la fuente de iteración para reconstruir los totales desde el mapa de muestras real. El cambio queda pendiente de una nueva ejecución completa de CI.

En paralelo terminó correctamente el workflow de entrenamiento DATA-77. El informe agregado privado indica:
- 1.940 documentos originales leídos; 457 documentos de entrenamiento, 187 de calibración y 1.296 de evaluación.
- 3.686 ejemplos consumidos por el modelo; 3.656 originales y 30 ventanas adicionales de evidencia débil derivadas solo del texto de entrenamiento.
- **Cero ejemplos externos consumidos** (`externalExamples: 0`), cero fuentes externas y cero obras externas. Por tanto, este entrenamiento no prueba integración de corpus externo ni mejora atribuible a nuevas adquisiciones.
- La evaluación reservada usa etiquetas débiles, no gold humano. Recall positivo por tarea: memoria 0%; causal aproximadamente 6,7%; carácter 8,8%; referencia 60,7%. Estos valores identifican trabajo pendiente y no certifican comprensión.
- El modelo permanece experimental y no apto para producción.

El artefacto agregado se publicó en la ejecución de CI y el checkpoint privado fue eliminado al finalizar el trabajo. La lectura de métricas se limita a los agregados; no se incorporan textos ni identificadores de documentos a esta documentación.

**Próxima condición de aceptación:** la nueva suite de carpeta 2 debe pasar; después debe verificarse por separado la admisión y consumo efectivo de ejemplos externos, con procedencia y partición train-only explícitas, y evaluación comparable antes/después. La cobertura del catálogo de fuentes por sí sola no cuenta como entrenamiento.
