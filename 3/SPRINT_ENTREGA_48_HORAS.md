# Carpeta 3 — Sprint de entrega de 48 horas

**Fecha límite objetivo global: 3 de diciembre de 2026.** Esta carpeta interpreta únicamente datos de Carpeta 2 con procedencia e integridad comprobables.

## Avance verificado — 1 de diciembre de 2026

- La CI completa #4189 pasó después de reparar el bloqueo de hashes en Área 1; en esa ejecución la suite de Área 3 y las 21 pruebas de integración cruzada pasaron: [resultado](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732939108).
- El workflow actualizado #4193 estaba ejecutando la compilación y posteriormente la suite de Área 3; aún no se declara interpretación sobre un nuevo lote 30/30 hasta comprobar el informe de ingesta y ejecutar los analizadores con ese lote: [ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733201382).

## Trabajo P0
1. Verificar el contrato de entrada y los formatos de datos emitidos por Carpeta 2.
2. Conectar la carga del lote base de 30 idiomas con los analizadores existentes; no afirmar integración completa donde solo hay adaptadores parciales.
3. Ejecutar interpretación sobre muestras originales de cada uno de los 30 idiomas.
4. Guardar resultados reproducibles con ID de entrada, idioma, versión del analizador, hallazgos, evidencia y estado (incluido abstenerse/no soportado).
5. Añadir pruebas end-to-end que recorran Carpeta 1 → Carpeta 2 → Carpeta 3 por idioma y reporten cobertura.

## Criterio de salida
30/30 idiomas procesados o con limitación explícita y comprobable; resultados persistidos y trazables; pruebas de integración y suite de Carpeta 3 aprobadas. No confundir fixtures sintéticos históricos ni adaptadores parciales con interpretación de un lote nuevo.

## Evidencia CI al inicio
En integración #4171, build/typecheck y suite de Carpeta 3 pasaron y las 21 pruebas actuales de integración pasaron. Eso demuestra rutas existentes concretas, no interpretación de datos nuevos en los 30 idiomas. [Ver ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732018295).

**Regla del sprint:** ejecutar el motor sobre el nuevo lote y producir resultados medibles; documentación sola no cuenta como avance.
