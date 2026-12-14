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

## Correcciones tras la ejecución de integración (13-12-2026)

La ejecución `49131762676` encontró dos fallos en pruebas negativas del auditor BPE, no fallos de compilación ni de los modelos:

- La prueba de distribución distinta restaba una muestra a una pareja locale/fuente cuyo valor era 1. El auditor rechazaba correctamente el conteo cero antes de alcanzar la comparación entre modelos. Se cambió el fixture para redistribuir una muestra entre dos locales, manteniendo conteos positivos y el total global, de modo que la prueba mida realmente una distribución desigual.
- La prueba de inventario de idiomas alteraba una clave pero dejaba desbalanceados los totales. El auditor validaba primero los totales y ocultaba el diagnóstico de inventario. Ahora comprueba primero que el mapa contenga exactamente los 30 códigos DATA-30, antes de conciliar los conteos.

La ejecución anterior registró 3.066 pruebas en total: 3.064 aprobadas y 2 fallidas. Las pruebas de integración 2→3 aprobaron (19/19). Los cambios correctivos están en los commits `734f2a7` y `2879cd7`; GitHub Actions abrió nuevas ejecuciones para el último commit, aún pendientes al documentar este cambio.

La auditoría de cobertura externa también informó presencia de los 30 idiomas base, pero cobertura exacta de 97 variantes incompleta y entrenamiento narrativo externo no demostrado por esa auditoría. El workspace de intake creó plantillas vacías (0 documentos de corpus; 194 espacios sin recibir). DATA-101 y DATA-110 fueron omitidos en ese workflow. Estos resultados no equivalen a adquisición ni a consumo de datos por el motor.

### Segunda corrección de la prueba de distribución (13-12-2026)

La siguiente ejecución de la suite (run `49132114572`) dejó 1 fallo entre 1.484 pruebas de carpeta 2. La prueba que debía demostrar una distribución distinta alteraba solo el mapa locale/fuente, pero la auditoría detectaba antes que el total por fuente no coincidía. El fallo estaba en el fixture, no en el cálculo de producción.

Se corrigió la prueba para mover una muestra entre las dos fuentes en el mismo locale y actualizar simultáneamente los mapas agregados y locale/fuente. Así conserva el total de 291 muestras y los totales por locale, pero cambia el reparto por fuente, que es exactamente la condición que debe rechazar la comparación entre modelos. La corrección está en el commit `8368069`. La suite completa debe volver a ejecutarse antes de considerar resuelta la validación.

### Bloqueo de adquisición confirmado en el workflow (13-12-2026)

Se inspeccionó el workflow de integración en el SHA `903492b`. Los pasos DATA-101 y DATA-110 tienen condiciones literales `if: false`, con comentarios explícitos de política del propietario: DATA-101 permanece deshabilitado bajo la política de referencia; DATA-110 no está autorizado por la política actual. La exportación y publicación DATA-149 también tienen `if: false`. Por tanto, estos pasos no se activan por falta de secretos ni por una condición accidental de CI. No se modifican ni se eluden estas restricciones.

El workflow sí ejecuta la preparación del workspace privado y las auditorías no invasivas, pero un workspace con 194 espacios no constituye documentos recibidos. La adquisición externa y el consumo por entrenamiento continúan como brechas abiertas. Para habilitarlos se requiere una autorización explícita del propietario del repositorio o una política nueva revisada por este; el desarrollo de auditorías y validadores puede continuar sin ese cambio.

### Resultado del entrenamiento DATA-77 (run 49132339219)

Se descargó y examinó el artefacto agregado `comprension30-data77-neural-training-report` de la ejecución completada con éxito. El informe confirma:

- Dataset `AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS`, release `DATA-77-1940`; 1.940 documentos leídos: 457 train, 187 calibración y 1.296 evaluación.
- 3.686 ejemplos consumidos por el modelo, de los cuales 3.656 son ejemplos originales y 30 ventanas de evidencia débil añadidas.
- Cobertura de entrenamiento, calibración y evaluación del corpus original: 30 idiomas y 97 tags (100% según el catálogo del proyecto).
- **Cobertura externa efectiva: 0/30 idiomas y 0/97 tags; 0 ejemplos, 0 fuentes, 0 obras y ningún manifiesto externo.** El informe lo deja explícito y `externalAdmissionReport` es nulo.
- Exactitud global de evaluación con etiquetas débiles: 69,91%; no debe interpretarse como comprensión semántica ni como evaluación gold.
- Recall positivo en evaluación por tarea: carácter 8,77%; memoria 0%; eventos 41,79%; diálogo 45,18%; referencia 60,66%; temporal 56,81%; causal 6,67%; coherencia 41,84%. La fuerte disparidad y el recall nulo en memoria impiden declarar competencia fiable.

La ejecución del entrenamiento finalizó con éxito, pero confirma que el modelo aprendió exclusivamente de supervisión original del proyecto y no de fuentes externas. La cobertura 30/97 corresponde al corpus DATA-77 original y no corrige la brecha de adquisición externa.
