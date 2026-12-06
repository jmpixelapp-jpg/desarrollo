> **AVISO DE VIGENCIA — 2026-12-06:** este informe es un registro histórico del 3 de diciembre. Sus afirmaciones de que todo entrenamiento externo está prohibido o de que cualquier adquisición requiere una nueva excepción quedaron parcialmente supersedidas: el propietario autorizó después entrenamiento estadístico y neuronal privado propio con las 30 fuentes exactas de la allowlist. Las fuentes fuera de esa lista continúan bloqueadas. Ver `PROJECT_PERMISSIONS.md`, `AGENTS.md` y [autorización neuronal](RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md). Los demás resultados técnicos y limitaciones descritos aquí conservan su carácter histórico.

# Corte operativo de RUNTIME-30 — 2026-12-03

## Alcance

Este corte distingue ejecución de runtime, adquisición externa, entrenamiento estadístico, persistencia local y validación lingüística. No se suman entre sí para inflar un porcentaje único.

## Evidencia de ejecución del runtime

En el commit `0fc980fc00b284a7d882b34116d12a82f8602914`, el workflow `Area 1 runtime and corpus preparation` (`47254154374`) completó correctamente las matrices RUNTIME-30 con Node.js 26 en:

- `windows-latest`: éxito.
- `macos-latest`: éxito.
- `ubuntu-latest`: éxito.

Los tres trabajos completaron instalación, comprobación de tipos, compilación TypeScript, auditorías Unicode y pruebas de runtime multilingüe, codificación y conformidad Unicode. Esta evidencia cubre la matriz de ejecución de esos trabajos; no sustituye una revisión lingüística gold ni certifica por sí sola otros motores de ejecución como Android WebView o Electron.

El workflow `Windows private corpus launcher` (`47254154465`) también terminó con éxito. Su prueba usa un ejecutable npm simulado para verificar el paso de argumentos y las rutas con espacios. **No descarga ni adquiere corpus reales.**

## Evidencia de adquisición y entrenamiento estadístico

El informe `INFORME_ESTADO_CORPUS_EXTERNO_2026-12-03.md` registra el workflow live `47147924209`:

- 115.414 registros Tatoeba adquiridos, auditados, leídos y usados por el entrenador.
- Datos presentes en 30/30 idiomas: 28 idiomas con 4.000 registros, urdu con 2.840 y tamil con 574.
- Auditoría: `pass`, cero incidencias; manifiesto de 30 archivos y lector con SHA-256 coincidente.
- Perfil: `hashed-unicode-character-ngram-frequency-profile`, 30 idiomas, SHA-256 `37355f981d22afbbee517f7f97bd95ef5bf03398d4d0854f1e4567cc8cdb9c17`.
- Tipo de entrenamiento: frecuencias de n-gramas de caracteres Unicode. No es un modelo neuronal, traductor ni modelo semántico.

**Retención:** runner temporal. El workflow no guardó los corpus en Git, no publicó un artefacto ni logró persistencia local. Por tanto, la adquisición/entrenamiento temporal 30/30 sí está acreditada, pero la copia privada persistente en el equipo del proyecto sigue pendiente.

## Cobertura que aún no debe declararse completa

- La segmentación de palabras de chino, japonés, tailandés y vietnamita permanece parcial sin léxicos propios aprobados para la variante exacta. La implementación preserva el texto y no inventa límites.
- Las muestras integradas permiten probar los 30 idiomas y 97 tags catalogados, offsets y reconstrucción exacta; no son un corpus gold ni una aprobación por hablantes nativos.
- La disponibilidad del catálogo Common Voice es metadato de descubrimiento, no descarga ni importación de paquetes.
- La adquisición UD usa cinco variantes y perfiles privados basados en hashes; su uso en runtime/distribución continúa condicionado por la revisión de licencia y privacidad documentada en `UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md`.
- Las pruebas del runtime no equivalen a comprensión narrativa profunda, análisis semántico, morfosintaxis validada ni paridad completa en todos los hosts.

## Comando de verificación focalizada

Se añadió a `1/package.json`:

```sh
npm run verify:runtime-30
```

Este comando compila TypeScript y ejecuta las pruebas integradas de los 30 idiomas, puntuación y runtime de documentos. El commit que incorpora el alias es `54877cbb57d1b65b2db379142b2d7a980c9f2e34`. La ejecución de ese nuevo alias queda pendiente de su CI posterior al commit; no se afirma que ya haya corrido localmente.

## Secuencia anterior — archivada y no ejecutable

Las instrucciones de esta sección que recomendaban ejecutar ADQUIRIR_30_IDIOMAS.bat, guardar corpus Tatoeba/UD o repetir adquisiciones externas quedaron revocadas el 3 de diciembre de 2026 por la política OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03 de /AGENTS.md. No ejecutar esos pasos ni reactivar workflows antiguos. Las métricas y perfiles externos citados en las secciones históricas de este documento se conservan solo como registro; no autorizan su persistencia, evaluación, entrenamiento ni integración actual.

El desarrollo vigente de Área 1 continúa mediante código, reglas y recursos originales; pruebas con fixtures propios o sintéticos; y consulta externa lícita únicamente como referencia de estudio. Los resultados de CI prueban contratos y ejecución técnica, pero no equivalen a validación lingüística gold ni a aprobación por hablantes nativos.

**Criterio de cierre vigente (2026-12-03):** informar por separado (1) integración técnica del runtime, (2) cobertura lingüística demostrada por idioma y variante, y (3) validación humana/gold. No declarar RUNTIME-30 completo solo por catálogo, fixtures, perfiles estadísticos o compilación. La segmentación de palabras de chino, japonés, tailandés y vietnamita permanece parcial mientras no existan recursos léxicos propios aprobados y pruebas suficientes; el motor debe abstenerse de inventar límites.


## Nueva validación integral confirmada — 2026-12-04 UTC

El workflow de Área 1 `47254553693`, sobre el commit `6a4038094ae8fc15d00d52d1a86abfcfda18c8d2`, completó su trabajo de TypeScript/QA con **2.212 pruebas aprobadas y cero fallos**. El log registra explícitamente:

- `# tests 2212`
- `# pass 2212`
- `# fail 0`
- Prueba pública `RUNTIME-30 public document processor resolves all 97 catalogued locale tags`: aprobada.
- Prueba de segmentación de bajo nivel para las 97 etiquetas sin fallback silencioso: aprobada.
- Auditoría de los 30 paquetes de idioma y verificación de muestras originales: aprobadas.

En la misma ejecución, las matrices Node.js 26 de `windows-latest` y `ubuntu-latest` finalizaron en `success`. En la última consulta de estado, el trabajo `macos-latest` seguía en cola; por ello, esta nueva ejecución no se registra como matriz completa de tres sistemas.

La integración cruzada de Áreas 1–3 `47254553743`, sobre el mismo commit, finalizó en `success`: compilación de las tres áreas, ingestión de recursos propios originales de Área 1 hacia Área 2, interpretación de borradores sintéticos en los 30 idiomas por Área 3, suites unitarias y pruebas de integración real entre áreas.

Esta evidencia demuestra consistencia técnica de las APIs y contratos probados; no reemplaza revisión humana nativa, corpus gold, detección automática ni aprobación de recursos léxicos pendientes.

## DATA-181 — recuperación de UD sin repetir Tatoeba

Se añadió `1/REINTENTAR_UD_30_IDIOMAS.bat` para el caso específico en que Tatoeba ya quedó preparado en el PC, pero UD falló. El iniciador ejecuta `-ReuseExistingTatoeba -IncludeUdWordSegmentation`; el PowerShell realiza el preflight de 30/30, resumen, conteos y SHA-256 antes de reutilizar Tatoeba y volver a intentar únicamente los cinco paquetes UD train-only. Si el corpus Tatoeba no está completo o no pasa integridad, se detiene sin seguir.

El workflow Windows [47255434451](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47255434451), commit `3fbf38a1c39f0d617ab90db62cb54583ad14a3d3`, terminó en `success`. La prueba confirma con npm simulado el orden instalación → preflight Tatoeba → reutilización → UD train-only, conserva la ruta privada con espacios y no descarga corpus reales. La persistencia local continúa pendiente de ejecución en el PC del propietario.


## DATA-182 — comprobación local de Tatoeba sin mutación

Se añadió `1/VERIFICAR_TATOEBA_30.bat` para comprobar una adquisición existente sin descargar, reentrenar ni modificar corpus. Ejecuta `--reuse-existing-tatoeba --preflight-reuse-only` sobre la carpeta privada elegida y requiere 30/30, auditoría, manifiesto, conteos y SHA-256 íntegros. La prueba de CI usa npm simulado; solo acredita el forwarding del iniciador. La persistencia real y el resultado `reuse-preflight-passed` requieren ejecución en el PC propietario.


## Revalidación completa y DATA-182 — 2026-12-04 UTC

### Área 1 / RUNTIME-30

Workflow [47255923270](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47255923270), commit `f9b78f0deb6dc30edce5b06f7969a1b0e88d8c06`: **success**. Pasaron type-check/build, la suite completa de Área 1 (**2.212 pruebas, 2.212 pass, 0 fail**), auditoría de paquetes propios, muestras originales y preflight de consultas. Las matrices Node.js 26 terminaron en `success` para Windows, macOS y Ubuntu.

El paso de adquisición live quedó omitido en este workflow; no se usó para afirmar descarga ni persistencia. La adquisición Tatoeba temporal previamente reportada en DATA-138 sigue separada de esta ejecución.

### Integración real de Áreas 1–3

En el job de [Cross-area contract integration 47255926271](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47255926271), todos los 19 pasos reportados terminaron `success`, incluidos:

- Área 1: **2.212/2.212**.
- Área 2: **1.255/1.255**.
- Área 3: **2.564/2.564**.
- Integración real entre áreas: **23/23**.
- Auditoría de corpus QA original: 30 idiomas / 97 variantes.

**Caveat de CI:** GitHub informó el estado global del workflow como `cancelled` aunque el job y sus pasos finalizaron con conclusión `success`. Por rigor, esta evidencia se describe por resultados de cada paso y no se etiqueta el workflow entero como `success`. La integración cruzada previa [47254553743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47254553743) sí había terminado con conclusión global `success`.

### DATA-182 — verificador local de Tatoeba

Workflow Windows [47256007790](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47256007790), commit `df8586c5169d1c5377d00db66985c228db70889c`: **success, 15/15 pasos**. Se comprobaron los tres accesos de un clic: adquisición inicial, reintento UD con preflight de Tatoeba y verificación de Tatoeba solo lectura. También pasaron las protecciones de rutas privadas, rechazo del repositorio como OutputRoot y detención de Common Voice cuando falla el preflight.

En particular, `VERIFICAR_TATOEBA_30.bat` transmite `--reuse-existing-tatoeba --preflight-reuse-only`, el parámetro OutputRoot completo y no solicita adquisición, entrenamiento, overwrite ni resume. La prueba reemplazó npm por un stub; por tanto, valida el forwarding y el contrato de solo lectura, **no** que exista un corpus privado en el PC.

### Estado de aceptación

La ejecución técnica Node.js 26 para los 30 idiomas y 97 tags catalogados está verificada. Siguen sin acreditarse: corpus persistido en el PC del propietario, revisión humana nativa, recursos gold y segmentación léxica aprobada para zh/ja/th/vi. No se promueven los borradores ni los perfiles UD hash-only a recursos funcionales aprobados.


## DATA-181 — adquisición UD train-only y Common Voice v27 — 2026-12-04

La ejecución [Área 1 #47257786377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257786377), job principal 144789373946, terminó correctamente los pasos de adquisición UD y descubrimiento Common Voice:

- Universal Dependencies: cinco particiones train fijadas, para zh-Hant, zh-Hans, ja-JP, vi-VN y th-TH. Se verificaron cinco SHA-256 de fuente y cinco SHA-256 de perfiles. Resultado: 19.346 sentencias, 388.068 tokens léxicos, 61.777 hashes únicos, cero reconstrucciones inexactas. Perfiles hash-only en runner temporal; sin formas literales, sin texto fuente, sin dev/test, sin distribución pública y sin integración runtime.
- Common Voice v27: lectura de 410 entradas de catálogo, 27 coincidencias exactas de idioma base y cuatro candidatos regionales (sv-SE, zh-CN, zh-HK, zh-TW). No coincidencia base exacta para no, sv y zh; status discovery-only, archiveDownloaded=false. No se descargaron paquetes ni transcripciones.
- Pruebas de importadores Common Voice [#47257786407](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257786407): success; 46 pruebas y 9 comprobaciones de CLI, cero fallos.
- Integración cruzada [#47257786411](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257786411): success.

El workflow UD aún esperaba la matriz Node.js 26 macOS al corte de este registro; sus trabajos principales de adquisición, Windows y Ubuntu ya habían terminado con éxito. No se etiqueta como success el workflow completo hasta que macOS termine.

Detalle técnico, conteos por variante y hashes: [DATA-181 / expediente UD](UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md).

## DATA-153 — Tatoeba CC0 auxiliar — 2026-12-04

La adquisición CC0 [Área 2 #47256618418](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47256618418) terminó success: 86.952 documentos admitidos, 20/30 idiomas con documentos, cinco perfiles de n-gramas de caracteres entrenables, 15 idiomas por debajo del volumen operativo y diez sin documentos en ese export. El holdout interno del mismo export dio top-1 98,3586% sobre 8.651 registros puntuados; no es gold ni validación independiente. El artefacto #15805571372 retiene durante 90 días solo informe agregado y perfil derivado, nunca el export ni el JSONL fuente. El lote no altera gates ni inventario de producto.

Detalle: [DATA-153](../../2/docs/DATA_153_TATOEBA_CC0_AUXILIARY_ACQUISITION_2026-12-04.md).

## RUNTIME-30 — ejecución ampliada pendiente de cierre

La ejecución [Área 1 #47257425787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257425787) completó build, auditorías Unicode, suite de Área 1 (2.212/2.212) y matriz Node.js 26 en Ubuntu, macOS y Windows. La adquisición ampliada Tatoeba (hasta 4.000 por idioma), evaluación runtime sobre corpus y generación del perfil derivado seguían en proceso; el paso de publicación de artefacto 90 días todavía no había empezado. No se sumarán esos registros a la cobertura confirmada hasta que el job acabe y el artefacto pase la verificación de hash.


## Política vigente sobre materiales externos — 2026-12-03

Este documento conserva cifras de adquisiciones y entrenamientos anteriores únicamente como historial. Según /AGENTS.md, el material de terceros puede consultarse lícitamente como referencia de estudio, pero no descargarse, almacenarse, reutilizarse como fixture/holdout/evaluación, entrenarse ni incorporarse al producto bajo el permiso general actual. No usar los workflows ni los launchers históricos. Toda prueba nueva debe usar contenido original o sintético del proyecto. Cualquier excepción necesita aprobación específica documentada del propietario y revisión independiente de derechos/licencia.

Los puntos de acceso heredados de adquisición y entrenamiento están bloqueados. La prioridad técnica vigente es fortalecer el runtime propio y conservar explícitas las limitaciones de cobertura hasta contar con revisión adecuada.