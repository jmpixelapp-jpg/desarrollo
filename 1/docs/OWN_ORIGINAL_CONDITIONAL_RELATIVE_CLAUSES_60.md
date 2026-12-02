# OWN-BASE-CONDITIONAL-RELATIVE-CLAUSES-60 — contenido original para 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-conditional-relative-clauses-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron **60 registros**, exactamente dos por cada uno de los 30 idiomas base:

| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Condicional abierto (no contrafactual) | 30 | 30/30 |
| Cláusula relativa restrictiva | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Cada oración fue compuesta para su lengua objetivo. No se usó una frase pivote traducida en serie ni se incorporó material de corpus o de terceros.

## Anotación y contrato

Cada fila incluye idioma/tag, nombre, escritura ISO 15924, dirección, ID, familia, clase, relación, concepto, oración, spans y procedencia.

- **Condicional abierto:** se anotan la cláusula condicionante, el marcador explícito o morfológico y la consecuencia. No representa una condición contrafactual ni una regla universal de la lengua.
- **Relativa restrictiva:** se anota la cláusula que restringe la referencia y su antecedente nominal. Se conserva el orden prenominal o posnominal de la lengua.

Todos los offsets se calculan y verifican en unidades UTF-16 de JavaScript sobre la oración literal. Los metadatos RTL se preservan para árabe, persa, hebreo y urdu; también se conservan las escrituras múltiples declaradas para japonés y coreano.

## Verificación reproducible

- Verificador: `scripts/verify-own-conditional-relative-clauses-60.mjs`
- Pruebas: `tests/own-conditional-relative-clauses-60.test.mjs`
- Comando: `npm run verify:conditional-relative`
- Filas JSONL: 60
- IDs únicos: 60
- Oraciones únicas: 60
- Cobertura: 30/30 idiomas
- Spans comprobados: cláusula, marcador, consecuencia, relativa y antecedente
- Pruebas de regresión: cobertura, metadatos de escritura/dirección, offsets UTF-16, orden relativo, procedencia y corrupción deliberada

## Límites

Son borradores originales asistidos por IA, no corpus humano/empírico, no datos gold, no material revisado por hablantes nativos, no traducciones certificadas y no recursos integrados. La verificación estructural demuestra consistencia del archivo, unicidad y offsets; **no** demuestra naturalidad, gramaticalidad preferida, aceptabilidad dialectal ni análisis correcto en cada lengua. Es necesaria revisión competente por idioma y variante, además de revisión de derechos y privacidad.

El lote suma únicamente CONTENIDO-30. No cambia DATA-30, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modificar Carpetas 2 o 3.

## CI

La ejecución de type-check/build, suite y el workflow global debe documentarse únicamente después de observar el resultado del commit exacto. Hasta entonces, el estado de CI queda pendiente.


## Prevalidación de recuperación desde main — 2026-12-02

Se volvió a recuperar el JSONL publicado y se verificó su contenido: **60 filas JSONL parseables, 30/30 idiomas, 30 condicionales abiertos, 30 relativas restrictivas, 60 IDs únicos, 60 oraciones únicas y cero errores de metadatos, procedencia, estados o spans UTF-16**. Se confirmó también la presencia del script, el archivo de ocho pruebas y el comando `verify:conditional-relative` en `package.json`.

Esta prevalidación de lectura/estructura no equivale a ejecutar Node.js, type-check, build, suite completa ni GitHub Actions. **CI de DATA-67 permanece pendiente de resultado observable**; no marcar como aprobado hasta disponer del workflow del commit final.


## Corrección posterior del verificador — 2026-12-02

La revisión CI del 2026-12-02 detectó que el verificador exigía la subcadena literal `no como contrafactual`, mientras que las 30 notas de los datos dicen `no se etiqueta como contrafactual`. Los ejemplos, sus spans UTF-16 y el resto de controles no eran el problema; el criterio del verificador no coincidía con los datos que se habían generado. Se corrigió la expresión de comprobación para exigir la formulación efectivamente registrada. Commit de corrección: `787b7842209ca89932e470d4592a2f2ebde537e9`. El resultado de la nueva suite/CI de ese commit debe confirmarse por separado antes de marcar la reparación como aprobada.
