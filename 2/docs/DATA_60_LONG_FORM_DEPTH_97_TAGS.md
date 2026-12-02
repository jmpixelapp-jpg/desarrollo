# DATA-60 — desarrollo real de las 97 narraciones extendidas

**Fecha:** 2026-12-02 · **Área:** `2/` · **Prioridad:** DATA-30 P0.

## Hallazgo corregido

La auditoría del lote DATA-59 encontró que las 30 narraciones largas de los códigos base tenían tres párrafos, pero las 67 regionales tenían un único párrafo pese a figurar como `original-variant-long-form`. El nombre del género no demostraba profundidad estructural.

## Producción de texto

Se incorporaron **dos párrafos originales nuevos a cada una de las 67 narraciones regionales**, compuestos directamente en el idioma del registro y con continuación propia para el tag. Se conservó el primer párrafo original, el identificador estable y la procedencia. La revisión de cada documento regional modificado pasa de 0 a 1.

La verificación estructural sobre el lote actualizado confirma:

- 485 documentos únicos, sin alterar el número de registros.
- 30 idiomas base y 97 tags.
- 97 narraciones largas: 30 base + 67 regionales.
- 3 párrafos por narración: mínimo 3, máximo 3, promedio 3.
- 134 párrafos nuevos (dos para cada uno de los 67 tags regionales).
- 485 cuerpos de texto distintos.

## Cambios funcionales

- El ejecutor ahora exige cinco documentos para cada uno de los 97 tags. La regla regional antigua esperaba cuatro y rechazaba el nuevo lote.
- La prueba agregada regional ahora multiplica por cinco, en coherencia con las cinco comprobaciones de género individuales.
- Cada recibo de adquisición incluye `paragraphCount`; el resumen añade `longFormStructure` con total, mínimo, máximo y promedio de párrafos.
- El registro sustituye el campo incorrecto `documentsPerLanguage: 4` por `documentsPerTag: 5` y registra la cobertura larga.
- Versión del paquete Área 2: **0.25.0**. No se añadieron dependencias ni herramientas de terceros.

## Verificación y límites

La ejecución DATA-59 [46827030920](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46827030920) confirmó typecheck/build de Área 2 y auditoría QA, pero falló los dos tests DATA-59: el ejecutor rechazó `en-US` al esperar cuatro documentos y la prueba regional agregada multiplicaba por cuatro. El typecheck independiente de Área 3 también falló; esta entrega no modifica esa carpeta.

**CI DATA-60 confirmado:** run [46828799383](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46828799383), HEAD `366240bd787b972ac66dced69619b249e328f063`: 485/485 escritos completos, 0 parciales, 142.271 unidades procesadas, 0 conflictos de escritura y 0 de dirección; suite de Área 2 1.021/1.021 pass (0 fail); typecheck/build independiente de Área 2 success; auditoría QA 30 idiomas / 97 variantes success. El workflow global concluyó failure porque el typecheck/build independiente de Área 3 falló; los tests de Área 3 y la integración real se omitieron por esa dependencia. Área 3 no fue modificada.

Los textos son contenido original del proyecto creado con asistencia de IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold` y `productIntakeEligible:false`. No se incorporó contenido de terceros. La estructura en tres párrafos no certifica dialecto, naturalidad regional, gramática ni extracción narrativa completa. `G-DATA-30` y `G-EXTRACT-30` permanecen sin cambios; la interpretación sigue BLOQUEADA.
