# Carpeta 2 — Sprint de entrega de 48 horas

**Fecha límite objetivo global: 3 de diciembre de 2026.** La ingesta depende de la salida validada de Carpeta 1.

## Avance verificado — 1 de diciembre de 2026

- El workflow de integración ahora ejecuta la ingesta local de recursos originales de Área 1 desde Área 2 con ID explícito de proyecto y genera un informe JSON en el runner.
- La etapa de ingesta terminó correctamente en CI #4193. La ejecución global aún estaba en curso; el informe y sus conteos deben revisarse antes de declarar la fase completa: [ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733201382).
- La ingesta parcial se reporta como parcial (sin falsear cobertura regional, familias faltantes ni revisiones pendientes).

## Trabajo P0
1. Preparar un lote base original para los 30 idiomas (sin contenido de terceros).
2. Cada registro debe identificar idioma, ID estable, texto, tipo de muestra, autoría sintética del proyecto, versión y hash.
3. Ejecutar `npm run ingest:own-data --prefix 2` con el registro/paquetes locales completos y un identificador explícito de proyecto.
4. Ejecutar auditoría de ingesta y registrar por idioma: recursos encontrados, documentos, unidades de texto, entradas, revisión y errores.
5. Resolver cualquier discrepancia entre el contrato de salida de Carpeta 1 y el esquema que consume Carpeta 2.

## Criterio de salida
30/30 idiomas con contenido original realmente almacenado e ingerido, integridad comprobada y estado de revisión explícito. Los textos generados por IA son muestras sintéticas originales, no datos humanos ni gold empírico. No contar fixtures regionales históricos como adquisición nueva.

## Evidencia CI al inicio
En integración #4171, build/typecheck y suite de Carpeta 2 pasaron, al igual que la auditoría del corpus sintético histórico. Esto no acredita todavía una ingesta nueva 30/30. [Ver ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732018295).

**Regla del sprint:** construir el lote original y ejecutar la ingesta; no sustituir el trabajo con planes o inventarios.
