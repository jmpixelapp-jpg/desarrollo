# DATA-177 — resultados de adquisición humana privada en siete idiomas base

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30 / DATA-163  
**Runs:** DATA-163 [47444954850](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47444954850) y revalidación DATA-163 [47454962711](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47454962711); DATA-176 [47446580511](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446580511)

## Resumen

Se confirman siete rutas de adquisición y auditoría técnica en siete idiomas base: `ta`, `es`, `en`, `fr`, `pt`, `it` y `sv`. Los seis primeros proceden del lote DATA-163; el sueco se añadió mediante un adaptador externo Litteraturbanken que descarga el EPUB oficial, prepara un TXT preservando la estructura y utiliza el auditor común `auditHumanTestCorpus`.

| Idioma | Bytes de fuente | Puntos de código | Advertencias | Documentos completos | Parciales | Auditoría |
|---|---:|---:|---:|---:|---:|---|
| `ta` | 242.149 | 90.253 | 33 | 1 | 0 | passed |
| `es` | 398.336 | 387.660 | 54 | 1 | 0 | passed |
| `en` | 169.479 | 169.137 | 26 | 1 | 0 | passed |
| `fr` | 207.502 | 198.439 | 27 | 1 | 0 | passed |
| `pt` | 371.322 | 364.716 | 52 | 1 | 0 | passed |
| `it` | 147.852 | 146.677 | 27 | 1 | 0 | passed |
| `sv` | 537.412 | 404.527 | 52 | 1 | 0 | passed |
| **Total de los siete recorridos** | **2.074.052** | **1.761.409** | **271** | **7** | **0** | **7/7** |

Los tamaños de fuente de `sv` corresponden al archivo EPUB; los bytes preparados (428.103) se miden aparte y no se suman nuevamente a la columna de bytes de fuente. `sv` aporta 20 documentos XHTML del spine al preparar un solo documento de corpus de prueba.



## Revalidación de reproducibilidad — DATA-163 [run 47454962711](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47454962711)

**Resultado:** workflow `success` el 4 de diciembre de 2026; build de Área 2, pruebas específicas del auditor/guardas, seis adquisiciones individuales, resumen agregado y limpieza de los workspaces privados completados correctamente.

El job repitió las seis fuentes de `ta`, `es`, `en`, `fr`, `pt` e `it`. Cada una volvió a producir un documento completo, cero parciales, SHA-256 verificado y auditoría `passed`. Las métricas de esta repetición coinciden con DATA-174:

- 6 documentos completos en 6 idiomas base, sin duplicarlos como nuevas unidades de cobertura.
- 1.356.882 puntos de código observados y 1.536.640 bytes de fuente.
- 219 advertencias agregadas, conservadas para triage; no se eliminaron ni se reinterpretaron como errores o aprobaciones.
- La cobertura individual siguió `incomplete`: 6/30 idiomas base y 6/97 tags en el recorrido de seis fuentes; ninguna variante regional se infirió.
- Los textos estuvieron en staging privado efímero y se eliminaron al terminar el job. El resumen persistido no contiene pasajes ni hashes privados.

Esta reejecución aporta evidencia de repetibilidad del recorrido técnico en el commit `e55185d3507cc61faaa632c6d251f7a21527b441`; **no** suma otras seis obras, no incorpora material al inventario DATA-30, no habilita entrenamiento y no cambia G-DATA-30/G-EXTRACT-30. El sueco `sv` de la tabla de siete idiomas procede de la ejecución separada DATA-176, no de este workflow DATA-163.

## Resultado DATA-176 específico del sueco

- Obra: *Jerusalem I. I Dalarne*; autora Selma Lagerlöf; edición Albert Bonniers, Stockholm, 1901.
- Fuente: enlace EPUB oficial de Litteraturbanken, licencia CC0 declarada en la ficha específica del e-book.
- CI: [47446580511](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446580511), workflow `success`.
- Build de Área 2: success. Suite de auditoría/guardas DATA-163: 10/10 pass.
- EPUB: HTTP 200, tipo `application/epub+zip`, 537.412 bytes; OPF validado; idioma `sv`; título/autora concordantes; 20 documentos en el spine.
- Preparación: TXT UTF-8 de 428.103 bytes, 404.527 puntos de código, párrafos y límites semánticos preservados.
- Auditoría: `auditStatus=passed`, `coverageStatus=incomplete`, 1 recurso, 1 texto distinto, 1 documento completo, 0 parciales, 0 omisiones, SHA-256 verificado y 52 advertencias.
- Observación por capas: 2 límites heurísticos de dirección, 2 límites de perfil lingüístico, 2 límites punto/unidad frente a palabra, 2 límites de observación de escritura y 44 advertencias de otras capas.
- Staging: TXT, manifiesto y hashes se guardaron en el workspace privado temporal; limpieza final success. El resumen de CI no publica pasajes ni el digest.

## Interpretación y límites

El `passed` de DATA-163 significa que la adquisición, la integridad, el contrato documental y el observador finalizaron como estaba configurado. No es una certificación de lectura nativa ni gold. Las 271 advertencias de los siete recorridos requieren triage; no deben eliminarse automáticamente para mejorar métricas.

Las siete muestras demuestran siete rutas privadas de adquisición técnica, no un corpus humano persistente 7/30 ni la cobertura de todos los registros, géneros o dialectos. Cada informe individual mantiene `coverageStatus=incomplete`. El tag sueco probado es `sv`; no se infieren variantes regionales.

Los informes y catálogos persistentes guardan únicamente metadatos, procedencia, licencia, métricas agregadas y estado de auditoría. El contenido textual, los archivos descargados, hashes y paths privados no se incorporan al repositorio.

## Próximos pasos

1. Clasificar las 271 advertencias por idioma y por capa; priorizar OCR/superficie, ajuste de perfil, dirección y segmentación, sin modificar la transcripción original.
2. Reunir fuentes humanas con licencias/ediciones verificables para los 23 idiomas base restantes y preparar adaptadores específicos cuando el proveedor no sea GitHub.
3. Para cada fuente, separar obra, edición y transcripción; registrar jurisdicción, autoría, editor/traductor si los hay, fecha de recuperación, bytes, SHA-256 privado, método de preparación y resultado del auditor.
4. No promover muestras de prueba a DATA-30, entrenamiento, producto, runtime o gold. Mantener `G-DATA-30`, `G-EXTRACT-30` y COMPRENSIÓN-30 sin cambios.

## Referencias y artefactos

- DATA-163 seis idiomas: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47444954850
- DATA-176 sueco: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446580511
- Fuente oficial Litteraturbanken/CC0: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemI/
- EPUB oficial: https://litteraturbanken.se/txt/epub/Lagerl%C3%B6fS_JerusalemI.epub
- Registro externo privado: `2/data/human-test-corpus/verified-external-source-catalog.json`
- Ficha de la muestra sueca: `2/docs/DATA_176_SWEDISH_JERUSALEM_I_CC0_EPUB_PRIVATE_SOURCE.md`

Los gates de DATA-30 no cambian y la comprensión multilingüe sigue bloqueada.
