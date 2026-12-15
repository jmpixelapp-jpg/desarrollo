# DATA-30 — ampliación de candidatos Wikisource y verificación de CI

**Fecha:** 2026-12-15  
**Ámbito de cambios:** exclusivamente `2/`  
**Commit de catálogo:** `a605ca8bf02e0ba99981317a2ca57f8e5700e171`

## Cambio práctico realizado

Se amplió `2/data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json` de 1 a 5 candidatos, añadiendo cuatro obras distintas en bengalí, urdu, francés e italiano:

| Idioma | Candidato | Obra / autor | Estado |
|---|---|---|---|
| bn | `bn-kopalkundala-1870` | কপালকুণ্ডলা — Bankim Chandra Chattopadhyay | Pendiente de pin y revisión |
| ur | `ur-bagh-o-bahar-1802` | باغ و بہار — Mir Amman Dihlavi | Pendiente de pin y revisión |
| fr | `fr-notre-dame-de-paris-1831` | Notre-Dame de Paris — Victor Hugo | Pendiente de pin y revisión |
| it | `it-pinocchio-1881` | Le avventure di Pinocchio — Carlo Collodi | Pendiente de pin y revisión |

Se seleccionaron porque el inventario actual de Wikisource tiene una sola obra independiente para estos idiomas. Las páginas públicas de Wikisource permiten verificar la existencia de los textos:
- Bengali: https://bn.wikisource.org/wiki/কপালকুণ্ডলা_(বঙ্কিমচন্দ্র_চট্টোপাধ্যায়,_১৮৭০)
- Urdu: https://ur.wikisource.org/wiki/باغ_و_بہار/مقدمہ_میر_امن_دہلوی
- French: https://fr.wikisource.org/wiki/Notre-Dame_de_Paris
- Italian: https://it.wikisource.org/wiki/Le_avventure_di_Pinocchio

## Salvaguardas conservadas

- Los cuatro registros permanecen en estado `candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review`.
- El cambio no descarga texto, no añade páginas al manifiesto de entrenamiento y no autoriza consumo por optimizadores.
- La siguiente compuerta debe obtener pageId/revisionId exactos, cotejar licencia de transcripción y revisar derechos de la obra/edición por separado.
- El candidato italiano requiere atención especial: la página muestra una licencia de transcripción específica CC BY-SA 3.0 en su ficha, por lo que no debe forzarse la licencia predeterminada CC BY-SA 4.0 sin comprobar el metadato exacto.

## CI observado después del cambio

- [Area 2-3 narrative integration #49533649421](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49533649421): pendiente al consultar, asociado al commit del catálogo.
- [Area 3 Literary Analysis Quality #49533520839](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49533520839): falló en una rama/commit colaborativo distinto. Los 2 fallos fueron pruebas en `3/` relacionadas con el bloqueo operativo de corpus externos en COMPRENSIÓN-30. No se modificó Área 3 ni se cambió su política desde esta tanda.
- Los runs de integración del HEAD siguiente fueron cancelados por commits posteriores; no se consideran aprobados.
- El smoke autoregresivo de DATA-77 en PR #842 seguía en ejecución, sin resultado final. No se cuenta como entrenamiento DATA-30.

## Próxima acción

Ejecutar la fase de descubrimiento metadata-only para los cuatro candidatos y procesar únicamente aquellos que devuelvan pins exactos y licencia coincidente. Después, realizar revisión asistida por IA por obra y edición. Solo entonces se podrán incorporar páginas al manifiesto de adquisición y ejecutar la ruta de entrenamiento multifuente.

**Resultado:** el inventario de candidatos aumentó de 1 a 5 (+4). La adquisición y el entrenamiento no aumentan todavía; no se atribuye cobertura ni mejora neuronal por el mero descubrimiento de candidatos.
