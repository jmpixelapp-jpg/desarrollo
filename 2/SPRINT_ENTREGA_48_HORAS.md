> **VIGENCIA:** registro histórico de sprint, no mandato secuencial actual. Los textos/corpus externos pueden utilizarse cuando los derechos y términos de la fuente/release permitan la operación concreta y se cumplan `PROJECT_PERMISSIONS.md` y las reglas DATA-30. No se debe interpretar el antiguo plan «sin contenido de terceros» como prohibición transversal vigente.

# REGISTRO HISTÓRICO DE SPRINT — ÁREA 2 / DATA-30

Este sprint conserva el objetivo y la evidencia de su fecha original; su plazo del 3 de diciembre de 2026 ya transcurrió. DATA-30 adquiere, prepara y almacena escritos en paralelo con RUNTIME-30 y COMPRENSIÓN-30; no espera a que Área 1 cierre su gate. No es responsable del constructor de mundos ni de la comprensión narrativa profunda. Seguir [plan de Área 2](RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md) y [arquitectura maestra vigente](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). Los registros históricos de CI que siguen abajo no demuestran corpus humano/empírico: el lote de 90 muestras es sintético.

---

# ALCANCE P0 DE ENTREGA — 3 DE DICIEMBRE DE 2026

Área 2 debe entregar el recorrido mínimo de construcción de mundo: universo, lugares, personajes/entidades, relaciones, eventos, cronología y snapshot persistido; debe demostrar el modelo cartográfico y su visualización. Ver [alcance del Área 2](PRODUCTO_Y_RESPONSABILIDAD_AREA_2.md) y [arquitectura integral](../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md). La ingesta multilingüe permanece como línea transversal, no como sustituto de estas funciones.

---


## Verificación integral más reciente — CI #4214

La ejecución [#4214](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46734886828) terminó con **success**: build/typecheck de Áreas 1, 2 y 3; auditoría de recursos base; verificación de 90 muestras; ingesta real de Área 1 en Área 2; análisis descriptivo de las 90 muestras en Área 3; suites unitarias de las tres áreas; auditoría del piloto sintético histórico e integración cruzada. La ingesta mantiene explícitamente estado parcial por revisiones/familias/variantes pendientes.

## Cobertura base 30/30 verificada — CI #4213

La ingesta ya informa por separado la cobertura de los idiomas base: **30/30 idiomas con recursos léxicos y ortográficos presentes**. Cada idioma tiene 2 recursos léxicos (48 entradas) y 1 recurso ortográfico (6 muestras). Total: 1.440 entradas léxicas y 180 muestras ortográficas. El estado de revisión sigue pendiente en los 90 recursos; esto acredita presencia e integridad estructural, no aprobación lingüística ni corpus empírico. El estado global continúa parcial por familias/variantes y ausencia de documentos de corpus.

# Carpeta 2 — Sprint de entrega de 48 horas

**Fecha límite original del sprint: 3 de diciembre de 2026 (transcurrida).** La ingesta puede desarrollar y validar sus propios productores y datos; solo las integraciones que necesiten una capacidad concreta de Área 1 esperan esa entrada.

## CI integrada completada — ejecución #4193

[GitHub Actions #4193](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733201382) ejecutó con éxito la ingesta local de los 30 manifiestos: **60 recursos léxicos / 1.440 entradas**, **30 recursos ortográficos / 180 muestras**, más 960 candidatos de borrador léxico auditados por separado. Estado global: `partial`; 60 recursos léxicos y 30 ortográficos siguen pendientes de revisión, hay **0 documentos de corpus** y 97 variantes objetivo. No se falsea el estado ni se convierten borradores sintéticos en corpus empírico.

## Trabajo P0
1. Preparar el lote base original/sintético propio para los 30 idiomas. Este punto se refiere exclusivamente a ese lote; no limita la adquisición ni el uso de corpus externos autorizados por `PROJECT_PERMISSIONS.md` y DATA-159, sujetos a derechos y términos por fuente/release.
2. Cada registro debe identificar idioma, ID estable, texto, tipo de muestra, autoría sintética del proyecto, versión y hash.
3. Ejecutar `npm run ingest:own-data --prefix 2` con el registro/paquetes locales completos y un identificador explícito de proyecto.
4. Ejecutar auditoría de ingesta y registrar por idioma: recursos encontrados, documentos, unidades de texto, entradas, revisión y errores.
5. Resolver cualquier discrepancia entre el contrato de salida de Carpeta 1 y el esquema que consume Carpeta 2.

## Criterio de salida
30/30 idiomas con contenido original realmente almacenado e ingerido, integridad comprobada y estado de revisión explícito. Los textos generados por IA son muestras sintéticas originales, no datos humanos ni gold empírico. No contar fixtures regionales históricos como adquisición nueva.

## Evidencia CI al inicio
En integración #4171, build/typecheck y suite de Carpeta 2 pasaron, al igual que la auditoría del corpus sintético histórico. Esto no acredita todavía una ingesta nueva 30/30. [Ver ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732018295).

**Regla del sprint:** construir el lote original y ejecutar la ingesta; no sustituir el trabajo con planes o inventarios.
