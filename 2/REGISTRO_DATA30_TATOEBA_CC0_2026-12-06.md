# DATA-30 — Registro de adquisición Tatoeba CC0 y estado de integración

Fecha de ejecución: 2026-12-06 (workflow completado el 2026-12-07 UTC)
Rama de trabajo: `work/data30-cc0-tatoeba-reactivation-20261206`
Pull request: https://github.com/jmpixelapp-jpg/desarrollo/pull/422

## 1. Resultado verificable de adquisición

- Fuente: exportación oficial Tatoeba **CC0-only**: https://downloads.tatoeba.org/exports/sentences_CC0.csv
- Licencia declarada por la fuente: CC0 1.0 Universal.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47726357872
- Resultado: `success`; descarga, preparación de perfiles auxiliares y publicación del artefacto completadas.
- Registros aceptados por el preparador: **86.954** en **20 idiomas base** (no 30). Distribución: en 41.515; ru 23.127; fr 14.202; bn 7.151; uk 393; sv 208; es 37; pl 57; nl 50; de 46; pt 17; da 34; it 19; ar 2; no 5; he 27; ja 2; zh 1; hi 57; más los recuentos restantes reflejados en el manifiesto del artefacto.
- Registros rechazados: **475.361**.
- Registros elegibles para holdout: **8.715**.
- Documentos evaluados en holdout: **8.651**.
- Registros inválidos, duplicados o fuera del holdout dentro de la partición evaluada: **0** en cada una de esas categorías.
- Motivos principales de rechazo: 475.350 fuera del catálogo de 30 idiomas, 7 con posible correo/teléfono y 4 vacíos o demasiado cortos.
- Evaluación agregada del perfil auxiliar: 0,983586 (8.509/8.651 correctos; media macro 0,987847); es una métrica provisional de identificación/perfilado por n-gramas sobre este holdout, **no** una medida de comprensión semántica, razonamiento ni generación.
- Solo cinco idiomas tuvieron perfiles suficientes para evaluación provisional (bn, en, fr, ru, uk); los otros 15 quedaron con perfil insuficiente. La evaluación por idioma es desigual y no valida la cobertura funcional del catálogo.
- El manifiesto registra 0 documentos con etiquetas explícitas de variante regional y 86.954 asignados mediante fallback a idioma base. Por tanto, esta adquisición no acredita cobertura de 97 variantes.

## 2. Artefactos

El workflow publicó el artefacto `tatoeba-cc0-auxiliary-model-and-report-2026-12-03` (ID 16019907061; 606.578 bytes; SHA-256 del ZIP: `780dcb2783b3ec0936f1eca9fafb6824da41ab0869b00bc6bbb485bab0ffec87`).

Contiene:
- `preparation-report.json`
- `character-ngram-profiles.json`

Enlace: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47726357872/artifacts/16019907061

Los datos fuente y perfiles se mantienen como artefactos de entrenamiento privados/no versionados; no se incorporan textos del corpus al repositorio público.

## 3. Límites técnicos importantes

1. El resultado actual es un **modelo auxiliar de perfiles de n-gramas de caracteres**. No es el motor neuronal principal y no sustituye al entrenamiento RNN/otros modelos de Area 3.
2. Tatoeba aporta frases, no corpus narrativo largo anotado. No debe usarse para afirmar que el motor ya comprende historias, resuelve referencias, razona o genera texto de calidad.
3. La asignación por idioma base no equivale a una identificación fiable de variante regional. No se infiere país, región, identidad ni demografía.
4. La métrica de holdout debe interpretarse con cautela: hay idiomas con muy pocos ejemplos y estados `insufficient-training-profile`; el 98,3586 % agregado no valida por sí solo los 30 idiomas.
5. La descarga no cambia automáticamente las compuertas de aceptación de DATA-30 ni el inventario oficial del corpus del producto.

## 4. Política de uso aplicada

Se admite exclusivamente el archivo oficial CC0 indicado, con la URL exacta, licencia `CC0-1.0`, procedencia verificada y operaciones acotadas por la política de Area 2. No se habilita el export general de Tatoeba bajo CC BY 2.0 FR, ni audio, nombres de usuario, datos demográficos, inferencias regionales o scraping general. PleIAs permanece bloqueado.

## 5. Estado de pruebas e integración

- El workflow de adquisición Tatoeba terminó correctamente.
- Las compilaciones/type-check de Areas 1, 2 y 3 y las pruebas de integración cruzada terminaron correctamente en los workflows de integración.
- Dos workflows de integración marcaron fallo porque una prueba de política en `2/tests/own-development-policy.test.mjs` todavía esperaba que Tatoeba estuviera bloqueado (`Missing expected exception`). Esa expectativa quedó corregida en el commit `be552248c421c63035182b72a7d4b0280b8efad6`: ahora verifica la admisión de Tatoeba y deja que las pruebas específicas de la política validen la restricción CC0 exacta.
- La suite amplia de Area 2 tuvo 1 fallo de 1.315; las otras 1.314 pasaron. Las pruebas de Area 3 y las integraciones 1→2→3 reportaron 0 fallos en esos jobs.
- La corrección y este registro están en la rama del PR #422. Deben volver a ejecutarse los checks antes de considerar el PR integrable. No se ha fusionado a `main`.

## 6. Próximos pasos de desarrollo simultáneo

1. Reejecutar y cerrar los checks del PR #422; corregir cualquier fallo residual sin modificar trabajo ajeno en `main`.
2. Incorporar una tarea de preentrenamiento lingüístico no supervisado (predicción del siguiente token/fragmento) separada de los ocho cabezales supervisados; diseñar su interfaz para que pueda consumir texto CC0 sin inventar etiquetas narrativas.
3. Conectar el preentrenamiento al motor neuronal principal solo después de pruebas de fuga de datos, separación train/validation/test por documento, reproducibilidad y evaluación por idioma.
4. Medir cobertura real de los 30 idiomas y 97 variantes con recuentos por idioma/variante, no con fallback automático. Los huecos deben activar adquisición adicional, no estimaciones.
5. Auditar fuentes complementarias una por una. Common Voice es CC0 pero está orientado a voz/transcripciones y requiere su canal oficial de distribución; Universal Dependencies exige auditoría por treebank/licencia; no importar colecciones enteras por una licencia general supuesta.
6. Mantener métricas separadas para adquisición, calidad de corpus, identificación de idioma, comprensión narrativa, razonamiento y generación. Solo datos de evaluación humanos/curados pueden respaldar afirmaciones de comprensión y generación.
7. Registrar cada ejecución, commit, hash, recuentos, exclusiones, errores y próximos pasos en esta bitácora y en la bitácora general del proyecto.

**Estado honesto:** se obtuvo y procesó una fuente externa CC0 real y se generaron perfiles auxiliares reproducibles. El entrenamiento integrado del motor neuronal principal con Tatoeba, la cobertura suficiente de los 30 idiomas/97 variantes y la validación de comprensión/generación siguen pendientes.
