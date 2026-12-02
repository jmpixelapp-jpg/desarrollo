# OWN-BASE-DEFINITENESS-REFERENCE-60 — referencia definida e indefinida en 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-definiteness-reference-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron **60 oraciones originales**, dos por cada uno de los 30 idiomas base, con el mismo marco semántico: Mira enciende un farol junto a una puerta.

| Contraste referencial | Registros | Cobertura |
|---|---:|---:|
| Referente definido e identificable | 30 | 30/30 |
| Referente indefinido presentado como nuevo | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Cada frase fue redactada directamente en el idioma objetivo, no traducida en serie desde una frase pivote ni copiada de corpus externos o de terceros.

## Análisis

El lote compara la presentación de un referente identificable frente a la introducción de un nuevo referente discursivo. No presupone que la indefinitud sea siempre no específica ni que todas las lenguas dispongan de artículos.

Se registran estrategias observables en la frase concreta: artículos, demostrativos, numerales, clasificadores, marcas sufijadas, marcas de objeto específico y ausencia de artículo. Una estrategia de una frase no representa el sistema completo de determinación de la lengua.

Cada registro contiene idioma, nombre, tag, escritura y dirección; ID de frase y de pareja contrastiva; estado referencial; oración y sintagma nominal con offsets UTF-16; señal referencial explícita cuando existe; estrategia candidata; procedencia y estados de revisión.

## Verificación reproducible

- Verificador: `scripts/verify-own-definiteness-reference-60.mjs`
- Pruebas: `tests/own-definiteness-reference-60.test.mjs`
- Comando: `npm run verify:definiteness-reference`
- Filas JSONL: 60
- Cobertura: 30/30 idiomas, un ejemplo de cada estado por idioma
- IDs y oraciones únicas: 60 cada uno
- Integridad: offsets de oración, sintagma nominal y señal referencial exactos en UTF-16
- Regresiones: cobertura, escrituras/direcciones, inclusión de marcadores, estrategias, revisión, corrupción de offsets y duplicados

## Límites

Son borradores originales asistidos por IA, no corpus empírico humano, no datos gold, no traducciones certificadas ni recursos aprobados/integrados. La revisión lingüística competente debe confirmar naturalidad, distribución de artículos, lectura definida/indefinida, concordancia, orden y usos dialectales. Los derechos y la privacidad siguen pendientes.

El lote suma únicamente CONTENIDO-30. No incrementa DATA-30, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modificar Carpetas 2 o 3.

## Estado de validación

La generación comprueba las 60 filas, cobertura 30/30, parejas contrastivas, unicidad y spans UTF-16 calculados sobre el texto literal. La verificación de lectura de vuelta, ejecución Node.js, type-check, build, suite completa y GitHub Actions se actualizará únicamente después de observar los resultados correspondientes al commit final.


## Resultado CI de Carpeta 1 — 2026-12-02

Workflow [#46837356450](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46837356450), commit probado `54850ff66feb66bfc479b18b8f9902cacef70513`:

- Type-check y build independiente de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1380/1380 PASS**, cero fallos.
- Verificador DATA-70: `PASS own definiteness/reference: 60 rows; 30/30 languages; definite=30; indefinite=30`.
- SHA-256 del JSONL en ese commit: `e065910c0ba235a51331359aeb4bcf5a38e1bfca298b6a06343c49fbade479c1`.

El workflow global acabó en `failure` por el build independiente de Carpeta 3. Esto no cambia los resultados aprobados de Carpeta 1; no se modificó Carpeta 3. La ejecución corresponde al commit que contenía datos, verificador y pruebas; las actualizaciones posteriores de documentación/comando se registran en commits posteriores y tienen su propia ejecución de CI.
