# OWN-BASE-DIRECT-WH-REASON-MANNER-60 — preguntas directas de razón y manera en 30 idiomas

**Fecha:** 2026-12-02 · **Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-direct-wh-reason-manner-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Auditoría de novedad

DATA-71 y DATA-72 contienen preguntas directas de agente, ubicación, objeto y tiempo. Este lote completa dos funciones adicionales: razón/causa (*por qué*) y manera/método (*cómo*). No reutiliza preguntas polares o indirectas y tampoco clasifica como interrogativo una cláusula subordinada de finalidad.

## Contenido incorporado

Se añadieron **60 preguntas directas originales**, dos por cada uno de los 30 idiomas base:

| Función interrogativa | Registros | Cobertura |
|---|---:|---:|
| Razón o causa (*por qué*) | 30 | 30/30 |
| Manera o método (*cómo*) | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Los marcos semánticos identifican por qué el guardián cerró la puerta y cómo Mira reparó el farol. Las expresiones se redactaron directamente en el idioma objetivo, sin traducción serial desde una oración pivote ni copia de textos/datasets de terceros.

## Anotación

Cada registro incluye perfil canónico de idioma/escritura/dirección, función semántica, tipo de respuesta esperada, oración, expresión interrogativa, posición superficial y offsets UTF-16. La expresión completa puede incluir más de una palabra. La posición (`initial`, `medial`, `final`) describe solo la pregunta anotada; no se generaliza como regla del idioma.

La interpretación de causa o método es candidata. En ciertos idiomas las expresiones interrogativas pueden tener más de una lectura pragmática; se exige revisión competente antes de asignar equivalencias o promover los registros.

## Verificación reproducible

- Verificador: `scripts/verify-own-direct-wh-reason-manner-60.mjs`
- Pruebas: `tests/own-direct-wh-reason-manner-60.test.mjs`
- Comando: `npm run verify:direct-wh-reason-manner`
- Filas: 60; cobertura: 30/30; 30 preguntas de razón y 30 de manera
- IDs y oraciones únicas: 60 cada uno
- Integridad: offsets UTF-16 de oración y expresión interrogativa
- Diez pruebas: cobertura, escritura/dirección, roles, posiciones, naturaleza directa, procedencia y corrupción de spans

## Límites

Son borradores originales asistidos por IA, no corpus empírico humano, no datos gold, no traducciones certificadas ni recursos aprobados/integrados. La naturalidad, el alcance, la segmentación, el registro y la variación regional requieren revisión de hablantes competentes. Derechos y privacidad siguen pendientes.

El lote suma únicamente CONTENIDO-30. No incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modificar Carpetas 2 o 3.

## Estado de validación

La prevalidación confirma 60 preguntas, 30/30 idiomas, 30 por función, IDs/oraciones únicas y spans UTF-16 exactos. La lectura de vuelta, ejecución Node.js, type-check, build, suite y GitHub Actions se registrarán tras observar los resultados del commit exacto.


## Resultado CI — DATA-73/DATA-74 en Carpeta 1 (2026-12-02)

Workflow [#46839951774](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839951774), commit probado `a4dbee6b47a5cf31da7c7a9218864fafd993411b`:

- Type-check y build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1420/1420 PASS**, cero fallos.
- DATA-73: verificador **PASS**, 60 registros, 30/30 idiomas, 30 pasado contrafactual + 30 hipotético remoto. SHA-256: `e0c2be901f6b0175e086af6f186288ee3e00fac2a556cb7f3c59f65767c5f933`.
- DATA-74: verificador **PASS**, 60 preguntas, 30/30 idiomas, 30 de razón + 30 de manera. SHA-256: `a251cdfa1ca227b0c0039a5914ffe5ddd342e7b9db1e15d8485d09d7292d16ae`.

El workflow global terminó en `failure` exclusivamente en el paso independiente `Type-check and build Folder 3 independently`. Carpeta 1 ya completó build y suite satisfactoriamente; no se modificaron Carpetas 2 o 3. Los datos permanecen como borradores candidatos pendientes de revisión competente, derechos y privacidad, no corpus humano, no gold y no integrados.
