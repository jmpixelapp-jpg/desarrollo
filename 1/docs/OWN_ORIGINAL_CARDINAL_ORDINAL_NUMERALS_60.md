# OWN-BASE-CARDINAL-ORDINAL-NUMERALS-60 — 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-cardinal-ordinal-numerals-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron **60 oraciones originales**, dos por cada uno de los 30 idiomas base:

| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Conteo cardinal de cuatro faroles | 30 | 30/30 |
| Expresión ordinal de tercer farol | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Las oraciones se redactaron directamente en cada idioma. No se tradujo una frase pivote en serie ni se copió contenido de terceros.

## Distinción frente a datos existentes

Este lote no repite los ejemplos anteriores de concordancia nominal/verbal ni la cuantificación escalar de cantidad pequeña/restringida. Registra expresiones cardinales de conteo y ordinales de rango. Los clasificadores/unidades de conteo se anotan únicamente donde aparecen en la frase concreta; no se asume que todas las lenguas los tengan ni que sean obligatorios en todos los contextos.

## Anotación

Cada fila contiene idioma/tag, escritura ISO 15924, dirección, ID, clase, oración, valor numérico, expresiones y spans UTF-16, metadatos de autoría y estados.

- **Cardinal:** valor cuatro, numeral, nombre contado, expresión de conteo y, cuando está presente, clasificador o unidad de conteo.
- **Ordinal:** valor de rango tres, expresión ordinal y nombre al que asigna posición.

Los ejemplos representan una sola construcción candidata por idioma; no constituyen paradigmas completos ni describen todas las variantes o reglas de numerales de esa lengua.

## Verificación reproducible

- Verificador: `scripts/verify-own-cardinal-ordinal-numerals-60.mjs`
- Pruebas: `tests/own-cardinal-ordinal-numerals-60.test.mjs`
- Comando: `npm run verify:cardinal-ordinal`
- Filas JSONL: 60
- IDs y oraciones únicas: 60 cada uno
- Cobertura: 30/30 idiomas, una muestra de cada clase
- Integridad: spans UTF-16 de oración, numeral, clasificador opcional, nombre contado y expresión ordinal
- Regresiones: cobertura, metadatos de escritura/dirección, valores numéricos, orden de componentes, procedencia y offsets corruptos

## Límites

Son borradores asistidos por IA, no corpus humano/empírico, no gold, no recursos aprobados ni paquetes integrados. La revisión por hablantes competentes debe confirmar morfología numeral, concordancia, uso de clasificadores, forma ordinal, orden, naturalidad y preferencias regionales. Los derechos y la privacidad siguen pendientes.

El lote suma únicamente CONTENIDO-30. No incrementa DATA-30, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modificar Carpetas 2 o 3.

## Resultado de lectura de vuelta desde main — 2026-12-02

Se recuperó el JSONL publicado y se comprobaron **60 filas parseables, 30/30 idiomas, 30 cardinales, 30 ordinales, 60 IDs únicos, 60 oraciones únicas y cero errores detectados en los spans revisados, dirección/script, procedencia o estados**. Se anotaron clasificadores/unidades de conteo en seis construcciones concretas (zh, ja, ko, bn, vi, th); su clasificación y naturalidad siguen pendientes de revisión competente.

La comprobación se realizó sobre los bytes recuperados de GitHub mediante lectura de vuelta y auditoría estructural. No equivale a ejecutar Node.js, type-check, build, la suite completa o GitHub Actions. **CI de DATA-69 permanece pendiente de resultado observable**.
