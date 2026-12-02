# OWN-BASE-COUNTERFACTUAL-HYPOTHETICAL-60 — condicionales contrafactuales e hipotéticos en 30 idiomas

**Fecha:** 2026-12-02 · **Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-counterfactual-hypothetical-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Auditoría de novedad

DATA-67 contiene condicionales abiertos y los define expresamente como no contrafactuales. Este lote añade dos interpretaciones diferentes: alternativas contrarias a un hecho pasado asumido y situaciones remotas/hipotéticas. No cambia la etiqueta de condicional abierto existente; utiliza relaciones y estados candidatos separados.

## Contenido incorporado

Se añadieron **60 oraciones originales**, dos por idioma base:

| Clase | Registros | Cobertura |
|---|---:|---:|
| Condicional pasado contrafactual candidato | 30 | 30/30 |
| Condicional hipotético remoto candidato | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Los ejemplos de pasado expresan la alternativa «si el guardián hubiera revisado el cerrojo, la puerta no se habría abierto». Los hipotéticos plantean «si Mira tuviera una barca pequeña, cruzaría la bahía antes del amanecer». Se redactaron directamente en cada idioma objetivo, sin traducción serial ni copia de corpus o textos de terceros.

## Anotación

Cada fila conserva perfil de idioma, escritura/dirección, clase y relación condicional, oración, cláusula de condición, cláusula de consecuencia, señal condicional, forma candidata del resultado y offsets UTF-16.

«Contrafactual» y «remoto» son hipótesis interpretativas para la frase concreta, no una taxonomía exhaustiva de cada lengua. Los idiomas pueden expresar estos matices con partículas, morfología, combinaciones verbales, orden o contexto. La clase remota no implica que la premisa sea falsa en el mundo real.

## Verificación reproducible

- Verificador: `scripts/verify-own-counterfactual-hypothetical-60.mjs`
- Pruebas: `tests/own-counterfactual-hypothetical-60.test.mjs`
- Comando: `npm run verify:counterfactual-hypothetical`
- Filas: 60; cobertura: 30/30; 30 ejemplos de cada clase
- IDs y oraciones únicas: 60 cada uno
- Integridad: offsets UTF-16 de oración, cláusulas y señales
- Diez pruebas: cobertura, escritura/dirección, distinción frente al condicional abierto, límites de señales, orden de cláusulas, procedencia, estados y corrupción deliberada

## Límites

Son borradores originales asistidos por IA, no corpus empírico humano, no datos gold, no traducciones certificadas ni recursos aprobados/integrados. Naturalidad, elección de tiempo/modo, fuerza contrafactual, distancia modal y segmentación requieren revisión de hablantes competentes de cada idioma y variante. Derechos y privacidad siguen pendientes.

El lote suma únicamente CONTENIDO-30. No incrementa DATA-30, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modificar Carpetas 2 o 3.

## Estado de validación

La generación confirma 60 filas, 30/30 idiomas, 30 ejemplos por clase, IDs/oraciones únicas y offsets UTF-16 exactos. Lectura de vuelta, Node.js, type-check, build, suite y GitHub Actions se documentarán solo tras observar los resultados correspondientes al commit final.


## Resultado CI — DATA-73/DATA-74 en Carpeta 1 (2026-12-02)

Workflow [#46839951774](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839951774), commit probado `a4dbee6b47a5cf31da7c7a9218864fafd993411b`:

- Type-check y build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1420/1420 PASS**, cero fallos.
- DATA-73: verificador **PASS**, 60 registros, 30/30 idiomas, 30 pasado contrafactual + 30 hipotético remoto. SHA-256: `e0c2be901f6b0175e086af6f186288ee3e00fac2a556cb7f3c59f65767c5f933`.
- DATA-74: verificador **PASS**, 60 preguntas, 30/30 idiomas, 30 de razón + 30 de manera. SHA-256: `a251cdfa1ca227b0c0039a5914ffe5ddd342e7b9db1e15d8485d09d7292d16ae`.

El workflow global terminó en `failure` exclusivamente en el paso independiente `Type-check and build Folder 3 independently`. Carpeta 1 ya completó build y suite satisfactoriamente; no se modificaron Carpetas 2 o 3. Los datos permanecen como borradores candidatos pendientes de revisión competente, derechos y privacidad, no corpus humano, no gold y no integrados.
