# Sprint obligatorio de entrega — 48 horas

**Inicio:** 1 de diciembre de 2026.  
**Fecha límite objetivo:** 3 de diciembre de 2026 (48 horas desde el inicio del sprint).  
**Objetivo único:** entregar una versión funcional, integrada y comprobada de las carpetas 1, 2 y 3.

## Avance verificado — 1 de diciembre de 2026

- Corregidos los manifiestos de referencia CLDR/UCD: los 13 SHA-256 CLDR incorrectos se alinearon con los bytes del snapshot; se verificó que los Git blob SHA de los 20 archivos coinciden con el commit CLDR fijado. En UCD se corrigió el SHA-256 de `auxiliary/LineBreakTest.txt` y el test que esperaba 28 nombres cuando el manifiesto contiene 29 rutas/nombres.
- CI de integración #4189 completada con **success** tras esas correcciones: [ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732939108).
- El workflow de integración ahora incluye auditoría de paquetes propios, verificación del lote de 90 muestras originales (3 × 30) y ejecución real de ingesta local de Área 1 en Área 2. En la ejecución #4193, compilaciones de Áreas 1 y 2, auditoría de paquetes, verificación de muestras e ingesta ya terminaron correctamente; la compilación de Área 3 estaba en curso al registrar este avance: [ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733201382).
- La ingesta mantiene estado parcial si faltan familias/variantes o revisiones; no se fuerza una etiqueta de completitud.

## Orden de ejecución no negociable

1. **Carpeta 1 — soporte real de los 30 idiomas:** resolver los fallos de CI, ejecutar la suite completa y verificar por idioma los recursos originales. No basta con que los códigos estén en el catálogo.
2. **Carpeta 2 — datos originales:** crear y almacenar muestras originales del proyecto en los 30 idiomas, ejecutar la ingesta y auditoría, y registrar conteos y estados por idioma. Los textos generados por IA son sintéticos y no se etiquetan como datos humanos.
3. **Carpeta 3 — interpretación:** conectar la ingesta validada con los analizadores, ejecutar pruebas por idioma y guardar informes de resultados.
4. **Integración y entrega:** ejecutar los workflows completos, corregir regresiones, publicar instrucciones de ejecución y declarar con precisión lo que está listo y lo que no.

## Bloqueo técnico confirmado al inicio

En GitHub Actions, ejecución de integración #4171 (commit `c65439d6a5324fdb8a83968df1eba55fb0b48dfd`), las compilaciones de las carpetas 1, 2 y 3 pasaron; las pruebas de carpetas 2 y 3 pasaron; integración 2→3 tuvo 21/21 pruebas aprobadas. La suite de Carpeta 1 falló en tres pruebas por discrepancias SHA-256 de recursos de referencia CLDR supplemental y UCD. Ver [ejecución CI #4171](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732018295).

## Reglas de control

- Exactamente los 30 idiomas base fijados por el proyecto; no ampliar el alcance a 97 variantes durante este sprint.
- No introducir textos, corpus ni código de terceros. El contenido lingüístico de prueba será original del proyecto.
- No presentar muestras sintéticas como corpus humano o empírico.
- No marcar idiomas como completos por aparecer en catálogos o manifiestos.
- Cada avance debe incluir cambio de código/datos, prueba ejecutada y evidencia de resultado. Documentación sin avance técnico no cuenta como cierre.
- Resolver primero bloqueos que impiden construir, probar, ingerir o interpretar.
- Si una prueba no se puede ejecutar en el entorno disponible, declararlo explícitamente.

## Hitos de las 48 horas

- **Hito A:** CI de Carpeta 1 verde y matriz de 30 idiomas con evidencia funcional.
- **Hito B:** ingesta original ejecutada y auditoría de datos 30/30 en Carpeta 2.
- **Hito C:** interpretación ejecutada sobre esos datos y resultados trazables en Carpeta 3.
- **Hito D:** CI integrada verde, instrucciones de entrega y lista transparente de limitaciones restantes.

Este sprint reemplaza cualquier tarea secundaria que no contribuya directamente a los hitos anteriores.
