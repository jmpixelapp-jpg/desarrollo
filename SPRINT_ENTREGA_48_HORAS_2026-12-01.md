> **ARCHIVO HISTÓRICO — SPRINT 2026-12-01 a 2026-12-03 (plazo vencido):** este documento conserva prioridades, hitos y reglas del sprint original. No es una orden operativa vigente. Las órdenes de ejecución estrictamente secuencial y las prohibiciones generales de datos externos quedaron supersedidas. Hoy RUNTIME-30, DATA-30 y COMPRENSIÓN-30 trabajan en paralelo; RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 solo ordena la integración/aceptación dependiente. El uso de textos externos se rige por `PROJECT_PERMISSIONS.md`, la política específica de cada área y los derechos/términos del release. Fuente operativa: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md).

# ORDEN DE PRIORIDADES DEL SPRINT ORIGINAL — ARCHIVO HISTÓRICO

La secuencia indicada en el plan original se conserva únicamente como orden de integración/aceptación dependiente, no como orden de inicio del desarrollo. La autoridad vigente es [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md) y la [arquitectura maestra](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md): las tres áreas desarrollan en paralelo y ningún gate detiene tareas independientes.

---

# CORRECCIÓN DE ALCANCE — ENTREGA DEL PROGRAMA COMPLETO EL 3 DE DICIEMBRE

El objetivo de este sprint es el producto integral descrito en [ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md](ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md), no únicamente los recursos de 30 idiomas. P0 es una demo reproducible de proyecto local + idioma ficticio + mundo + personajes/objetos/animales/lugares + mapa + relaciones/eventos/cronología + análisis de continuidad, con persistencia y reapertura. La [auditoría de brechas](AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md) identifica lo que aún no está demostrado. Los 30 idiomas base siguen siendo requisito transversal, pero no desplazan la integración del producto. No declarar completitud si falta una función P0; no presentar documentación, modelos o metadatos como generadores funcionales.

---


## Verificación integral más reciente — CI #4214

La ejecución [#4214](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46734886828) terminó con **success**: build/typecheck de Áreas 1, 2 y 3; auditoría de recursos base; verificación de 90 muestras; ingesta real de Área 1 en Área 2; análisis descriptivo de las 90 muestras en Área 3; suites unitarias de las tres áreas; auditoría del piloto sintético histórico e integración cruzada. La ingesta mantiene explícitamente estado parcial por revisiones/familias/variantes pendientes.

## Cobertura de recursos base 30/30 — CI #4213

La salida de ingesta ahora separa expresamente la cobertura de los 30 idiomas base de las 97 variantes declaradas. CI #4213 informa **30/30 idiomas base con léxico y ortografía almacenados**: 2 recursos léxicos/48 entradas y 1 recurso ortográfico/6 muestras por idioma (1.440 entradas y 180 muestras en total). Todos esos recursos siguen pendientes de revisión; no se declaran aprobados. La ingesta global permanece `partial` porque todavía faltan familias/variantes y no hay documentos de corpus literario/diálogo.

# Sprint obligatorio de entrega — 48 horas

**Inicio:** 1 de diciembre de 2026.  
**Fecha límite objetivo:** 3 de diciembre de 2026 (48 horas desde el inicio del sprint).  
**Objetivo único:** entregar una versión funcional, integrada y comprobada de las carpetas 1, 2 y 3.

## Ejecución de interpretación sobre 90 muestras — CI #4207

En CI #4207 el nuevo comando `samples:analyze` terminó correctamente y generó un informe JSON temporal: **30 idiomas, 90 muestras, 3 por idioma**, con hash de origen `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`. Se ejecutaron `style-metrics` y `text-quality`; el resumen produjo 1 hallazgo candidato total. El informe clasifica explícitamente las muestras como sintéticas, no empíricas, no revisadas por humanos y no gold. La CI integrada #4207 terminó finalmente con **success**, incluidas las suites unitarias de Áreas 1, 2 y 3 y las pruebas de integración cruzada: [resultado final](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46734352168).

## Incremento de interpretación validado — CI #4201

[GitHub Actions #4201](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733918021) terminó con **success**. La nueva suite de integración de Carpeta 3 procesó los 90 borradores sintéticos originales de Carpeta 1 (3 por cada uno de los 30 idiomas) y confirmó métricas completas para las 30 etiquetas base. `style-metrics` ahora admite los 30 códigos, usa `Intl.Segmenter` cuando existe y reconoce terminadores CJK, árabe e índicos. Esto valida métricas descriptivas sobre las muestras; no certifica gramática, corpus humano ni revisión lingüística.

Además se añadió un ejecutable `3/scripts/analyze-own-language-sample-drafts.mjs` y el comando `npm run samples:analyze --prefix 3 -- --output RUTA`. El workflow #4207 ejecuta ahora la generación de un informe JSON de análisis, aún pendiente de terminar.

## CI integrada completada — ejecución #4193

[GitHub Actions #4193](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733201382): compilación/typecheck de las tres carpetas, auditoría de paquetes, verificación de muestras originales, ingesta local, suites unitarias de las tres carpetas y pruebas de integración cruzada terminaron correctamente.

**Resultado real de la ingesta:** 30/30 manifiestos leídos; 60 recursos léxicos con 1.440 entradas; 30 recursos ortográficos con 180 muestras; 960 candidatos léxicos v0.3.0 verificados por separado como borradores; 90 textos originales sintéticos verificados (3 por idioma). La ingesta devuelve `partial`, con 60 recursos léxicos y 30 ortográficos pendientes de revisión, 0 documentos de corpus y 97 variantes objetivo. Por tanto, 30 idiomas tienen material original estructurado almacenado, pero aún no hay corpus literario/diálogo admitido ni revisión aprobada.

**Trabajo nuevo en Carpeta 3:** se amplió `style-metrics` a los 30 códigos base usando `Intl.Segmenter` cuando está disponible, con fallback conservador y puntuación terminal CJK/árabe/índica. Se añadió un test de integración que procesa los 90 borradores originales de Carpeta 1. CI de esa modificación pendiente en #4201.

## Orden de integración previsto en el sprint original (histórico; no secuencia de desarrollo)

1. **RUNTIME-30:** aceptar el runtime cuando cumpla sus criterios por idioma; su desarrollo y pruebas independientes continúan en paralelo.
2. **DATA-30:** aceptar la adquisición/preparación según sus propios criterios y derechos de fuente; no espera a que RUNTIME-30 cierre para desarrollar productores independientes.
3. **COMPRENSIÓN-30:** aceptar la comprensión según sus propios criterios de evidencia; desarrolla en paralelo con contratos y entradas disponibles.
4. **Integración:** conectar progresivamente contratos y datos reales; solo espera una dependencia concreta cuando la integración la requiera.

## Bloqueo técnico confirmado al inicio

En GitHub Actions, ejecución de integración #4171 (commit `c65439d6a5324fdb8a83968df1eba55fb0b48dfd`), las compilaciones de las carpetas 1, 2 y 3 pasaron; las pruebas de carpetas 2 y 3 pasaron; integración 2→3 tuvo 21/21 pruebas aprobadas. La suite de Carpeta 1 falló en tres pruebas por discrepancias SHA-256 de recursos de referencia CLDR supplemental y UCD. Ver [ejecución CI #4171](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732018295).

## Reglas de control

- Exactamente los 30 idiomas base fijados por el proyecto; no ampliar el alcance a 97 variantes durante este sprint.
- Regla histórica del sprint: «No introducir textos, corpus ni código de terceros». Ya no constituye prohibición general de datos externos. El uso actual de textos/corpus se rige por `PROJECT_PERMISSIONS.md`, derechos/licencias por fuente y release, y políticas específicas de cada área. El código/modelos de terceros no quedan autorizados por un permiso de datos.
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
