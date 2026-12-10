# COMPRENSIÓN-30 — minería online de ejemplos difíciles

**Fecha:** 9 de diciembre de 2026  
**Alcance:** entrenamiento del Elman-RNN multitarea de ocho capacidades.

## Cambio ejecutable

El entrenamiento calcula, en cada actualización, la probabilidad de la etiqueta correcta después de retirar la distorsión del prior introducida por la ponderación de clases. La pérdida de esa muestra recibe el multiplicador:

`1 + strength × (1 − corrected_target_probability)`

La fuerza predeterminada es 1,5 y puede configurarse entre 0 y 4. Una fuerza 0 desactiva el mecanismo. El multiplicador se aplica a la pérdida y a los gradientes de esa muestra, no cambia las particiones ni crea copias del texto. El cálculo usa el posterior corregido para no confundir el sesgo de clase con dificultad real.

## Observabilidad

Cada checkpoint registra fuerza, multiplicador medio por actualización y fracción de actualizaciones cuya confianza objetivo quedó por debajo del azar de la cabeza. Estos datos permiten verificar que el mecanismo se ejecutó; no son una métrica de comprensión.

## Validación

Se añade una prueba determinista que compara entrenamiento con fuerza 0 y 2, verifica que cambian los pesos, que el informe refleja los multiplicadores y que repetir la misma semilla reproduce el mismo artefacto. La mejora de recall/precisión debe determinarse en holdout independiente por tarea, idioma y variante; no se presume por activar la minería.