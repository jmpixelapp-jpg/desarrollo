> **ACLARACIÓN DATA-189 — 2026-12-06:** los borradores y estados `pending-native-speaker-review` descritos en este informe son históricos. La evaluación lingüística corresponde al asistente de IA por idioma/tag conforme a DATA-189; no se exige validación humana/nativa. Mantener los textos AI-assisted, no humanos y no gold hasta registrar la evaluación, sin confundir integridad de spans con calidad lingüística.

# DATA-18 — Señales numéricas por escritura y auditoría de spans ampliada

**Fecha:** 2026-12-01  
**Área:** 2 — Inteligencia narrativa  
**Paquete:** 0.12.65  
**Estado:** IMPLEMENTADO; CI DEL ÁREA 2 APROBADA; WORKFLOWS GLOBALES CON FALLOS EXTERNOS  
**Dependencia:** DATA-17 — corpus QA original asistido por IA 30/97  
**Política de contenido:** material original creado dentro del proyecto; cero contenido de terceros.

## 1. Objetivo

DATA-17 ya ejercitaba superficie, estructura, unidades, citas y variantes, pero no exigía un sistema de dígitos específico para cada escritura. DATA-18 añade una señal numérica explícita a cada documento y convierte la detección del sistema previsto en criterio obligatorio de la auditoría. Amplía también la comprobación de offsets para incluir grafemas, citas y candidatos numéricos.

## 2. Dataset actualizado

Se modificaron las 291 filas del recurso QA añadiendo:
- `expectedDigitSystem`: sistema que la auditoría espera detectar para el idioma base.
- Una secuencia numérica original al final del texto, escrita con los dígitos de ese sistema.

El registro contiene el mismo campo por idioma, y el auditor compara ambos contra un mapa interno propio para impedir que un registro modificado silenciosamente cambie el criterio esperado.

| Sistema de dígitos | Idiomas del paquete |
|---|---|
| ASCII | en, es, fr, de, ru, pt, it, ko, nl, ur, tr, pl, sv, id, vi, el, he, uk, ro, cs, da, no |
| Ancho completo | zh, ja |
| Arábigo-índico | ar |
| Devanagari | hi |
| Bengalí | bn |
| Arábigo-índico extendido | fa |
| Tailandés | th |
| Tamil | ta |

Esta tabla representa ocho familias de dígitos ejercitadas por el paquete. No afirma que el repertorio de escritura de un idioma se agote en ellas, que todas las regiones usen exclusivamente esos dígitos ni que los textos estén regionalmente validados.

## 3. Integridad actual del recurso

- Ruta: `2/data/assistant-generated-corpus-pilot/corpus-pilot-30-97.jsonl`
- Filas: 291
- Longitud UTF-8: **265.421 bytes**
- SHA-256: `5860111f524a04e55a6df723b496b8fd83f75f29d80c3273225e91676490c7c9`
- Registro: `2/data/assistant-generated-corpus-pilot/registry.json`

El digest anterior registrado por DATA-17 queda como antecedente histórico; el valor de esta ficha y el registro actual son los vigentes.

## 4. Auditoría ampliada

`scripts/audit-assistant-generated-corpus.mjs` exige ahora que cada fila:
1. Declare el sistema de dígitos esperado por su idioma.
2. Contenga al menos un candidato numérico cuya `digitSystems` incluya ese sistema.
3. Mantenga el texto original y los offsets de los spans.

También valida que cada span devuelto por las capas propias coincida exactamente con `text.slice(start,end)`:
- observaciones de puntos de código;
- clusters de grafema;
- tramos de escritura;
- líneas, párrafos y candidatos de oración;
- unidades textuales;
- spans de cita y candidatos de cita abiertos;
- delimitadores de cita;
- candidatos numéricos.

El resumen informa por idioma y variante los candidatos numéricos, grafemas, citas, spans UTF-16 y resultado de sistema de dígitos esperado. No imprime el cuerpo de los documentos.

## 5. CI reproducible

Workflow Área 2 → 3: [#46698780001](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46698780001).

Resultados del commit `e0c250ecb46492f077bc2c07084e20ee0a71046e`:
- Build/typecheck: **success**.
- Suite de Área 2: **891/891**.
- Comando `audit:assistant-corpus`: **success**.
- Observaciones completas: **291/291**.
- Observaciones parciales: **0**.
- Unidades de texto no procesadas: **0**.
- Puntos de código procesados: **28.693**.
- Spans UTF-16 comprobados: **80.472**.
- Candidatos de oración: **869**.
- Candidatos de unidades textuales: **4.749**.
- Clusters de grafema: **27.342**.
- Spans de cita: **144**.
- Candidatos numéricos: **291/291** con sistema esperado detectado.

Integración real 2 → 3: **15/15**. Workflow cruzado [#46698770831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46698770831): build/typecheck success, Área 2 y auditor success, integración cruzada **21/21**.

Los workflows terminan globalmente en failure por pruebas ajenas a este cambio: Área 1 tests 320, 819, 974 y 976; Área 3 tests 564, 568, 583, 592 y 622. No se modificaron las carpetas 1/ ni 3/.

Reporte íntegro (30 filas por idioma y 97 por variante): `2/reports/assistant-generated-corpus-pilot-30-97-2026-12-01.json`.

## 6. Clasificación y limitaciones

Los 291 documentos siguen siendo `assistant-generated-original-draft`, `humanAuthored:false`, `pending-native-speaker-review`, `not-gold`, `non-human-empirical` y `productIntakeEligible:false`. Los textos de variantes reutilizan el contenido neutral de su idioma base; no son dialectos regionales validados.

La auditoría acredita el funcionamiento técnico de las capas ejercitadas sobre este material QA, no calidad lingüística, representatividad, revisión nativa, gold o adquisición empírica.

## 7. Puertas P0

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Efecto del paquete QA sobre las puertas: `none`.
- Fase de interpretación: **BLOQUEADA**.

No copiar estos documentos al intake productivo ni agregarlos a `manifest.resources`.

## 8. Continuidad

1. Mantener la ejecución automática de `npm run audit:assistant-corpus --prefix 2` en ambos workflows de integración.
2. Ampliar casos QA de signos, comillas, combinantes, sistemas mixtos de dígitos, escrituras y offsets con muestras originales claramente marcadas.
3. Revisar limitaciones de los extractores con pruebas reproducibles; mantener estado partial si no completan.
4. No convertir la cobertura técnica de los borradores en cobertura humana o regional.
5. Seguir priorizando la adquisición de originales humanos propios y la revisión auténtica requerida por las puertas P0, sin inventar firmas ni aprobaciones.


## DATA-18.1 — regresiones numéricas mixtas y offsets parciales

Paquete 0.12.66, suite Área 2 **893/893**, auditor QA success, integración 2→3 15/15 y cruzada 21/21. Los casos nuevos verifican `📚 12/٣٤ y ５６` (secuencia mixta ASCII/árabe y secuencia fullwidth con offsets UTF-16 correctos) y presupuesto de dos candidatos con rango parcial exacto [6,8).

Ficha: `DATA_18_1_MIXED_NUMERAL_REGRESSIONS_0.1.0.md`; reporte de CI: `../reports/DATA-18-1-mixed-numeral-regressions-CI-2026-12-01.json`. No cambia el corpus QA ni las puertas oficiales.


## DATA-19 — ampliación Unicode adversarial por variante

La batería DATA-19 añade sondas independientes para los 97 tags, incluye dakuten/handakuten japoneses (U+3099/U+309A y U+FF9E/U+FF9F) en tablas propias de grafemas/superficie y comprueba particiones UTF-16 exactas, ZWJ, indicadores regionales, combinantes, keycap, saltos de línea, citas, controles bidi y surrogate mal formado.

Resultado CI #46702184915: Área 2 build success; 893/893; auditor success; 97/97 sondas completas, 0 parciales. Se registran 13.907 puntos de código, 31.767 spans, 12.431 grafemas, 291 citas y 291 candidatos numéricos. El workflow se mantiene rojo por errores externos de Área 3 y pruebas de Área 1; no se modificaron esas carpetas.

Ficha: `DATA_19_ADVERSARIAL_UNICODE_STRESS_30_97.md`. Reporte: `../reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`. No hay cambio de cobertura empírica ni de puertas.
