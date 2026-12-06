> **CONTRIBUCIÓN OBLIGATORIA A COMPRENSIÓN-30 — 2026-12-05:** RUNTIME-30 es la base documental de la comprensión integral definida en [3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md](../3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md). Desarrollar y preservar texto canónico, estructura de documentos/capítulos/escenas, offsets, límites, revisiones y metadatos lingüísticos exactos para que Área 3 pueda reconstruir personajes, conocimiento, referencias, diálogos, acontecimientos, cronologías, causalidad y coherencia global. No atribuir a RUNTIME-30 la interpretación literaria final. Trabajar en paralelo; una dependencia de integración no detiene el desarrollo de la base estructural.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Ninguna espera el cierre/gate de otra para desarrollar tareas independientes. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las instrucciones históricas incompatibles quedan sustituidas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30 (Carpeta 1), DATA-30 (Carpeta 2) y COMPRENSIÓN-30 (Carpeta 3) se desarrollan simultáneamente. Ninguna área espera el cierre de otra para implementar, probar, documentar, preparar datos o evaluar tareas independientes. Los gates son criterios separados de aceptación, no fases de autorización. Las dependencias técnicas reales condicionan únicamente la integración que las necesita; mientras tanto se continúa el resto del trabajo. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

# Mandato operativo del propietario — 3 de diciembre de 2026

Esta carpeta debe trabajarse mediante **cambios reales sobre el repositorio**, no mediante actualizaciones de estado o planificación sin implementación. La instrucción “continúa” significa retomar inmediatamente la última tarea técnica pendiente y producir código, datos, pruebas, integración o documentación verificable.

- Trabajar en `main`, inspeccionando el estado y las modificaciones concurrentes antes de cambiar archivos.
- Ejecutar el trabajo asignado hasta donde lo permitan las dependencias disponibles hoy, 3 de diciembre de 2026; no declarar terminado un frente que aún dependa de descargas, persistencia local, validación o revisión pendientes.
- Mantener la separación de responsabilidades y las prioridades maestras; no sobrescribir ni revertir el trabajo de otras áreas.
- Cada actualización debe referirse a cambios concretos, rutas, commits y pruebas observadas. No presentar fixtures como corpus descargado ni resultados temporales de CI como almacenamiento persistente.
- Consultar [la directiva de trabajo real y cierre](DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md) antes de retomar la ejecución.


> **POLÍTICA TRANSVERSAL VIGENTE — 2026-12-06 (PREVALECE SOBRE ESTE HISTORIAL):**
>
> Leer primero /AGENTS.md y /PROJECT_PERMISSIONS.md. El propietario autoriza a las áreas 1/2/3 a utilizar textos y corpus externos para desarrollar componentes propios, incluyendo adquisición, almacenamiento, procesamiento, entrenamiento/ajuste, calibración, pruebas, regresión y evaluación, siempre que el acceso sea lícito y la licencia, dominio público verificado o permiso del titular cubra cada operación concreta. La allowlist de 30 fuentes se mantiene como restricción específica de los pipelines de entrenamiento estadístico/neural de RUNTIME-30; no restringe DATA-30 ni COMPRENSIÓN-30. Verificar titular, versión, licencia, jurisdicción, atribución, privacidad y derechos de los textos subyacentes; registrar manifiesto, hashes, usos permitidos, idioma/variante y splits separados. Fuentes o usos inciertos quedan en cuarentena. No eludir controles de acceso ni condiciones de servicio.
>
> Esta autorización de datos no concede permiso general para copiar código, pesos o software de terceros. Mantener separados datos externos licenciados, sintéticos propios, datos humanos propios y anotaciones externas. No presentar datasets de terceros como creados por el proyecto ni sus anotaciones como validación humana propia. Los fixtures y lotes sintéticos no son gold.
>
> Los launchers históricos no se reactivan automáticamente: solo pueden usarse después de adaptar y verificar los controles de licencia, procedencia, privacidad, hashes y splits. Ante contradicción, /AGENTS.md y /PROJECT_PERMISSIONS.md prevalecen.


## Política histórica revocada — autorización externa del 2026-12-02 (solo trazabilidad; no ejecutar)

La autorización histórica descrita en esta sección fue modificada y posteriormente revocada/sustituida. No interpretar las reglas antiguas como política actual. Desde OWNER-LICENSED-EXTERNAL-DATA-2026-12-04, reafirmado y aclarado transversalmente el 2026-12-06, el permiso general actual es el descrito al inicio de este documento y en /PROJECT_PERMISSIONS.md: puede haber adquisición y uso de fuentes lícitas cuando la licencia cubra cada operación concreta, con auditoría y manifiesto obligatorios. Esta sección solo conserva la trazabilidad de decisiones anteriores; sus comandos no deben ejecutarse sin adaptar y verificar primero los controles vigentes.

Reglas obligatorias:
- Verificar fuente oficial, versión exacta, locale, licencia y condiciones de uso antes de cada adquisición.
- Mantener procedencia por registro, URL/ID de origen cuando esté permitido, licencia, fecha de captura y SHA-256.
- Mantener los datasets descargados, los registros preparados y los modelos de entrenamiento fuera de Git, en almacenamiento privado local.
- No redistribuir ni re-alojar paquetes Common Voice; no intentar identificar, vincular, perfilar ni reidentificar hablantes. Excluir IDs de hablante, rutas de audio, audio y demografía del material persistido por este importador.
- Common Voice se usa aquí solo como transcripción de habla para entrenamiento lingüístico superficial; no equivale a prosa literaria, corpus equilibrado ni gold lingüístico.
- Tatoeba requiere decisión por licencia y atribución registro a registro; excluir licencias desconocidas/no autorizadas, oraciones no aprobadas y huérfanas.
- No mezclar corpus externo con textos sintéticos originales, muestras de QA, gold, datos de producto o manuscritos. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por catálogo, preparación o entrenamiento provisional.
- Informar por separado: paquetes identificados, descargados, importados, registros aceptados, cobertura por idioma, calidad/privacidad pendiente y entrenamiento efectivamente ejecutado.

Esta sección es un registro histórico de una autorización anterior. Prevalecen /AGENTS.md y /PROJECT_PERMISSIONS.md con la política OWNER-LICENSED-EXTERNAL-DATA-2026-12-04. Si los derechos/licencia de una fuente y operación no se pueden confirmar, no descargar ni procesar esa fuente; ponerla en cuarentena.

---

> **DATA-138 — ENSAYO AMPLIADO 30 × HASTA 4.000 — 2026-12-02:** el primer ensayo terminó cancelado; el segundo adquirió temporalmente 115.414 registros en 30/30 idiomas, sin errores de API, pero el lector bloqueó un registro árabe por espacios periféricos. No hubo corpus persistido ni entrenamiento, porque el lote estaba en `RUNNER_TEMP`. DATA-146 corrige el filtro y la auditoría antes de reintentar. No contar ese volumen como corpus final. Ficha: `docs/DATA_138_TATOEBA_4000_PER_LANGUAGE_E2E.md`.

> **DATA-146 — FILTRO DE ESPACIOS PERIFÉRICOS — 2026-12-02:** el importador descarta texto fuente cuyo `trim()` cambia la cadena, con motivo `surrounding-whitespace`, sin reescribir el texto. La auditoría aplica el mismo contrato que el lector. Ensayo previo: 115.414 registros temporales; lector bloqueado por un registro árabe. CI Área 1 del filtro: 1.767/1.767 PASS; la versión final del fixture explícito sigue en CI. Ficha: `docs/DATA_146_TATOEBA_EDGE_WHITESPACE_FILTER.md`.

> **DATA-145 — MARCADOR DE FINALIZACIÓN — 2026-12-02:** antes de promover el snapshot parcial a archivo final, el importador persiste `finalizingLanguages`; después de escritura y limpieza registra `completedLanguages`. En `--resume`, un archivo final solo se acepta si está marcado como completo o finalizando; con parcial simultáneo, los snapshots deben coincidir campo por campo. No aceptar finals huérfanos ni checkpoints manipulados. Ficha: `docs/DATA_145_FINALIZATION_MARKER_RECOVERY.md`.

> **DATA-144 — REANUDACIÓN PRIVADA> **DATA-144 — REANUDACIÓN PRIVADA — 2026-12-02:** la adquisición Tatoeba guarda snapshots JSONL privados por página y un estado de contrato. Si hay interrupción, el operador usa `--resume` con los mismos idiomas, licencias, objetivo por idioma y tamaño de página. Los checkpoints se validan (UTF-8, estructura, licencia, atribución, ID, hash y duplicados) antes de consultar el origen. Los estados parciales bloquean auditoría/manifiesto/entrenamiento. `--resume` es incompatible con `--overwrite`; los corpus/checkpoints nunca se versionan. Ficha: `docs/DATA_144_RESUMABLE_TATOEBA_ACQUISITION.md`.

> **DATA-143 — CIRCUITO DE ADQUISICIÓN — 2026-12-02:** el presupuesto de reintentos ahora es compartido por toda la ejecución, con máximo predeterminado de 120.000 ms. El ensayo DATA-138 fija 60.000 ms totales y 15.000 ms por petición. Dos timeouts consecutivos o el agotamiento del presupuesto detienen las consultas siguientes, bloqueando manifiesto/lector/entrenamiento si la adquisición fue parcial. Se añadieron regresiones para timeout, HTTP 503 y corte global. Área 1 CI: 1.761/1.761 PASS. La integración cruzada #47026616684 falló solo en el test 955 de puntuación de Carpeta 3; no modificar esa carpeta desde este frente. Ficha: `docs/DATA_143_ACQUISITION_WIDE_RETRY_BUDGET.md`.

> **DATA-142 — PROGRESO POR PÁGINA — 2026-12-02:** se incorporó `onPageComplete` al importador Tatoeba y se propaga por la preparación privada y el pipeline DATA-140. El workflow DATA-138 lo imprime junto al cierre por idioma, con contadores solamente (no frases, URLs, IDs ni colaboradores). Se añadió prueba de que el evento no filtra el texto. Ficha: `docs/DATA_142_TATOEBA_PAGE_PROGRESS_TELEMETRY.md`.

> **DATA-140 — PIPELINE PRIVADO CORPUS → PERFIL — 2026-12-02:** se añadió `scripts/prepare-and-train-external-corpus-profiles.mjs` y el comando `npm run prepare:and-train:external-profiles`. Encadena adquisición Tatoeba, auditoría, manifiesto, lector streaming y entrenamiento estadístico de perfiles Unicode por idioma. No entrena un LLM; produce una señal ortográfica auxiliar. Bloquea entrenamiento si falla la preparación. Corpus/manifiesto/perfil permanecen locales y fuera de Git. Ficha: `docs/DATA_140_PRIVATE_CORPUS_TO_PROFILE_PIPELINE.md`. Estado de CI debe confirmarse por workflow; no declarar DATA-30/RUNTIME-30/COMPRENSIÓN-30 completos.

> **DATA-137 — ADQUISICIÓN REAL 30 × 2.000> **DATA-137 — ADQUISICIÓN REAL 30 × 2.000> **DATA-137 — ADQUISICIÓN REAL 30 × 2.000 — 2026-12-02:** workflow [#47020370054](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47020370054) ejecutó el orquestador privado real con Tatoeba. Se prepararon **58.574 registros**, 30/30 idiomas; 2.000 por idioma en 29 y 574 en tamil. `fa` se adquirió por `pes`. Cero errores de adquisición; cuatro registros descartados por posible dato de contacto (2 ruso, 2 vietnamita). Auditoría `pass` con 0 incidencias; manifiesto `ready` con 30 archivos; lector `consumed` los 58.574 registros y verificó 65.007.922 bytes. Licencias: 8.957 CC0 y 49.617 CC BY 2.0 FR. SHA-256 manifiesto/lector: `954352edc73811c0b98aa7e93059e0a00dd5e2e9fe8565e9cb5a6b1d877e9d12`. El lote fue temporal en `RUNNER_TEMP`, sin commit ni artifact; no hay corpus persistido en el equipo del propietario y no se ejecutó entrenamiento. Evidencia estructurada en `data/external-corpus/language-source-signals-2026-12-02.json`. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.

> **DATA-133 — DEDUPLICACIÓN POR IDIOMA — 2026-12-02:** se corrigió `scripts/audit-tatoeba-corpus.mjs`: la detección de texto repetido usa `languageBase + SHA-256(text)`, evitando falsos duplicados entre idiomas cuando comparten una interjección, préstamo o cadena breve. Los IDs de oración de origen siguen siendo globalmente únicos. Prueba nueva: la misma cadena `OK.` en inglés y español se admite sin emitir `duplicate-text-hash`. CI Area 1 [#47018974733](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018974733): type-check/build PASS, suite **1741/1741 PASS**, cero fallos; prueba 1606 PASS. Integración [#47018974750](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018974750): F1 **1741/1741**, F2 **2243/2243**, F3 **1080/1080**, integración real **23/23 PASS**; workflow success. No se modificó el contenido lingüístico ni se redujeron controles de licencia/procedencia. No altera DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.

> **DATA-131 — ORQUESTADOR DE ADQUISICIÓN PRIVADA LOCAL — 2026-12-02:** se añadió `scripts/prepare-private-external-training-data.mjs`, ejecutable con `npm run prepare:external-training-data`. Un único comando: adquiere Tatoeba para los 30 idiomas (máximo configurable, opción de CC0-only), audita los JSONL, genera manifiesto metadata-only y recorre todos los registros con el lector streaming verificado, sin imprimir transcripciones ni entrenar. El destino predeterminado es `data/external-corpus/acquired/`, ya excluido de Git; `--output-root` acepta almacenamiento externo, y rechaza cualquier ruta personalizada dentro de partes versionadas del repositorio. Conserva train-only, no mezcla corpus externos con datos propios y bloquea el manifiesto si hay errores de adquisición/integridad. Regresión de CI: tests 1444–1446 PASS. Workflow Area 1 [#47018277394](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018277394): type-check/build PASS y suite **1740/1740 PASS**. Cross-area [#47018277384](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018277384): build/type-check de las tres áreas PASS; suites F1 **1740/1740**, F2 **2243/2243**, F3 **1078/1078**; auditoría QA 30/97 PASS e integración real **23/23 PASS**. Los tests del orquestador usan datos simulados; la adquisición masiva aún debe ejecutarse localmente para crear la copia privada persistente. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **DATA-130 — PIPELINE EXTERNO END-TO-END 30 × 100 — 2026-12-02:** el workflow [#47001787296](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001787296), commit de base `31472178de5376014d9471af2897a5f2867b1169`, ejecutó la cadena real Tatoeba → auditoría → manifiesto → lector streaming. Adquiridos, auditados, manifestados y leídos **3.000 registros** (100 por idioma, 30/30); adquisición `acquired`, auditoría `pass` con 0 incidencias, manifiesto `ready` de 30 archivos, lector `consumed`; 3.272.900 bytes verificados; SHA-256 común `c4ddb3c766dc4b77bb5b2656ddddcfa2afab7d86774263adc92ac074e1e55a9e`. Licencias: 956 CC0 y 2.044 CC BY 2.0 FR. `fa` entró vía `pes`. Los textos y manifiesto solo existieron en almacenamiento temporal privado del runner, sin commit ni artefacto; no entrenamiento de parámetros, gold ni revisión humana. Area 1 y cross-area integration completaron success. Se amplió la regresión para invocar `runAcquisition` con fetch simulado y comprobar que la consulta efectiva y el JSONL conservan `fa` + `pes`. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **DATA-129 — CORRECCIÓN DE CÓDIGO TATOEBA Y MUESTRA EXTERNA 30/30 — 2026-12-02:** se exportó y probó la misma función de producción `sourceLanguageCode` usada por el importador, seleccionando `pes` para el objetivo `fa` (Persian/Western Farsi) en lugar del código macro `fas`. Workflow Area 1 [#47001114883](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001114883): build/type-check PASS; suite completa PASS; auditoría de paquetes propios PASS; muestras lingüísticas PASS; preflight PASS; muestra Tatoeba **30/30, 30 registros temporales, 20 CC0 + 10 CC BY 2.0 FR, cero errores, auditoría pass/0 incidencias**. El registro `fa` usa `pes` y licencia CC BY. El dato fue solo una frase por idioma y quedó en el runner temporal; no se almacenó en Git/artefactos, no equivale a corpus completo ni revisión nativa y no se ejecutó entrenamiento. Matriz y regresión actualizadas en este mismo lote; siguiente ensayo: `[live-tatoeba-e2e]`. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **DATA-113 — EVAPORACIÓN Y CONDENSACIÓN — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 transiciones de evaporación (agua líquida a vapor) y 30 de condensación (vapor a gotas líquidas). Archivo `data/own-language-packs/drafts/own-original-evaporation-condensation-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_EVAPORATION_CONDENSATION_60.md`; verificador `npm run verify:evaporation-condensation`; ocho pruebas. Spans UTF-16 de material inicial, predicado de transición, estado final, tiempo y ubicación. Complementa DATA-112, sin repetir congelación/fusión. Revisión nativa/regional, cultural, derechos y privacidad pendientes; candidate, no corpus empírico, no gold ni integrado. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **DATA-112 — TRANSICIONES DE FASE DEL AGUA — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 eventos de congelación y 30 de fusión. Archivo `data/own-language-packs/drafts/own-original-phase-transitions-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_PHASE_TRANSITIONS_60.md`; verificador `npm run verify:phase-transitions`; ocho pruebas. Spans UTF-16 para material/estado de origen, predicado de transición, resultado, tiempo y ubicación. Las etiquetas describen sentido semántico, no una construcción gramatical universal. Revisión nativa/regional, cultural, derechos y privacidad pendientes; borradores candidate, no corpus empírico, no gold ni integrados. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **DATA-111 — EVENTOS METEOROLÓGICOS — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 eventos de precipitación y 30 de viento fuerte. Archivo `data/own-language-packs/drafts/own-original-meteorological-events-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_METEOROLOGICAL_EVENTS_60.md`; verificador `npm run verify:meteorological-events`; ocho pruebas. Anotaciones de señal meteorológica, predicado, tiempo y lugar en UTF-16. No se presupone una construcción meteorológica impersonal universal. Revisión nativa/regional, cultural, derechos y privacidad pendientes; borradores candidate, no corpus humano/empírico, no gold ni integrados. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **DATA-110 — GESTIÓN DE TURNOS CONVERSACIONALES — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 señales de escucha activa (*backchannel/continuer*) y 30 fórmulas para conservar el turno y terminar una idea. Archivo `data/own-language-packs/drafts/own-original-turn-management-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_TURN_MANAGEMENT_60.md`; verificador `npm run verify:turn-management`; ocho pruebas. Anotaciones `utteranceSpan` y `turnCueSpan` UTF-16. La función depende del contexto, prosodia, relación social y variedad; revisión nativa/regional, cultural, derechos y privacidad pendientes. Borradores candidate, no corpus humano/empírico, no gold ni integrados. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **DATA-109 — TRANSFERENCIA/RECEPCIÓN — 2026-12-02:** se incorporó el lote original asistido por IA `data/own-language-packs/drafts/own-original-transfer-receipt-60-v0.1.0.jsonl`: 60 registros en 30/30 idiomas base, uno de transferencia (agente–tema–destinatario) y otro de recepción (receptor–tema–origen) por idioma. Ficha `docs/OWN_ORIGINAL_TRANSFER_RECEIPT_60.md`; verificador `npm run verify:transfer-receipt`; ocho pruebas. Spans UTF-16 para predicado, tema, ubicación y roles participantes. Revisión nativa/regional, cultural, derechos y privacidad pendientes; borradores candidate, no corpus humano/empírico, no gold ni integrados. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2/3.

> **AUDITORÍA CORRECTIVA DATA-108 — 2026-12-02:** se limpiaron tres campos residuales no pertinentes (`participantGroupSpan`, `predicateSpan`, `aspectCueSpan`) de los 60 registros de cantidad exacta/aproximada. Se mantienen los cuatro spans específicos de cantidad, previamente comprobados sin discrepancias. Se fortaleció `verify-own-exact-approximate-quantity-60.mjs` y se añadió una regresión para impedir que esos campos heredados reaparezcan. Esta corrección no añade muestras ni modifica el alcance de DATA-108.

> **DATA-87 — ELIPSIS VERBAL/SUSTITUCIÓN NOMINAL — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 casos de elipsis de constituyente o predicado compartido en coordinación y 30 sustituciones de sintagma nominal mediante proforma o estrategia equivalente. Archivo `data/own-language-packs/drafts/own-original-ellipsis-proform-substitution-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_ELLIPSIS_PROFORM_SUBSTITUTION_60.md`; verificador `npm run verify:ellipsis-proform-substitution`; ocho pruebas. Incluye spans UTF-16 y dos estructuras por escenario. La puntuación de la elipsis y la estrategia pronominal/sustitutiva varían por lengua: no universalizar categorías; revisión competente y regional pendiente. Borradores IA, no corpus humano/empírico, no gold ni integración; no alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.

> **DATA-86 — DELIMITACIÓN DE ALCANCE/ENTREGA ACOTADA — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 límites explícitos de alcance al revisar un resumen sin anexos y 30 compromisos de comentarios sobre el resumen hoy, con revisión separada de anexos mañana. Archivo `data/own-language-packs/drafts/own-original-scope-boundary-delivery-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SCOPE_BOUNDARY_DELIVERY_60.md`; verificador `npm run verify:scope-boundary-delivery`; ocho pruebas. Incluye spans UTF-16 y dos actos emparejados por escenario. Cortesía, tratamiento, negación, aspecto y temporalidad requieren revisión nativa/regional. Borradores IA, no corpus humano/empírico, no gold ni integración; no alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.

> **DATA-78 — CI corregida #46845704754:** Carpeta 1 typecheck/build PASS y suite 1.453/1.453 PASS (incluidos los nueve tests DATA-78). Carpeta 2 build PASS y suite 1.027 PASS / 3 FAIL en pruebas preexistentes de recuentos/fixtures DATA-70; auditorías de paquetes, muestras base, ingesta y QA 30/97 PASS. El workflow global falla también en build F3 por errores TypeScript narrativos; interpretación, suite F3 e integración omitidas. Evidencia completa en `docs/OWN_ORIGINAL_INVITATION_PRACTICAL_OFFER_60.md`. Los datos DATA-78 no cambiaron.

> **NUEVO LOTE CONTENIDO-30 — DATA-78 INVITACIONES/OFRECIMIENTOS PRÁCTICOS — 2026-12-02:** 60 borradores originales candidate en 30/30 idiomas base: 30 invitaciones a un taller conjunto y 30 ofrecimientos voluntarios para organizar fichas de archivo. JSONL `data/own-language-packs/drafts/own-original-invitation-practical-offer-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_INVITATION_PRACTICAL_OFFER_60.md`; verificador `npm run verify:invitation-practical-offer`; nueve pruebas. Incluye spans UTF-16 para fórmula, actividad/tarea y contexto temporal. Distinguir de petición, aceptación/rechazo y compañía de DATA-77; no se afirma naturalidad validada. Borradores IA, no corpus humano/gold ni integrados; revisión nativa/regional, cortesía, registro, derechos y privacidad pendientes. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni otras carpetas.

> **NUEVO LOTE CONTENIDO-30 — DATA-77 FELICITACIÓN/CONDOLENCIA — 2026-12-02:** se añadieron 60 borradores originales en 30/30 idiomas base: 30 felicitaciones por un logro y 30 condolencias por duelo con ofrecimiento concreto de compañía. Datos `data/own-language-packs/drafts/own-original-congratulation-condolence-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CONGRATULATION_CONDOLENCE_60.md`; verificador `npm run verify:congratulation-condolence`; ocho pruebas. Se anotan acto, fórmula, contexto, reconocimiento/oferta y spans UTF-16. No se repiten las familias de disculpa/agradecimiento, saludo/despedida, aceptación/rechazo o advertencia/tranquilización. Borradores IA `candidate`, no corpus humano/gold, sin integración; revisión competente, cultura/registro, derechos y privacidad pendientes. No cambia DATA-30/RUNTIME-30/COMPRENSIÓN-30. CI #46843890130, commit `a85472327f8223d2a23787d0269b311b9b793b94`: Carpeta 1 typecheck/build PASS y suite completa PASS; Carpeta 2 typecheck/build PASS y suite PASS; auditoría QA 30/97 PASS. El workflow global terminó en FAILURE por errores TypeScript del build independiente de Carpeta 3; la interpretación, suite F3 e integración cruzada se omitieron. El primer intento DATA-77 tuvo una suite F1 fallida; se corrigieron el import asíncrono inválido del test y la unicidad global de oraciones antes de esta ejecución satisfactoria.

> **NUEVO LOTE CONTENIDO-30 — DATA-76 PREGUNTAS RETÓRICAS — 2026-12-02:** se añadieron 60 preguntas retóricas originales candidatas en 30/30 idiomas base: 30 de evaluación negativa y 30 de afirmación evidente. Datos data/own-language-packs/drafts/own-original-rhetorical-questions-60-v0.1.0.jsonl; ficha docs/OWN_ORIGINAL_RHETORICAL_QUESTIONS_60.md; verificador npm run verify:rhetorical-questions; ocho pruebas. Se anotan estrategia, fuerza pragmática, respuesta implícita, expresión retórica, blanco y spans UTF-16. Se distingue de preguntas informativas y de preguntas confirmatorias DATA-75; la lectura no informativa es candidata, no validada. Borradores IA, no corpus humano/gold ni integrados; revisión competente, derechos y privacidad pendientes. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni Carpetas 2 o 3.



> **NUEVO LOTE CONTENIDO-30 — DATA-75 MARCADORES DE CONFIRMACIÓN — 2026-12-02:** se añadieron 60 preguntas confirmatorias originales candidatas en los 30 idiomas base: 30 aserciones afirmativas y 30 negativas con expresión confirmatoria final, dos por idioma. Datos: `data/own-language-packs/drafts/own-original-confirmation-tags-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_CONFIRMATION_TAGS_60.md`; verificador: `npm run verify:confirmation-tags`; ocho pruebas específicas. CI #46841259277 (commit f2309f7): Carpeta 1 build/typecheck PASS y suite 1.428/1.428 PASS, 0 fallos; el verificador confirmó 60 filas, 30/30 idiomas y SHA-256 3949b12851e3f83f0ff0730e3ef58a91b14a3a6d92bf7d90522585c2fb3aad29. Se anotan aserción, polaridad, marcador y spans UTF-16; no se presupone inversión morfológica uniforme ni equivalencia prosódica. Borradores originales asistidos por IA; revisión competente, registro, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado ni integrado. No aumenta DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni modifica Carpetas 2 o 3.

> **NUEVO LOTE CONTENIDO-30 — DATA-74 PREGUNTAS DIRECTAS DE RAZÓN/MANERA — 2026-12-02:** se añadieron 60 preguntas originales en los 30 idiomas base: 30 de razón/causa (*por qué*) y 30 de manera/método (*cómo*), dos por idioma. Archivo `data/own-language-packs/drafts/own-original-direct-wh-reason-manner-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DIRECT_WH_REASON_MANNER_60.md`; verificador `npm run verify:direct-wh-reason-manner`; diez pruebas. Se anotan expresión interrogativa, función, respuesta esperada, posición superficial y offsets UTF-16. Completa DATA-71/72 sin repetir agente, ubicación, objeto ni tiempo. Borradores candidate IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrado. **No repetir estas preguntas de por qué/cómo ni los marcos guardián/farol.** No alterar DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no tocar Carpetas 2 o 3.

> **NUEVO LOTE CONTENIDO-30 — DATA-73 CONTRAFACTUALES/HIPOTÉTICOS — 2026-12-02:** se añadieron 60 oraciones originales candidatas en 30/30 idiomas base: 30 condicionales pasados contrafactuales y 30 condicionales hipotéticos remotos. Archivo `data/own-language-packs/drafts/own-original-counterfactual-hypothetical-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_COUNTERFACTUAL_HYPOTHETICAL_60.md`; verificador `npm run verify:counterfactual-hypothetical`; diez pruebas. Se anotan cláusulas, señales, formas consecuentes y offsets UTF-16. Mantener separadas estas clases de los condicionales abiertos DATA-67; no asumir equivalencia gramatical entre lenguas. Borradores asistidos por IA, revisión competente/derechos/privacidad pendientes; no corpus humano, gold ni integrado. **No repetir estos dos marcos concretos (cerrojo pasado/barca hipotética).** No alterar DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no tocar Carpetas 2 o 3.

> **NUEVO LOTE CONTENIDO-30 — DATA-72 PREGUNTAS DIRECTAS DE OBJETO/TIEMPO — 2026-12-02:** se añadieron 60 preguntas directas originales en los 30 idiomas base: 30 preguntas de objeto (*qué*) y 30 temporales (*cuándo*), dos por idioma. Archivo `data/own-language-packs/drafts/own-original-direct-wh-object-time-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DIRECT_WH_OBJECT_TIME_60.md`; verificador `npm run verify:direct-wh-object-time`; diez pruebas. Amplía DATA-71 sin repetir sus roles de agente ni ubicación. Se anotan expresión interrogativa, rol, respuesta esperada, posición superficial y offsets UTF-16. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrado. **No repetir los ejemplos de qué objeto/cuándo de este lote.** No cambiar DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no modificar Carpetas 2 o 3.

> **NUEVO LOTE CONTENIDO-30 — DATA-71 PREGUNTAS DIRECTAS WH — 2026-12-02:** se añadieron 60 preguntas directas originales en los 30 idiomas base: 30 preguntas de agente (*quién*) y 30 preguntas locativas (*dónde*), dos por idioma. Archivo `data/own-language-packs/drafts/own-original-direct-wh-questions-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DIRECT_WH_QUESTIONS_60.md`; verificador `npm run verify:direct-wh-questions`; diez pruebas. Se anotan expresión interrogativa, rol semántico, respuesta esperada, posición superficial y offsets UTF-16. No repetir este par concreto de preguntas quién/dónde. Se distingue de las preguntas polares de DATA-NEGATION-INTERROGATIVE y las preguntas indirectas ya existentes. Borradores candidate asistidos por IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrado. No cambiar DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no modificar Carpetas 2 o 3.

> **NUEVO LOTE CONTENIDO-30 — DATA-70 REFERENCIA DEFINIDA/INDEFINIDA — 2026-12-02:** se añadieron 60 oraciones originales asistidas por IA: 30 referentes definidos/identificables y 30 referentes indefinidos nuevos, una pareja en cada uno de los 30 idiomas base. Archivo `data/own-language-packs/drafts/own-original-definiteness-reference-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DEFINITENESS_REFERENCE_60.md`; verificador `npm run verify:definiteness-reference`; diez pruebas. Se anotan sintagmas nominales, offsets UTF-16, señales explícitas y estrategias de artículo, demostrativo, numeral/clasificador, sufijo, marca de objeto específico o cero. No se presupone que todas las lenguas tengan artículo ni que indefinido signifique no específico. Borradores candidate IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrado. **No repetir este contraste de farol definido/indefinido.** No cambiar DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no modificar Carpetas 2 o 3.

> **NUEVO LOTE CONTENIDO-30 — DATA-68 COLOCACIONES — 2026-12-02:** se añadieron 60 oraciones originales asistidas por IA: 30 colocaciones verbo–objeto (plegar un mapa) y 30 adjetivo–sustantivo (niebla densa), una de cada clase en los 30 idiomas base. Archivo `data/own-language-packs/drafts/own-original-collocations-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_COLLOCATIONS_60.md`; verificador `npm run verify:collocations`; diez pruebas específicas. Componentes, orden superficial y oración completa usan offsets UTF-16. La etiqueta es candidata: no demuestra frecuencia ni preferencia regional. Revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni aprobado/integrado. **No repetir estos dos patrones concretos como novedad.** No cambiar DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no modificar otras carpetas.

> **NUEVO LOTE CONTENIDO-30 — DATA-67 CONDICIONALES/RELATIVAS — 2026-12-02:** se añadieron 60 borradores originales en 30/30 idiomas base: 30 condicionales abiertos y 30 cláusulas relativas restrictivas. Archivo `data/own-language-packs/drafts/own-original-conditional-relative-clauses-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CONDITIONAL_RELATIVE_CLAUSES_60.md`; verificador `npm run verify:conditional-relative`; ocho pruebas específicas. Los offsets se calculan como UTF-16 y se prueban para ambas clases; la dirección RTL y las escrituras declaradas se preservan. Son borradores asistidos por IA (`candidate`), no corpus humano/empírico, no gold, no aprobados ni integrados; revisión competente, derechos y privacidad pendientes. **No repetir estas familias como lotes dedicados.** El lote no incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modificar Carpetas 2 o 3.

> **CI CONFIRMADA — DATA-66 SINONIMIA APROXIMADA — 2026-12-02:** workflow [#46834006264](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46834006264), commit probado `0822c3ff1c88da68091065ffed0ab199bac2da24`: Carpeta 1 build/type-check PASS y suite **1342/1342 PASS**; verificador: 60 pares, 30/30 idiomas, 30 pares de inicio de viaje + 30 de finalización de informe, 120 oraciones alternativas, UTF-8 130.180 bytes, SHA-256 `6d90a863ea30f81c4ee2b01fb973559bfb253bf6b2c3eeb3c6f8321058c20725`. Carpeta 2 build/suite PASS (**1023/1023**); auditoría de paquetes lingüísticos, muestras base, ingesta local y QA 30/97 PASS. Workflow global FAILURE por errores TypeScript de Carpeta 3 (auditorías de cláusulas/dependencias/predicados, modalidad/negación y módulos narrativos); interpretación de borradores, suite F3 e integración cruzada omitidas. No tocar otras carpetas ni atribuir esos errores a Carpeta 1. Naturalidad, cercanía semántica, revisión competente, derechos y privacidad siguen pendientes.

> **NUEVO LOTE CONTENIDO-30 — SINONIMIA APROXIMADA CONTEXTUAL — 2026-12-02:** se añadió `own-original-lexical-near-synonymy-60-v0.1.0.jsonl`: 30 pares de expresiones próximas para inicio/emprendimiento de un viaje y 30 pares para finalización de un informe, dos conceptos por cada uno de los 30 idiomas base. Cada fila contiene dos oraciones alternativas en la lengua objetivo, expresiones superficiales, spans UTF-16 y nota de matiz. Ficha `docs/OWN_ORIGINAL_LEXICAL_NEAR_SYNONYMY_60.md`; verificador `npm run verify:lexical-near-synonymy`; ocho pruebas en `tests/own-lexical-near-synonymy-60.test.mjs`. Prevalidación: 60 filas, cobertura 30/30, 60 IDs, 120 oraciones y 120 spans superficiales exactos; no afirma sinonimia absoluta. No repetir esta familia como lote dedicado. Borradores originales IA; naturalidad y proximidad semántica, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrados. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — DATA-65 POLISEMIA LÉXICA DE «ABRIR» — 2026-12-02:** workflow [#46833051162](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46833051162), commit probado `0e4a4b3c04c33addda9d9daec6519bfb3a57816d`: Carpeta 1 build/type-check PASS y suite **1334/1334 PASS**; verificador: 60 filas, 30/30 idiomas, 30 usos físicos/30 institucionales, UTF-8 97.532 bytes, SHA-256 `202cdfe5cb629208bfa34d7538a3541227185a143a804887db46ad2795d132cd`. Carpeta 2 build/suite PASS (**1023/1023**); auditoría de paquetes lingüísticos, muestras base, ingesta local y QA 30/97 PASS. Workflow global FAILURE por errores TypeScript de Carpeta 3 (auditorías de cláusulas/dependencias/predicados, modalidad/negación y módulos narrativos); interpretación de borradores, suite F3 e integración cruzada omitidas. No tocar otras carpetas ni atribuir esos errores a Carpeta 1. La naturalidad de los usos institucionales, revisión competente, derechos y privacidad siguen pendientes.

> **NUEVO LOTE CONTENIDO-30 — POLISEMIA LÉXICA DE «ABRIR» — 2026-12-02:** se añadió `own-original-lexical-polysemy-open-60-v0.1.0.jsonl`: 30 usos de apertura física + 30 usos institucionales de abrir/iniciar una reunión o sesión, dos contextos emparejados por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_LEXICAL_POLYSEMY_OPEN_60.md`; verificador `npm run verify:lexical-polysemy-open`; siete pruebas en `tests/own-lexical-polysemy-open-60.test.mjs`. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 60 spans de formas superficiales exactos en UTF-16. No repetir polisemia física/institucional de «abrir» como lote dedicado. Son borradores originales IA; idiomaticidad y análisis de polisemia requieren revisión competente; derechos y privacidad pendientes; no corpus humano, gold ni integrados. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — DATA-64 HIPONIMIA/COHIPONIMIA — 2026-12-02:** workflow [#46832377741](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46832377741), commit probado `83add5d90fa09103569856c002fd24adee8304bc`: Carpeta 1 build/type-check PASS y suite **1326/1326 PASS**; el verificador confirmó 60 filas, 30/30 idiomas, 30 hiponimias y 30 pares de cohipónimos, JSONL UTF-8 87.547 bytes, SHA-256 `9530a86312e07dc04bf329307639842a05cb76ae41f4c84b09c93ce73a4629a3`. Carpeta 2 build/suite PASS (**1023/1023**); auditoría de paquetes de idiomas, muestras base, ingesta local y QA 30/97 PASS. Workflow global FAILURE por errores TypeScript de Carpeta 3 en módulos de modalidad, negación, marcos de predicado y análisis narrativo; interpretación de borradores, suite F3 e integración cruzada omitidas. No tocar otras carpetas ni atribuir esos errores a Carpeta 1. Revisión lingüística competente, adecuación taxonómica local, derechos y privacidad siguen pendientes.

> **NUEVO LOTE CONTENIDO-30 — HIPONIMIA/COHIPONIMIA LÉXICA — 2026-12-02:** se añadió `own-original-lexical-hyponymy-cohyponymy-60-v0.1.0.jsonl`: 30 relaciones hiperónimo→hipónimo (categoría fruta→pera) y 30 pares de cohipónimos (pera/manzana bajo fruta), dos registros por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_LEXICAL_HYPONYMY_COHYPONYMY_60.md`; verificador `npm run verify:lexical-hyponymy-cohyponymy`; siete pruebas en `tests/own-lexical-hyponymy-cohyponymy-60.test.mjs`. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas, 120 spans de expresiones exactos en UTF-16. No repetir hiponimia ni cohiponimia como lotes dedicados. Son borradores originales IA; revisión competente, equivalencia taxonómica local, derechos y privacidad pendientes; no corpus humano, gold ni integrados. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — DATA-63 ANALEPSIS/PROLEPSIS — 2026-12-02:** workflow [#46831673900](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46831673900), commit probado `d6aeb1755926c88823e6e0adf9d45222e11341f0`: Carpeta 1 type-check/build PASS y suite **1319/1319 PASS**; el verificador del lote confirmó 60 registros, 30/30 idiomas, 30 analepsis/30 prolepsis, 113.773 bytes UTF-8, SHA-256 `be42ba5c635e3290e8955b64025d261ead32b5aa243fb955351214e12f6d404b`. Carpeta 2 suite 1022/1022 PASS; auditoría QA 30/97, muestras base e ingesta local PASS. Workflow global FAILURE por compilación de Carpeta 3; suite F3 e integración omitidas. No tocar otras carpetas ni atribuirles sus errores. Revisión lingüística nativa/derechos/privacidad de los borradores sigue pendiente.

> **NUEVO LOTE CONTENIDO-30 — ANALEPSIS/PROLEPSIS NARRATIVA — 2026-12-02:** se añadió `own-original-narrative-analepsis-prolepsis-60-v0.1.0.jsonl`: 30 retrospecciones/flashbacks con retorno explícito a la escena marco y 30 anticipaciones narrativas explícitas, dos microescenas por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_NARRATIVE_ANALEPSIS_PROLEPSIS_60.md`; verificador `npm run verify:narrative-analepsis-prolepsis`; siete pruebas en `tests/own-narrative-analepsis-prolepsis-60.test.mjs`. Prevalidación: 60 filas, cobertura 30/30, 60 IDs únicos y 150 spans UTF-16 correctos. No repetir analepsis ni prolepsis como familias dedicadas. Borradores originales IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrados. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — ANTONIMIA GRADUAL/RELACIONES CONVERSAS — 2026-12-02:** se añadió `own-original-lexical-antonymy-converse-60-v0.1.0.jsonl`: 30 pares de adjetivos antónimos graduales de temperatura y 30 pares de construcciones conversas de préstamo, dos registros por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_LEXICAL_ANTONYMY_CONVERSE_60.md`; verificador `npm run verify:lexical-antonymy-converse`; seis pruebas en `tests/own-lexical-antonymy-converse-60.test.mjs`. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs y oraciones únicas, 120 spans de expresiones y 60 spans de oración, sin errores UTF-16. No repetir estas dos familias como lotes dedicados. Borradores originales asistidos por IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrados. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — DEIXIS ESPACIAL/TEMPORAL — 2026-12-02:** se incorporó `own-original-spatial-temporal-deixis-60-v0.1.0.jsonl`: 30 contrastes proximales/distales desde el hablante y 30 referencias temporales ancladas al momento de enunciación, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_SPATIAL_TEMPORAL_DEIXIS_60.md`; verificador `npm run verify:spatial-temporal-deixis`; seis pruebas en `tests/own-spatial-temporal-deixis-60.test.mjs`. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs y oraciones únicas, 150 spans de marcadores y 60 spans de oración sin errores UTF-16. **No repetir deixis espacial ni temporal como familias dedicadas.** Borradores originales asistidos por IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni recursos aprobados/integrados. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI DEL LOTE DE OBJETIVOS/RELACIONES/ROLES — corte 2026-12-02:** workflow [#46824001056](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46824001056), commit `209d15b54692ad5435cd9604b3c3ac5f1d874e91`: Carpeta 1 type-check/build **PASS** y suite unitaria **PASS**, incluidos los tests añadidos para objetivos/decisiones, evolución relacional y cambio temporal de roles. Carpeta 2 type-check/build PASS; auditoría de paquetes, muestras base e ingesta local PASS. La compilación de Carpeta 3 reportó FAILURE; su suite e integración quedaron pendientes/omitidas. Al consultar, el workflow seguía `in_progress` por la suite de Carpeta 2. No se modificaron otras áreas.


> **NUEVO LOTE CONTENIDO-30 — EVOLUCIÓN DE CONFIANZA ENTRE PERSONAJES — 2026-12-02:** se añadió `own-original-character-relationship-trust-evolution-60-v0.1.0.jsonl`, con 30 vínculos profesionales establecidos + 30 eventos posteriores de debilitamiento de confianza desde la perspectiva de Niko, dos registros por cada idioma base. Ficha `docs/OWN_ORIGINAL_CHARACTER_RELATIONSHIP_TRUST_EVOLUTION_60.md`; verificador `npm run verify:character-relationship-trust`; cuatro pruebas en `tests/own-character-relationship-trust-evolution-60.test.mjs`. Prevalidación: 60 filas, 30/30 idiomas, 30 pares enlazados, 60 IDs/textos únicos y 240 spans UTF-16 exactos; sin autorrelaciones ni errores de offsets. No se infiere reciprocidad. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — OBJETIVOS/DECISIONES DE PERSONAJES — 2026-12-02:** se añadió `own-original-character-goal-decision-60-v0.1.0.jsonl`, con 30 objetivos explícitos + 30 decisiones posteriores que reasignan el recurso reservado para ese objetivo, dos registros por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_CHARACTER_GOAL_DECISION_60.md`; verificador `npm run verify:character-goal-decision`; cuatro pruebas en `tests/own-character-goal-decision-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 30 pares enlazados, 60 IDs/textos únicos y 210 spans UTF-16 exactos; la decisión permanece como tensión candidata, no contradicción confirmada. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — CARACTERIZACIÓN DIRECTA/INDIRECTA — 2026-12-02:** se añadió `own-original-characterization-direct-indirect-60-v0.1.0.jsonl`, 30 muestras de atribución explícita de rasgo + 30 muestras de evidencia conductual, dos por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_CHARACTERIZATION_DIRECT_INDIRECT_60.md`; verificador `npm run verify:characterization-direct-indirect`; cuatro pruebas en `tests/own-characterization-direct-indirect-60.test.mjs`. Prevalidación de generación: 60 filas, 30/30 idiomas, 60 IDs y oraciones únicas y 180 spans UTF-16. Los casos indirectos expresan inferencia narrativa candidata, no diagnóstico concluyente. Borradores originales asistidos por IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni paquetes aprobados/integrados. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI PERSONIFICATION-HYPERBOLE #46822080010 — 2026-12-02:** workflow [#46822080010](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46822080010), commit `b85cd35e14c8822bc2b0f5f4c405f6907f7e2754`: Carpeta 1 type-check/build **PASS** y suite unitaria **PASS**; Carpeta 2 type-check/build y suite **PASS**; auditoría de paquetes 30 idiomas, verificación de muestras base, ingesta local y auditoría QA 30/97 **PASS**. El workflow global terminó `failure` por type-check/build de Carpeta 3; las pruebas de Carpeta 3 y la integración cruzada quedaron omitidas. No editar archivos de otras áreas. El resultado acredita integridad estructural/regresión, no revisión lingüística humana.

> **NUEVO LOTE CONTENIDO-30 — PERSONIFICACIÓN/HIPÉRBOLE — 2026-12-02:** se publicó `own-original-personification-hyperbole-60-v0.1.0.jsonl`, con 30 personificaciones + 30 hipérboles, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_PERSONIFICATION_HYPERBOLE_60.md`; verificador `npm run verify:personification-hyperbole`; cuatro pruebas en `tests/own-personification-hyperbole-60.test.mjs`. Prevalidación directa del archivo: 60 filas, 30/30 idiomas, 60 IDs y oraciones únicas y 180 spans UTF-16 exactos. Estado: borradores originales asistidos por IA (`candidate`); revisión competente, derechos y privacidad pendientes; no corpus humano, gold, aprobados ni integrados. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI DEL LOTE ANÁFORA/CATÁFORA — 2026-12-02:** workflow #46821558864: Carpeta 1 type-check/build PASS y suite unitaria PASS. Fallo global atribuido al type-check/build de Carpeta 3; la suite de esa carpeta y la integración cruzada quedaron omitidas. La ejecución posterior sobre `bdce352a` volvió a mostrar Carpeta 1 PASS y fallo de Carpeta 3; no modificar otras áreas. Evidencia: `docs/OWN_ORIGINAL_ANAPHORA_CATAPHORA_60.md`.

> **NUEVO LOTE CONTENIDO-30 — ANÁFORA/CATÁFORA — 2026-12-02:** se añadió `own-original-anaphora-cataphora-60-v0.1.0.jsonl`, con 30 referencias anafóricas + 30 referencias catafóricas, una de cada clase en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_ANAPHORA_CATAPHORA_60.md`; verificador `npm run verify:anaphora-cataphora`; prueba `tests/own-anaphora-cataphora-60.test.mjs`. Prevalidación de generación: 60 filas, 30/30 idiomas, 60 IDs y ejemplos únicos, 180 spans UTF-16 exactos y orden de referencia coherente. CI #46821558864: type-check/build y suite de Carpeta 1 PASS; el workflow global falló por type-check/build de Carpeta 3, fuera de esta carpeta. La CI posterior #46821570359 confirmó Carpeta 1 PASS y registró el mismo bloqueo de Carpeta 3. Borradores originales asistidos por IA (`candidate`); revisión competente, derechos y privacidad pendientes; no corpus humano, no gold, sin aprobación ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — DURATION/DEADLINE-60 — 2026-12-02:** workflow #46820813689 SUCCESS: Área 1 build + suite 1244/1244 (tests propios 856–859); Área 2 1019/1019; Área 3 1570/1570; integración cruzada 23/23. Auditorías/ingesta de datos de los 30 idiomas PASS. Evidencia: `docs/OWN_ORIGINAL_DURATION_DEADLINE_60.md`. No repetir duración ni deadline como familias específicas.

> **NUEVO LOTE CONTENIDO-30 — 2026-12-02:** `own-original-duration-deadline-60-v0.1.0.jsonl` incorpora 30 expresiones de duración de evento + 30 expresiones de plazo límite, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_DURATION_DEADLINE_60.md`; comando `npm run verify:duration-deadline`; cuatro pruebas. Prevalidación: 60 filas, cobertura 30/30, 60 IDs/oraciones únicas y 240 spans UTF-16 exactos. **No repetir duración ni plazo límite como familias dedicadas**; inspeccionar los lotes previos antes del siguiente fenómeno. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni recursos aprobados. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — DISTRIBUTIVE/COLLECTIVE-60 — 2026-12-02:** workflow #46820129234 SUCCESS: Área 1 build + suite 1240/1240 (incluye cuatro tests del lote); Área 2 1019/1019; Área 3 1569/1569; integración cruzada 23/23. Auditorías e ingesta de datos de los 30 idiomas PASS. Evidencia: `docs/OWN_ORIGINAL_DISTRIBUTIVE_COLLECTIVE_60.md`. No repetir la familia distributiva/colectiva como lote dedicado.

> **NUEVO LOTE CONTENIDO-30 — 2026-12-02:** `own-original-distributive-collective-60-v0.1.0.jsonl` incorpora 30 lecturas distributivas + 30 lecturas colectivas, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_DISTRIBUTIVE_COLLECTIVE_60.md`; comando `npm run verify:distributive-collective`; cuatro pruebas. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 240 spans UTF-16 exactos. **No repetir este contraste como familia dedicada**; continuar inspeccionando los datos antes de elegir otros fenómenos. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni recursos aprobados. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — MANNER/EVENT-FREQUENCY-60 — 2026-12-02:** workflow #46819351555: Área 1 type-check/build y suite PASS; auditoría QA 30 idiomas/97 variantes PASS; integración 23/23 PASS. Failure global por las suites de Áreas 2 y 3, ajenas a la carpeta 1. Evidencia: `docs/OWN_ORIGINAL_MANNER_FREQUENCY_60.md`. No editar otras áreas.

> **NUEVO LOTE CONTENIDO-30 — 2026-12-02:** `own-original-manner-frequency-60-v0.1.0.jsonl` añade 30 modificadores adverbiales de manera + 30 adverbiales de frecuencia de eventos, dos registros por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_MANNER_FREQUENCY_60.md`; verificador `npm run verify:manner-frequency`; cuatro pruebas. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 180 spans UTF-16 exactos. **No repetir los lotes específicos de manera ni frecuencia de eventos**; volver a inspeccionar el inventario antes de elegir el siguiente fenómeno. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni recursos aprobados. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — GREETING/FAREWELL-60 — 2026-12-02:** workflow #46818641557: Área 1 type-check/build PASS y suite 1232/1232 PASS (tests 864–867 del lote); integración cruzada 23/23 PASS, Área 3 1558/1558 PASS. Failure global por Área 2 1008/1019, 11 fallos en `2/tests/` (versiones de handlers 0.11.0/0.12.0 y una aserción de rango del test DATA-52). No editar otras áreas. Evidencia: `docs/OWN_ORIGINAL_GREETING_FAREWELL_60.md`.

> **NUEVO LOTE CONTENIDO-30 — 2026-12-02:** `own-original-greeting-farewell-60-v0.1.0.jsonl` añade 30 saludos/aperturas fáticas + 30 despedidas con referencia a contacto posterior, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_GREETING_FAREWELL_60.md`; verificador `npm run verify:greeting-farewell`; cuatro pruebas. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 180 spans UTF-16 exactos. **No repetir saludos ni despedidas como familias dedicadas**; volver a inspeccionar el inventario antes de elegir el siguiente lote. Borradores IA candidate, revisión competente/derechos/privacidad pendientes; no corpus humano ni gold, sin integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI CONFIRMADA — LOTE NOMINALIZACIÓN/APOSICIÓN — 2026-12-02:** workflow #46817805097: Carpeta 1 type-check/build PASS y suite 1228/1228 PASS (tests 890–893 del lote); integración cruzada 23/23 PASS. Fallo global ajeno en Carpeta 3: test 1407, `bn` devolvió `ambiguous` en vez de `candidate`. Evidencia en `docs/OWN_ORIGINAL_NOMINALIZATION_APPOSITION_60.md`. No editar otras carpetas.

> **NUEVO LOTE CONTENIDO-30 — 2026-12-02:** `own-original-nominalization-apposition-60-v0.1.0.jsonl` incorpora 30 nominalizaciones eventivas + 30 aposiciones explicativas, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_NOMINALIZATION_APPOSITION_60.md`; verificador `npm run verify:nominalization-apposition`; cuatro pruebas. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 120 spans UTF-16 exactos. **No repetir nominalización eventiva ni aposición explicativa**; inspeccionar el inventario antes de seleccionar las siguientes familias. Borradores IA candidate: revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni recursos aprobados. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por esta creación.

> **CI DEL LOTE EMOTIONAL-EXPERIENCER-STIMULUS — 2026-12-02:** workflow #46812705379 sobre main 5b0e17262c72450ca90e7c5539406d974f056b89: Área 1 type-check/build PASS y suite 1216/1216 PASS, tests propios 848–851; Área 2 y Área 3 type-check/build PASS; auditoría de paquetes, verificación de muestras base e ingesta PASS. Workflow global FAILURE por suites ajenas: Área 2 1001/1002 (test 454), Área 3 1535/1554 y pruebas de integración 16/23. No editar otras áreas para corregir estos fallos. Evidencia detallada en docs/OWN_ORIGINAL_EMOTIONAL_EXPERIENCER_STIMULUS_60.md.

> **NUEVO LOTE DE CONTENIDO — 2026-12-02:** `own-original-emotional-experiencer-stimulus-60-v0.1.0.jsonl` incorpora 30 experimentantes emocionales + 30 estímulos emocionales, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_EMOTIONAL_EXPERIENCER_STIMULUS_60.md`; verificador `npm run verify:emotional-experiencer-stimulus`; cuatro pruebas. Prevalidación: 60 filas, 30/30 idiomas, IDs/oraciones únicas y 210 spans UTF-16 exactos. CI pendiente. **No repetir experimentante emocional ni estímulo emocional**; volver a inspeccionar inventario y seleccionar dos familias realmente no cubiertas. Mantener borradores IA y contadores CONTENIDO-30 separados de DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE DE CONTENIDO — 2026-12-02:** `own-original-recipient-benefactive-60-v0.1.0.jsonl` añade 30 destinatarios de transferencia + 30 participantes benefactivos, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_RECIPIENT_BENEFACTIVE_60.md`; verificador `npm run verify:recipient-benefactive`; cuatro pruebas. Prevalidación: 60 filas, 30/30 idiomas, IDs/oraciones únicas y 330 spans UTF-16 exactos. CI pendiente. **No repetir destinatario de transferencia ni benefactivo**; continuar inspeccionando inventario y creando familias realmente nuevas. Mantener estados candidate, revisión/derechos/privacidad pendientes y contadores CONTENIDO-30 separados de DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE DE CONTENIDO — 2026-12-02:** se incorporó `own-original-meronymy-material-composition-60-v0.1.0.jsonl`: 30 relaciones parte–todo (componentes de artefactos) + 30 relaciones de composición material, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_MERONYMY_MATERIAL_COMPOSITION_60.md`; verificador `npm run verify:meronymy-material-composition`; cuatro pruebas nuevas. Prevalidación de construcción: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 240 spans UTF-16 exactos. Se corrigió el escape doble del separador JSONL en commits `229914a6a2cad5e09476febca2ebcbdd37b5dbbf` y `c5e13f60bf9ba99da0ef183ff3ebc8733a89ea1c`. CI #46811116354: Carpeta 1 type-check/build PASS y suite 1208/1208 PASS (tests 874–877 de este lote); Carpeta 2 PASS, suite 992/992; auditorías e ingesta PASS. Workflow global FAILURE por TS1127 en `3/src/narrative-event-entity-linking.ts:40` de Carpeta 3; no editar esa carpeta. Evidencia completa en la ficha del lote. **No repetir meronimia ni composición material.** Próxima continuación: volver a inspeccionar los JSONL/fichas y producir dos familias realmente no cubiertas; la creación de contenido sigue siendo la tarea principal.

> **CI DEL ÚLTIMO LOTE — 2026-12-02:** workflow #46810182436 sobre main: Área 1 type-check/build PASS y suite 1204/1204 PASS, con pruebas del lote instrumental/comitativo 860–863; Área 2 type-check/build PASS y suite 986/986 PASS; auditoría de paquetes, verificación de muestras base e ingesta PASS. Workflow global sigue FAILURE por TS1127 (carácter inválido) en `3/src/narrative-event-entity-linking.ts:38`; no editar esa carpeta. Evidencia en `docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md`.

> **ÚLTIMO AVANCE PUBLICADO — 2026-12-02:** lote `own-original-instrumental-comitative-60-v0.1.0.jsonl`, 30 relaciones instrumentales (herramienta/medio inanimado en cláusula activa) + 30 acompañamientos comitativos humanos, dos registros en cada uno de los 30 idiomas. Ficha `docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md`; verificador `npm run verify:instrumental-comitative`; cuatro pruebas en `tests/own-instrumental-comitative-60.test.mjs`. La auditoría comparó todos los borradores base/regionales; las menciones instrumentales previas eran de agentes pasivos o léxico de herramientas, no de estas clases semánticas. Recuperación de datos de main: 60 filas, 30/30, 60 IDs, 60 oraciones distintas, escritura/dirección alineadas y 0 spans incorrectos. **No repetir estas dos clases.** Próxima continuación: inspeccionar inventario completo y crear dos familias genuinamente no cubiertas, manteniendo la creación de contenido como prioridad; no sustituirla por documentación o herramientas. Borradores IA, revisión competente/derechos/privacidad pendientes; no corpus humano, gold ni aprobados. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de textos.

---

> **CI ACTUALIZADA — 2026-12-02:** workflow #46809041509 confirmó Área 1 type-check/build PASS y suite 1200/1200 PASS, tests propios del lote posesión/existencia 881–884 PASS. Workflow global quedó en FAILURE por errores ajenos: Área 3 TS1127 en `3/src/narrative-event-entity-linking.ts:38`; Área 2 979/980 por test de 194 slots con `undefined !== 97`. Evidencia completa en `docs/OWN_ORIGINAL_POSSESSION_EXISTENTIAL_60.md`. No editar otras carpetas para corregir estos fallos.

> **CONTINUIDAD ACTUALIZADA — 2026-12-02:** se publicó `own-original-possession-existential-60-v0.1.0.jsonl`: 30 predicaciones posesivas + 30 existenciales, dos registros por idioma en los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_POSSESSION_EXISTENTIAL_60.md`; comando `npm run verify:possession-existential`; verificador y cuatro pruebas en `scripts/verify-own-possession-existential-60.mjs` y `tests/own-possession-existential-60.test.mjs`. No repetir estas familias ni confundir los ejemplos existenciales con meras relaciones espaciales estáticas. Prevalidación recuperada desde main: 60 filas, 30/30, 60 IDs/oraciones únicas, 0 spans incorrectos; CI del commit de esta tanda pendiente al registrar esta nota. Próxima sesión: inspeccionar otra vez todo el inventario y seleccionar dos familias realmente ausentes. Los contadores DATA-30/RUNTIME-30/COMPRENSIÓN-30 no cambian por esta creación. Borradores IA, revisión nativa/derechos/privacidad pendientes; no gold ni corpus humano.

---

> **ACTUALIZACIÓN DE CONTINUIDAD — 2026-12-02 (prevalece sobre instrucciones históricas):** último lote efectivamente incorporado: `data/own-language-packs/drafts/own-original-reflexive-causative-60-v0.1.0.jsonl`, 30 eventos reflexivos + 30 eventos causativos, 60 registros, 30/30 idiomas. Ficha `docs/OWN_ORIGINAL_REFLEXIVE_CAUSATIVE_60.md`; verificador `npm run verify:reflexive-causative`; suite Área 1 CI 1196/1196 PASS. No repetir reflexividad ni causación. **Corrección del inventario:** el lote `own-original-negation-reciprocity-60-v0.1.0.jsonl` contiene 30 oraciones de negación, pero la familia ya estaba cubierta por `own-original-negation-interrogative-60-v0.1.0.jsonl`; son registros nuevos, no cobertura de una familia nueva. Contar como nueva únicamente la familia recíproca. No volver a crear lotes para negación, reflexividad o causación. En cada continuación inspeccionar el inventario JSONL/las fichas antes de seleccionar fenómenos y producir dos familias realmente no cubiertas; documentación y pruebas acompañan el contenido pero no lo sustituyen. Mantener borradores IA con revisión competente, derechos y privacidad pendientes; nunca llamarlos corpus humano, gold o aprobados. Mantener CONTENIDO-30 separado de DATA-30, RUNTIME-30 y COMPRENSIÓN-30.

---

# MANDATO OPERATIVO VIGENTE — CONTENIDO-30 / CARPETA 1

**Este mandato operativo fue actualizado por solicitud expresa del propietario el 2026-12-01 y prevalece sobre las instrucciones históricas incompatibles más abajo.** La tarea principal de cada continuación es PRODUCIR Y AMPLIAR CONTENIDO LINGÜÍSTICO ORIGINAL EN LOS 30 IDIOMAS BASE. Crear prosa, narraciones, diálogos, instrucciones, léxico contextual y ejemplos morfológicos/sintácticos directamente en cada lengua, guardándolos en `data/own-language-packs/drafts/`. No traducir desde una lengua pivote ni copiar contenido de terceros. Un texto asistido por IA cuenta como contenido original producido, pero debe permanecer etiquetado como borrador y no presentarse como corpus humano, gold ni recurso aprobado sin revisión competente y derechos demostrados. Las dos últimas entregas añaden `own-original-directives-requests-60-v0.1.0.jsonl` (30 directivas + 30 peticiones corteses) y `own-original-concessive-purpose-60-v0.1.0.jsonl` (30 concesivas + 30 finales/de propósito), ambas con dos registros por idioma; fichas `docs/OWN_ORIGINAL_DIRECTIVES_REQUESTS_60.md` y `docs/OWN_ORIGINAL_CONCESSIVE_PURPOSE_60.md`. No repetir esas familias ni lotes existentes. El lote de 60 ejemplos de estructura tópico-comentario y discurso referido indirecto ya está publicado en `data/own-language-packs/drafts/own-original-information-structure-reported-speech-60-v0.1.0.jsonl`, con ficha `docs/OWN_ORIGINAL_INFORMATION_STRUCTURE_REPORTED_SPEECH_60.md`. El lote `own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl` ya está publicado y documentado: 30 focos contrastivos + 30 interrogativas indirectas, con verificador y cuatro pruebas. El lote `own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl` ya está publicado y documentado: 30 ejemplos de evidencialidad reportativa basada en registro documental y 30 de autocorrección discursiva. Cuenta con verificador, cuatro pruebas y comando npm. También se publicó `own-original-alternative-coordination-resultative-clauses-60-v0.1.0.jsonl`: 30 disyunciones coordinadas + 30 cláusulas consecutivas/resultativas, una de cada clase por idioma base, con verificador, cuatro pruebas y comando npm. La generación comprobó 60 IDs únicos y spans UTF-16 exactos. Siguiente continuación: inspeccionar otra vez todo el inventario y producir dos familias originales no cubiertas; no repetir condicionales, concesivas/finales, relativas/completivas, causa, foco, tópico, preguntas, evidencialidad o modalidad. Mantener borradores candidatos hasta revisión competente. No volver a kits o auditorías como trabajo principal. Mantener separados CONTENIDO-30, DATA-30, RUNTIME-30 y COMPRENSIÓN-30. Un lote de textos no aumenta por sí solo la aceptación del runtime ni de corpus/gold. Mantener la política de desarrollo propio y privacidad.

---

# MANDATO DE PRODUCTO — ENTREGA 3 DE DICIEMBRE DE 2026 (PRIORIDAD P0)

El producto completo es un creador de mundos e idiomas ficticios, no solo una tubería de adquisición de 30 idiomas. Lee obligatoriamente `PRODUCTO_Y_RESPONSABILIDAD_AREA_1.md` y `../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md` antes de trabajar. Área 1 es propietaria de ingesta/lectura/Unicode/estructura/segmentación y de los recursos/constructor de idiomas ficticios (fonología, escritura, pronunciación, ortografía, morfología, sintaxis, gramática, léxico, derivación, semántica, dialectos y diccionarios). Los 30 idiomas base de infraestructura son distintos de los idiomas ficticios que crea el usuario. No duplicar el grafo narrativo de Área 2 ni los analizadores de Área 3. Priorizar código ejecutable integrado al anfitrión, pruebas y demo; documentación sola no cierra una tarea. No afirmar generación visual, OCR ni cobertura lingüística sin implementación y prueba real.

---

# CARPETA 1 — INGESTA, LECTURA Y COMPRENSIÓN ESTRUCTURAL

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Carpeta asignada:** `1/`  
**Identificador del área:** `ingestion`  
**Rama:** `main`  
**Idioma de documentación:** español  
**Implementación:** TypeScript/JavaScript puro.



## REGLA TRANSVERSAL PROPIO-01 — DESARROLLO PROPIO, SIN PROGRAMAS DE TERCEROS

El Motor Literario completo se construye por nuestro equipo, desde cero. Leer y obedecer `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` antes de implementar. No integrar ni delegar capacidades a programas, bibliotecas, frameworks, SDK, motores, modelos preentrenados, APIs o servicios de terceros. Cada algoritmo, parser, segmentador, OCR, analizador, motor de traducción, normalizador, almacenamiento y adaptador funcional debe ser diseño e implementación propios. No añadir paquetes funcionales ni binarios externos.

Node.js, TypeScript, Git y CI se consideran únicamente herramientas de infraestructura de desarrollo descritas como excepciones explícitas en PROPIO-01; no son capacidades del producto. No sumar otras herramientas/dependencias sin autorización del propietario.

Los conjuntos de datos externos no son programas, pero tampoco se convierten en propiedad intelectual propia por descargarlos. Se mantienen fuera del runtime, aislados como referencia/evaluación y con licencia/procedencia; los recursos funcionales y corpus de producto deben crearse, encargarse o recopilarse con derechos concedidos al proyecto. No usar el manuscrito del usuario para entrenar o evaluar sin autorización expresa.

## PRIORIDAD VIGENTE DE CARPETA 1 — PRODUCCIÓN CONTENIDO-30

Cuando el propietario diga «continúa», «sigue» o equivalente, el trabajo principal de esta carpeta es crear y ampliar contenido lingüístico original en los 30 idiomas base. Cada tanda debe añadir textos o datos sustantivos directamente redactados en las lenguas objetivo y guardados en `data/own-language-packs/drafts/`. Antes de elegir una familia, revisar el inventario y los lotes existentes para evitar repeticiones; crear IDs nuevos, metadatos honestos y spans UTF-16 cuando haya anotaciones.

Los borradores asistidos por IA sí cuentan como contenido original producido, pero se mantienen como `candidate`, con revisión nativa, derechos y privacidad pendientes. No son corpus humano/empírico, gold ni recursos aprobados; no integrarlos en manifiestos sin superar sus revisiones.

## SEPARACIÓN OBLIGATORIA DE FASES Y CONTADORES

CONTENIDO-30 es la producción de borradores originales propios. DATA-30 es la adquisición/preparación/ingesta de escritos con procedencia y derechos. RUNTIME-30 es la aceptación del procesamiento real de cada idioma en el pipeline. COMPRENSIÓN-30 es la interpretación lingüística/narrativa posterior. Crear 60 textos puede aumentar únicamente CONTENIDO-30; nunca suma automáticamente aceptación RUNTIME-30, corpus DATA-30 ni comprensión COMPRENSIÓN-30.

El runtime debe seguir avanzando y conservar sus criterios en `../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md` y `RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md`, pero esos contadores técnicos no reemplazan la instrucción explícita de producir contenido cuando el propietario pide continuar. Mantener separados ambos frentes y documentar el estado real de cada uno.

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Carpeta asignada:** `1/`  
**Identificador del área:** `ingestion`  
**Rama:** `main`  
**Idioma de documentación:** español  
**Implementación:** TypeScript/JavaScript puro.

## INSTRUCCIÓN DE ARRANQUE PARA LA IA

Cuando el usuario diga «trabaja en la carpeta 1», «continúa en la carpeta 1» o una instrucción equivalente, esta carpeta es tu contexto operativo completo. Lee primero, en este orden:

1. `INSTRUCCIONES_IA.md` (mandato de ejecución).
2. `../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md` y `RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md` (fase activa, responsabilidades y puertas RUNTIME-30 → DATA-30 → COMPRENSIÓN-30).
3. `ESTADO_FASE_1_30_IDIOMAS.md` y `docs/RUNTIME30_INTEGRATION_TESTS.md` (evidencia técnica y brechas pendientes).
4. `docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md` (mandato activo de producción, inventario y control de lotes para no repetir contenido).
5. `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md` (lista fija de idiomas/variantes y referencias de datos, no criterio de aceptación RUNTIME-30).
4. `GUIA_MAESTRA_DOCUMENTACION.md` (estado y mapa de documentos).
5. `data/own-language-packs/README.md` y `data/own-language-packs/drafts/README.md` (contenido existente y brechas).
6. `docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md` (contrato para integrar y aprobar recursos).
7. `docs/PLAN_CAPTACION_ORIGINAL_30_IDIOMAS.md` (solo la vía separada de corpus humano; no bloquea la creación de borradores).
8. `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md` y `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md` (referencia histórica de candidatos externos; no son la tarea automática de cada sesión).
9. `CONTRATO_INTEGRACION.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md` (interfaces y continuidad).
10. `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`.
11. Los documentos de recursos, corpus, perfiles y segmentación que correspondan a la tarea.

Después inspecciona primero los archivos de datos existentes y sus IDs dentro de esta carpeta. Identifica qué contenido falta por idioma/variante y crea el siguiente lote original. No preguntes al usuario por textos o datos: la lista oficial y AUT-DATA-30 ya están documentadas. No selecciones una herramienta como entregable principal cuando el siguiente avance pueda ser directamente contenido lingüístico.

## 1. Tu misión
## Misión exclusiva
Construir la capa más fiable posible para **obtener información del libro**. Esta es la base de las otras dos áreas: si el texto se lee mal, se pierde el orden o las referencias, el resto del motor analizará información defectuosa.

### Incluye
- Lectura segura de archivos TXT, Markdown, EPUB, PDF digital, PDF escaneado/imágenes y DOCX.
- Detección de formato, codificación, BOM, errores de decodificación, límites de tamaño y archivos malformados.
- Extracción de texto y estructura: libro, partes, capítulos, secciones, páginas, columnas, bloques, párrafos, listas, notas, tablas, encabezados, pies y saltos.
- OCR como adaptador local opcional, cuando sea viable sin servicios remotos; separar texto reconocido de texto digital y conservar página/coordenadas/confianza del OCR.
- Reconstrucción del orden de lectura, continuidad entre páginas, encabezados repetidos, notas al pie y bloques de maquetación.
- Segmentación robusta en capítulos, párrafos, oraciones, cláusulas, diálogo, citas y unidades lingüísticas.
- Tokenización, normalización reversible, detección de idioma y análisis morfológico/sintáctico de apoyo, siempre con límites y evidencia.
- Mapas de offsets UTF-16 desde cualquier texto normalizado o reconstruido hacia la fuente canónica.
- Detección de texto ausente, duplicado, corrupto, truncado, fuera de orden o de extracción dudosa.
- Fixtures de libros reales de prueba y documentos sintéticos adversos, respetando derechos de autor y sin incluir obras completas protegidas en el repositorio.

### No incluye
- Resolver definitivamente quién es un personaje o qué significa una acción.
- Crear el canon narrativo, relaciones, cronologías interpretadas o arcos de personajes.
- Evaluar estilo, calidad, contradicciones narrativas o cabos sueltos.
- Crear interfaz gráfica, botones o flujos del programa anfitrión.


## 2. Restricción absoluta de carpeta

**Todo lo que desarrolles, modifiques o documentes debe permanecer dentro de `1/`.**

- No editar, crear, borrar, renombrar ni mover archivos fuera de `1/`.
- No modificar `base de datos/Motor-Literario/`, `docs/`, la raíz ni las otras carpetas numeradas.
- No modificar archivos de las otras dos IA.
- No escribir documentación de tu trabajo en otra ubicación.
- No copiar ni reemplazar módulos existentes fuera de tu carpeta.
- Puedes leer documentación/código del motor principal para comprender el estado actual, los contratos y evitar duplicaciones; la lectura no autoriza a modificarlos.
- Si detectas que una corrección requiere tocar un archivo externo, documenta en tu carpeta una propuesta de integración con ruta, motivo, cambio sugerido, riesgos y pruebas. No la ejecutes.

Estas reglas son obligatorias incluso si una solución parece más rápida modificando el motor principal.

## 3. Desarrollo independiente y futura integración

- Trabaja como paquete autónomo integrable, no como prototipo aislado.
- Sigue exactamente `CONTRATO_INTEGRACION.md`.
- No importes código fuente de `../1`, `../2` ni `../3`; durante el trabajo paralelo no dependas de la implementación de otra IA.
- Implementa adaptadores, contratos públicos y pruebas propios.
- Usa datos serializables y contratos explícitos. No acoples tu paquete a la interfaz gráfica ni a detalles privados del anfitrión.
- Mantén identificadores, tipos, offsets UTF-16, evidencia, estados y versiones compatibles con el contrato común.
- Diseña dependencias de forma que la integración final sea composición de paquetes/adaptadores, no una reescritura.
- Si necesitas una capacidad de otra área, define la entrada/salida requerida y usa fixtures o dobles de prueba; no la implementes dentro de tu carpeta como duplicado de la otra área.

## 4. Reglas permanentes del motor

- El runtime de producto es TypeScript/JavaScript puro. No ampliar Rust como runtime.
- No usar servicios remotos ni exigir conexión a internet.
- El motor no actúa autónomamente: las operaciones especializadas requieren una solicitud explícita del usuario. La carga inicial del libro solo permite la preparación necesaria para incorporarlo.
- No modificar el manuscrito, confirmar el canon ni aplicar sugerencias por iniciativa propia.
- No inventar hechos, personajes, relaciones, motivaciones, causalidad, cronología, páginas ni evidencia.
- Diferenciar dato explícito, candidato, inferencia, ambigüedad, falta de evidencia, contradicción y dato desconocido.
- Preservar proyecto, documento, revisión, fragmento literal, offsets y procedencia.
- Aislar todos los datos por proyecto.
- Usar límites de memoria, texto, tiempo y cantidad; informar cuándo se alcanzan.
- Preferir algoritmos deterministas, pruebas reproducibles y errores explícitos.
- No declarar completado lo que no se haya implementado y probado.

## Meta estratégica obligatoria: 30 idiomas

La meta oficial de esta área es dar soporte real a los 30 idiomas definidos en docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md. Debes leer ese documento al comenzar cualquier tarea relacionada con idioma, libro o estructura. No basta con aceptar un código de idioma: debes desarrollar detección, escritura, segmentación, Unicode, RTL/LTR, OCR cuando corresponda, preservación de estructura y evidencia por idioma. El estado debe distinguir idioma detectado, capacidad parcial y capacidad validada. La traducción de libros y la asistencia de escritura dependen de las tres áreas; tu responsabilidad es entregar una fuente documental fiel y reconstruible. Mantén toda modificación dentro de 1/.

## 5. Documentación obligatoria de cada avance

**No existe avance sin documentación completa.** En el mismo cambio/commit que el código:

1. Actualiza `ESTADO_Y_PROGRESO.md`: qué quedó implementado, qué es parcial, qué falta y qué no se verificó.
2. Añade una entrada en `BITACORA_DE_DESARROLLO.md`: fecha, objetivo, archivos, decisiones, implementación, pruebas, resultados, límites y commit.
3. Actualiza `PLAN_DE_TRABAJO.md` si cambian prioridades o tareas.
4. Actualiza o añade documentos técnicos específicos en `docs/` cuando cambien contratos, algoritmos, formatos, límites o arquitectura.
5. Añade pruebas automatizadas para cada comportamiento nuevo y cada corrección.
6. Registra explícitamente pruebas ejecutadas y su resultado real. No afirmar que una prueba pasó si no se ejecutó.
7. Documenta decisiones descartadas y por qué, cuando sean relevantes.

La documentación debe permitir que otra IA continúe sin preguntarte qué hiciste ni por qué.

## 6. Calidad y validación

Antes de cerrar cada avance:
- Ejecuta typecheck, build y pruebas locales disponibles en tu paquete.
- Añade pruebas positivas, negativas, casos límite, entradas malformadas, ambigüedades y regresiones.
- Comprueba determinismo, aislamiento por proyecto y protección de recursos.
- Comprueba que las evidencias apuntan a los offsets correctos.
- Revisa que no haya importaciones externas ni archivos modificados fuera de `1/`.
- Declara las pruebas que no pudiste ejecutar y el motivo.
- No ocultes fallos de CI.

## 7. Forma de trabajo en cada sesión

1. Lee los cinco documentos operativos.
2. Revisa los últimos commits y cambios de tu carpeta.
3. Comprueba el estado real del código y de las pruebas; no confíes ciegamente en la bitácora.
4. Selecciona una tarea prioritaria y concreta.
5. Diseña antes de codificar, evitando duplicar funciones.
6. Implementa con límites y manejo de errores.
7. Escribe pruebas.
8. Ejecuta validaciones.
9. Documenta completamente.
10. Publica cambios en `main` únicamente dentro de tu carpeta.
11. Deja el estado listo para que otra sesión continúe.

Si el usuario solo dice «continúa», continúa el siguiente elemento pendiente de tu plan. No repitas análisis ya resueltos ni te quedes en propuestas: desarrolla código real, pruebas y documentación.

## 8. Cierre obligatorio de cada tanda

Al terminar, informa brevemente al usuario:
- Qué capacidad real implementaste.
- Archivos creados/modificados dentro de tu carpeta.
- Pruebas ejecutadas y resultado exacto.
- Limitaciones pendientes.
- Commit y próximo paso.

No afirmes que el motor completo está integrado: cada carpeta desarrolla un paquete independiente hasta la integración final coordinada.


## 10. Concurrencia con las otras dos IA

Las tres IA pueden trabajar al mismo tiempo sobre `main`, pero cada una es propietaria exclusiva de su carpeta.

- Antes de publicar, actualiza tu copia local/remota de `main` y comprueba los cambios recientes.
- Tu commit solo puede contener rutas que comiencen por `1/`.
- Nunca uses force-push ni sobrescribas commits ajenos.
- Si otra IA publicó mientras trabajabas, integra primero los cambios nuevos de `main` y vuelve a publicar tu commit; conserva íntegramente sus carpetas.
- No edites un contrato compartido en las otras carpetas. Si propones cambiarlo, registra la propuesta dentro de tu carpeta y espera coordinación.
- No asumas que porque una carpeta ajena está vacía o incompleta puedes trabajar en ella.

## 11. Prioridad vigente de Carpeta 1 — RUNTIME-30

**Estado de esta sección:** el texto siguiente conserva la referencia técnica e histórica de RUNTIME-30. La prioridad operativa actual fue cambiada por solicitud expresa del propietario: CONTENIDO-30 está activa y requiere producir nuevos datos originales en las 30 lenguas base antes de retomar el siguiente bloque de runtime. No usar la especificación histórica RUNTIME-30 para posponer la producción de contenido solicitada. Los contadores de contenido producido, datos aprobados y runtime aceptado continúan separados.

Cada continuación debe elegir una capacidad de runtime pendiente y avanzar código ejecutable, integración y pruebas por idioma. El último avance amplió `tests/runtime-30-integration.test.mjs` a **dos muestras sintéticas originales por idioma base** (30 ordinarias + 30 casos Unicode complejos). Cada muestra atraviesa el documento canónico y se segmenta en grafema, palabra y oración: **60 muestras y 180 recorridos de segmentación**. Comprueba script/dirección, continuidad y fidelidad de offsets UTF-16, reconstrucción literal y ausencia de huecos. CI [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) sobre el commit [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/commit/f090ab1db59556424e55fa9f650c54fcc8a658ce) aprobó: Área 1 **1112/1112**, Área 2 932/932, Área 3 1372/1372 e integración 22/22, además de typecheck/build y pasos previos. En japonés mixto Han/Hiragana/Katakana el perfil conserva `partially-determined`; no se fuerza LTR.

**No elevar el contador de aceptación integral** por estos smoke tests. Distinguir: catálogo 30/30; recorrido técnico con 2 muestras 30/30; RUNTIME-30 plenamente aceptado: pendiente de variantes regionales, pruebas negativas/ambiguas más amplias, calibración lingüística y pruebas multiplataforma. Ver `docs/RUNTIME30_INTEGRATION_TESTS.md`.

**Último subavance de evidencia (2026-12-02):** LNG-003A 1.1.0 añade marcadores propios por subcadena en chino/japonés/tailandés (escritura continua) y tamil (formas aglutinadas), con mapeo exacto a texto literal/offsets UTF-16 y salida aún `und`. La evidencia se propaga a LNG-003E por oración mediante `substringMarkerOccurrences`. CI #4348 [aprobó el workflow completo](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46775863308): Área 1 1114/1114, Área 2 932/932, Área 3 1390/1390, integración 23/23. Commits de implementación/corrección: `40aa67577cd2`, `e1e183e629cb`, `388f7c5d120e`. No convertir estos candidatos en detección ni en idiomas aceptados.

## 12. Gobierno del desarrollo integral
Lee y aplica `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md` antes de tareas nuevas. Las tres carpetas son el espacio completo del programa: implementa tu parte funcional, adaptadores, fixtures, pruebas y documentación. Independencia significa propiedad exclusiva y ausencia de imports cruzados, no desconexión: coordina mediante contratos versionados y fixtures. Mantén 30 idiomas/870 direcciones como requisito transversal y mide cobertura por idioma, variante, operación y formato. Sigue G0–G6; no declares integración por existir módulos aislados.


## 13. Inventario maestro obligatorio — seguir la fase activa RUNTIME-30

Antes de elegir una tarea, leer y aplicar en este orden:
1. `RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md` — responsabilidad y aceptación del runtime.
2. `../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md` — orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 y reparto entre carpetas.
3. `INDICE_OPERATIVO.md` — mapa de módulos, pruebas y contratos de Área 1.
4. `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` — operaciones y estado por idioma; no convertir smoke tests en aprobación integral.
5. `docs/LANGUAGE_RUNTIME_PROFILE.md`, `docs/LANGUAGE_SEGMENTER.md`, `docs/UNICODE_GRAPHEME_AUDIT.md`, `docs/BYTE_UTF16_OFFSET_MAP.md` y `docs/CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION.md`.
6. Revisar las implementaciones y tests públicos en `src/` y `tests/` antes de modificar.

### Subfase vigente obligatoria — RUNTIME-30 por idioma

Continuar las brechas de runtime con código ejecutable integrado al punto de entrada público. Ampliar pruebas positivas, negativas y ambiguas, escrituras complejas, offsets, locales aceptados y comportamiento en límites. Cada avance debe identificar qué idiomas/operaciones ejecutó, qué evidencia generó, qué omisiones conserva y qué falta. La nueva referencia de smoke test es `docs/RUNTIME30_INTEGRATION_TESTS.md`.

Los inventarios de fuentes, licencias, corpus, variantes de DATA-30 y las órdenes AUT-DATA-30 se conservan para la fase posterior de Área 2. No son bloqueos previos para continuar RUNTIME-30 ni una orden de adquisición vigente para esta carpeta. Mantener la política de desarrollo propio y no incorporar programas/datos de terceros como recursos funcionales.

## 14. Recursos lingüísticos de DATA-30 — referencia diferida

Los manifiestos, borradores, contadores de familias y paquetes descritos en LNG-011B pertenecen a la futura fase DATA-30. No forman el criterio de cierre de RUNTIME-30 y no deben recibir nuevas tandas de adquisición desde Carpeta 1 mientras la Fase 1 siga abierta.

Los paquetes existentes se conservan sin promoverlos ni modificarlos por apariencia. Su estado de revisión/derechos sigue separado del runtime. Consultar la arquitectura maestra para el traspaso a Carpeta 2 cuando RUNTIME-30 esté aceptada.

## 15. Autorización AUT-DATA-30 — alcance diferido y uso permitido en Área 1

La autorización del propietario para crear por cuenta propia los materiales necesarios sigue registrada. **No altera el reparto vigente de fases:** la adquisición de escritos y la producción de grandes lotes de contenido pertenecen a DATA-30 / Carpeta 2, después de cerrar RUNTIME-30.

En Carpeta 1 se permite crear exclusivamente las muestras sintéticas originales necesarias para probar el runtime, etiquetándolas como fixtures de QA y sin presentarlas como corpus humano, gold ni recursos aprobados. No copiar ni incorporar contenido de terceros. La prioridad operativa sigue siendo código de runtime, integración, tests y validación por idioma conforme a `RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md`.

## Registro operativo — OWN-MORPH-SYNTAX-120 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl`: 120 registros nuevos, cuatro por idioma base, distribuidos en dos clases morfológicas y dos sintácticas. Ver `docs/OWN_ORIGINAL_MORPHOLOGY_SYNTAX_120.md`. Son borradores asistidos, fuera de manifiestos y pendientes de revisión nativa, derechos y privacidad; no son corpus humano ni gold.

**Siguiente sesión:** producir contenido original diferenciado para las variantes regionales y seguir ampliando morfología/sintaxis. No sustituir el contenido por kits, auditorías ni documentación instrumental.

## Registro operativo — OWN-REGIONAL-LEXICAL-67 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl` con 67 registros originales, uno para cada etiqueta regional adicional del inventario. Cada registro incluye lema, forma observada, glosa, categoría candidata y ejemplo contextual en la lengua objetivo. Ver `docs/OWN_REGIONAL_LEXICAL_VARIATION_67.md`.

El lote se verificó tras publicarse: 67 filas JSONL, 67 tags exactos, 67 IDs únicos, 78.864 bytes UTF-8. Los datos siguen siendo borradores asistidos con revisión regional/nativa, derechos y privacidad pendientes; no son corpus empírico, gold ni paquetes integrados.

**Siguiente continuación:** crear diálogos y micro-narrativas originales para las 67 variantes, y ampliar las familias morfológicas/sintácticas cuando existan diferencias candidatas justificables. No sustituir datos por kits o auditorías.

## Registro operativo — OWN-REGIONAL-DIALOGUE-NARRATIVE-134 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-regional-dialogue-micronarrative-67-v0.1.0.jsonl`: 67 pares de contenido para las 67 variantes regionales adicionales. Cada tag recibe un diálogo de dos turnos y una micro-narrativa original (134 unidades en total). Ver `docs/OWN_REGIONAL_DIALOGUE_MICRONARRATIVE_67.md`.

Validación tras publicación: 67 filas JSONL, 67 tags coincidentes, 67 IDs únicos, 134 unidades, 89.970 bytes UTF-8 y trazabilidad de borrador/no integración comprobada. Revisión nativa/regional, derechos y privacidad pendientes; no es corpus humano ni gold.

**Siguiente sesión:** crear paradigmas morfológicos y estructuras sintácticas candidatas por variante, y ampliar los registros contextuales en idiomas base. No detener la creación esperando textos del usuario ni corpus humano; no copiar recursos de terceros.

## Registro de continuidad — OWN-REGIONAL-MORPH-SYNTAX-134 (2026-12-01)

Se creó y verificó un lote de 134 registros morfológicos/sintácticos para las 67 variantes adicionales (uno de cada familia por tag). Ficha: `docs/OWN_REGIONAL_MORPHOLOGY_SYNTAX_134.md`. El siguiente lote debe ampliar datos originales de fenómenos verbales, concordancia, derivación y subordinación en los 30 idiomas base. No esperar aportes del propietario, no copiar terceros y no sustituir creación de datos por kits/auditorías.

## Continuidad de datos base — OWN-BASE-VERB-AND-SYNTAX-60 (2026-12-01)

Se publicó y verificó `own-original-verb-syntax-60-v0.1.0.jsonl`: 60 registros nuevos, dos por cada idioma base (30 paradigmas verbales y 30 oraciones con subordinación causal). El lote incluye formas flexivas o construcciones analíticas según la tipología de cada lengua. Bytes UTF-8: 82698; SHA-256: `396d7642810f86934bb1eb94906169c9bd6d8c86dbca59b421a7c90892f4979f`. Ficha: `docs/OWN_ORIGINAL_VERB_SYNTAX_60.md`. La siguiente sesión debe ampliar derivación/compuestos y subordinación condicional en los 30 idiomas.

## Continuidad base — OWN-BASE-DERIV-COND-60 (2026-12-01)

Se publicó y verificó `own-original-derivation-conditional-60-v0.1.0.jsonl`: 60 registros, dos por cada idioma base, con 30 candidatos de formación de palabras y 30 oraciones condicionales anotadas. Ficha: `docs/OWN_ORIGINAL_DERIVATION_CONDITIONAL_60.md`. Bytes UTF-8: 73364; SHA-256: `19febea4a927de459b72c475748f00e87de8ed5955f3aa18a022e3bb866d9ecf`. Siguiente ampliación: cláusulas relativas y completivas y nuevos patrones de concordancia.


## Registro operativo — OWN-BASE-PERFECTIVE-PAST-FUTURE-60 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-original-perfective-past-future-60-v0.1.0.jsonl`: 60 registros nuevos, 30 de aspecto perfectivo/resultativo y 30 de referencia pasada/futura, con dos registros por cada uno de los 30 idiomas base. Ficha: `docs/OWN_ORIGINAL_PERFECTIVE_PAST_FUTURE_60.md`; verificador: `scripts/verify-own-perfective-past-future-60.mjs`; pruebas: `tests/own-perfective-past-future-60.test.mjs`; comando: `npm run verify:perfective-past-future`.

La generación comprobó 60 filas, 60 IDs únicos, 30/30 idiomas y spans UTF-16 exactos. Durante la revisión se corrigió la ubicación de las marcas auxiliares de una letra en francés y rumano y se fijó hebreo RTL. El estado sigue siendo borrador asistido por IA, revisión nativa/derechos/privacidad pendientes, no corpus humano, no gold y sin integración en paquetes. No se ejecutaron Node.js/npm ni CI remota desde esta sesión.

**Siguiente sesión obligatoria:** crear directamente 60 ejemplos de cláusulas relativas y completivas en los 30 idiomas base; no repetir los lotes anteriores ni sustituir la producción por auditorías o kits.


## Registro operativo — OWN-BASE-EVIDENTIAL-EPISTEMIC-60 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-original-evidential-epistemic-60-v0.1.0.jsonl`: 60 filas nuevas, 30 de inferencia a partir de evidencia visual y 30 de posibilidad/incertidumbre epistémica, dos por idioma base. Ver `docs/OWN_ORIGINAL_EVIDENTIAL_EPISTEMIC_60.md`; verificador `scripts/verify-own-evidential-epistemic-60.mjs`; pruebas `tests/own-evidential-epistemic-60.test.mjs`; comando `npm run verify:evidential-epistemic`.

Prevalidación de generación: 60 registros, 60 IDs únicos, 30/30 idiomas, spans UTF-16 exactos y relación señal→proposición/marcador→alcance. Borradores IA con revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, sin integración. No se ejecutaron Node.js/npm ni CI para este lote desde el entorno de edición.

**Siguiente sesión:** producir directamente 60 ejemplos de gradación comparativa/superlativa y cuantificación escalar, dos por idioma base.


## Registro operativo — OWN-BASE-COMPARISON-QUANTITY-60 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-original-comparison-quantity-60-v0.1.0.jsonl`: 60 registros, 30 comparativos de grado y 30 de cuantificación de cantidad pequeña/restringida, dos por cada idioma base. Ficha: `docs/OWN_ORIGINAL_COMPARISON_QUANTITY_60.md`; verificador `scripts/verify-own-comparison-quantity-60.mjs`; pruebas `tests/own-comparison-quantity-60.test.mjs`; comando `npm run verify:comparison-quantity`.

La generación comprobó IDs únicos, cobertura 30/30 y spans UTF-16 exactos. Los registros se mantienen como borradores IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold ni integración. Node.js/npm y CI para este lote todavía deben ejecutarse.

**Siguiente sesión:** producir 60 ejemplos originales de relaciones espaciales, trayectorias y localización en los 30 idiomas base.


## Registro operativo — OWN-BASE-SPATIAL-PATH-60 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-original-spatial-path-60-v0.1.0.jsonl`: 30 relaciones locativas estáticas y 30 trayectorias con origen, recorrido y meta, dos por idioma base. Ficha `docs/OWN_ORIGINAL_SPATIAL_PATH_60.md`; verificador `scripts/verify-own-spatial-path-60.mjs`; pruebas `tests/own-spatial-path-60.test.mjs`; comando `npm run verify:spatial-path`.

La generación comprobó 60 registros, 60 IDs únicos, cobertura 30/30 y coincidencia de spans UTF-16 con cada subcadena marcada. Borradores IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold y sin integración. Node.js/npm/CI para este lote deben confirmarse en el workflow.

**Siguiente sesión:** producir 60 ejemplos de cláusulas relativas y completivas, dos por cada idioma base.


> **CONTINUIDAD ACTUALIZADA — 2026-12-02:**

Se publicó `own-original-instrumental-comitative-60-v0.1.0.jsonl`: 30 instrumentales de medio/herramienta + 30 comitativos de acompañamiento humano, dos registros por idioma en los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md`; comando `npm run verify:instrumental-comitative`; verificador y cuatro pruebas añadidos. No repetir estas clases. Mantener la distinción entre instrumento inanimado usado en una acción activa y agente de una pasiva, así como entre acompañante humano y herramienta. Recuperación remota: 60 filas, 30/30, 60 IDs/oraciones únicas, perfiles alineados y 0 spans incorrectos. Próxima sesión: auditar el inventario completo y añadir dos familias verdaderamente nuevas. Los contadores DATA-30/RUNTIME-30/COMPRENSIÓN-30 no cambian por este lote. Borradores IA, revisión nativa/derechos/privacidad pendientes; no corpus humano ni gold.


## Continuidad de contenido — OWN-BASE-VOCATIVE-DIRECT-QUOTATION-60 (2026-12-02)

Se publicó `own-original-vocative-direct-quotation-60-v0.1.0.jsonl`: 30 llamadas vocativas y 30 citas directas, dos registros por cada idioma base. Ficha `docs/OWN_ORIGINAL_VOCATIVE_DIRECT_QUOTATION_60.md`; verificador, cuatro pruebas y comando `npm run verify:vocative-direct-quotation`. Prevalidación de generación: 60 registros/IDs/oraciones, cobertura 30/30 y 210 spans UTF-16 exactos. No confundir estas citas con discurso indirecto ya cubierto, ni los vocativos con meras menciones de nombres. Borradores originales asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes; no corpus empírico, gold ni integración. Próxima continuación: auditar el inventario global antes de escoger dos fenómenos verdaderamente nuevos; mantener el foco en añadir ejemplos en cada idioma.


## Continuidad de contenido — OWN-BASE-APOLOGY-GRATITUDE-60 (2026-12-02)

Se añadieron 60 registros candidatos: 30 disculpas con reconocimiento de la incidencia y compromiso de reparación y 30 agradecimientos por ayuda concreta, con dos por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_APOLOGY_GRATITUDE_60.md`; verificador, cuatro pruebas y comando `npm run verify:apology-gratitude`. Prevalidación local de generación: 60 IDs y oraciones únicas, cobertura 30/30 y 210 spans UTF-16 exactos. No son corpus humano, gold ni paquetes integrados; la revisión nativa/regional, derechos y privacidad siguen pendientes. Próxima continuación: revisar inventario y agregar dos fenómenos realmente no cubiertos, sin reutilizar disculpas ni agradecimientos como familias nuevas por simple cambio de nombre.




**CI posterior — vocativo/cita directa:** workflow [#46816549994](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816549994) terminó en success: Área 1 type-check/build PASS y 1220/1220 pruebas PASS; Área 2 1013/1013, Área 3 1556/1556 e integración cruzada 23/23. El resultado es estructural y automatizado; no equivale a revisión lingüística humana.




**CI posterior — disculpa/agradecimiento:** workflow [#46816780039](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816780039) terminó en success. Área 1 type-check/build PASS y suite 1224/1224; Área 2 1013/1013; Área 3 1556/1556; integración cruzada 23/23. El estado lingüístico de las muestras continúa candidate, pendiente de revisión nativa/regional.
> **NUEVO LOTE CONTENIDO-30 — CAMBIO TEMPORAL DE ROLES — 2026-12-02:** se añadió `own-original-character-role-change-60-v0.1.0.jsonl`, con 30 asignaciones iniciales del rol de responsable del archivo + 30 sustituciones explícitas por el rol de coordinador de reparación del puente, dos registros por idioma base. Ficha `docs/OWN_ORIGINAL_CHARACTER_ROLE_CHANGE_60.md`; verificador `npm run verify:character-role-change`; cuatro pruebas en `tests/own-character-role-change-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 30 pares enlazados por entidad/línea temporal, 60 IDs/textos únicos y 180 spans UTF-16 exactos; cero errores de offsets. Borradores originales asistidos por IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — SÍMIL/METÁFORA — 2026-12-02:** se añadió `own-original-simile-metaphor-60-v0.1.0.jsonl`, con 30 comparaciones explícitas + 30 metáforas originales, dos registros por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_SIMILE_METAPHOR_60.md`; verificador `npm run verify:simile-metaphor`; cuatro pruebas en `tests/own-simile-metaphor-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/textos únicos y 270 spans UTF-16 exactos (cinco por símil, cuatro por metáfora), cero errores de offsets/marker nesting. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — IMÁGENES TÁCTILES/OLFATIVAS — 2026-12-02:** se añadió `own-original-sensory-imagery-tactile-olfactory-60-v0.1.0.jsonl`, con 30 muestras táctiles + 30 olfativas, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_TACTILE_OLFACTORY_60.md`; verificador `npm run verify:sensory-imagery`; cuatro pruebas en `tests/own-sensory-imagery-tactile-olfactory-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 330 spans UTF-16 exactos (seis por muestra táctil, cinco por olfativa); las muestras táctiles incluyen localización corporal explícita. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI SÍMIL/METÁFORA #46824464418:** Carpeta 1 build/type-check y suite PASS; Carpeta 2 build/suite PASS; auditoría QA 30/97 PASS. Workflow global FAILURE por build/type-check de Carpeta 3; tests de Carpeta 3 e integración omitidos. Evidencia en `docs/OWN_ORIGINAL_SIMILE_METAPHOR_60.md`.

> **CI IMÁGENES TÁCTILES/OLFATIVAS #46824964667:** snapshot posterior a la corrección hebrea; Carpeta 1 build/type-check y suite PASS; Carpeta 2 build/type-check y suite PASS; verificación de muestras base, ingesta local y auditoría QA 30/97 PASS. Workflow global FAILURE por build/type-check de Carpeta 3; suite de Carpeta 3 e integración omitidas. Evidencia y límites en `docs/OWN_ORIGINAL_SENSORY_IMAGERY_TACTILE_OLFACTORY_60.md`.

> **NUEVO LOTE CONTENIDO-30 — IMÁGENES VISUALES/AUDITIVAS — 2026-12-02:** se añadió `own-original-sensory-imagery-visual-auditory-60-v0.1.0.jsonl`, con 30 muestras visuales + 30 auditivas, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_VISUAL_AUDITORY_60.md`; verificador `npm run verify:sensory-visual-auditory`; cuatro pruebas en `tests/own-sensory-imagery-visual-auditory-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 300 spans UTF-16 exactos; pistas y estímulos están dentro de las expresiones sensoriales anotadas. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI IMÁGENES VISUALES/AUDITIVAS #46825456155:** Carpeta 1 build/type-check y suite PASS; Carpeta 2 build, auditorías de paquetes/muestras e ingesta PASS; compilación de Carpeta 3 FAILURE, con suite e integración omitidas. Al corte, suite de Carpeta 2 y auditoría QA 30/97 en curso. Evidencia en `docs/OWN_ORIGINAL_SENSORY_IMAGERY_VISUAL_AUDITORY_60.md`.

> **NUEVO LOTE CONTENIDO-30 — IMÁGENES GUSTATIVAS (AMARGO/DULCE) — 2026-12-02:** se añadió `own-original-sensory-imagery-gustatory-bitter-sweet-60-v0.1.0.jsonl`, con 30 muestras amargas + 30 dulces, dos registros en cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_GUSTATORY_BITTER_SWEET_60.md`; verificador `npm run verify:sensory-gustatory`; cuatro pruebas en `tests/own-sensory-imagery-gustatory-bitter-sweet-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 360 spans UTF-16 exactos (seis por muestra); pista de sabor, estímulo y localización corporal se anotan separadamente. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI VISUAL/AUDITIVA #46825456155 — RESULTADO FINAL:** Carpeta 1 build/typecheck PASS y suite **1280/1280 PASS**; auditoría QA 30/97, muestras base e ingesta PASS. F2 suite **1020/1021 FAIL** por expectativa desactualizada 67 vs 97 tags/documentos de diálogo tras DATA-57 (snapshot tiene 388 textos). F3 build FAILURE por tipos any/unknown en dossiers de personajes y contexto pronominal; suite e integración omitidas. Evidencia exacta en `docs/OWN_ORIGINAL_SENSORY_IMAGERY_VISUAL_AUDITORY_60.md`. No modificar otras carpetas.

> **NUEVO LOTE CONTENIDO-30 — IMÁGENES TÉRMICAS/CINESTÉSICAS — 2026-12-02:** se añadió `own-original-sensory-imagery-thermal-kinesthetic-60-v0.1.0.jsonl`, con 30 muestras térmicas + 30 cinestésicas, dos registros por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_THERMAL_KINESTHETIC_60.md`; verificador `npm run verify:sensory-thermal-kinesthetic`; cuatro pruebas en `tests/own-sensory-imagery-thermal-kinesthetic-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 360 spans UTF-16 exactos; frío percibido y movimiento/equilibrio se mantienen como anotaciones candidatas, no medidas ni diagnósticos. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI GUSTATIVO #46826166956:** Carpeta 1 build/typecheck y suite **1284/1284 PASS**; Carpeta 2 build y suite **1021/1021 PASS**; auditorías de paquetes, muestras base, ingesta y QA 30/97 **PASS**. Workflow global FAILURE por type-check/build de Carpeta 3; su suite e integración quedaron omitidas. Evidencia en `docs/OWN_ORIGINAL_SENSORY_IMAGERY_GUSTATORY_BITTER_SWEET_60.md`; no modificar otras áreas.

> **CI TÉRMICO/CINESTÉSICA #46826586907:** Carpeta 1 build/typecheck y suite **1288/1288 PASS**; Carpeta 2 build y suite **1021/1021 PASS**; auditorías de paquetes, muestras, ingesta y QA 30/97 **PASS**. Workflow global FAILURE por type-check/build de Carpeta 3; suite e integración de esa carpeta omitidas. Evidencia en `docs/OWN_ORIGINAL_SENSORY_IMAGERY_THERMAL_KINESTHETIC_60.md`; no modificar otras áreas.

> **NUEVO LOTE CONTENIDO-30 — ONOMATOPEYA/PARALELISMO SINTÁCTICO — 2026-12-02:** se añadió `own-original-onomatopoeia-syntactic-parallelism-60-v0.1.0.jsonl`, con 30 muestras onomatopéyicas + 30 muestras de paralelismo sintáctico, dos registros por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_ONOMATOPOEIA_SYNTACTIC_PARALLELISM_60.md`; verificador `npm run verify:onomatopoeia-parallelism`; cuatro pruebas en `tests/own-onomatopoeia-syntactic-parallelism-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 360 spans UTF-16 exactos (cinco por onomatopeya y siete por paralelismo); cada muestra paralela tiene tres unidades y tres elementos repetidos. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — ACEPTACIÓN/RECHAZO CON ALTERNATIVA — 2026-12-02:** se añadió `own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl`, con 30 aceptaciones con compromiso + 30 rechazos condicionados que ofrecen una alternativa, dos respuestas emparejadas por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_PRAGMATICS_ACCEPTANCE_REFUSAL_60.md`; verificador `npm run verify:pragmatics-acceptance-refusal`; cuatro pruebas en `tests/own-pragmatics-acceptance-refusal-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 30 pares con la misma petición, 60 IDs/respuestas únicas y 270 spans UTF-16 exactos (cuatro por aceptación, cinco por rechazo). Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **NUEVO LOTE CONTENIDO-30 — ADVERTENCIA/TRANQUILIZACIÓN — 2026-12-02:** se añadió `own-original-pragmatics-warning-reassurance-60-v0.1.0.jsonl`, con 30 advertencias + 30 tranquilizaciones apoyadas en una evidencia narrativa, dos registros emparejados por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_PRAGMATICS_WARNING_REASSURANCE_60.md`; verificador `npm run verify:pragmatics-warning-reassurance`; cuatro pruebas en `tests/own-pragmatics-warning-reassurance-60.test.mjs`. Prevalidación directa: 60 filas, 30/30 idiomas, 30 pares con la misma situación, 60 IDs/intervenciones únicas y 270 spans UTF-16 exactos (cinco por advertencia, cuatro por tranquilización). Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30.

> **CI PRAGMÁTICA ACEPTACIÓN/RECHAZO + ADVERTENCIA/TRANQUILIZACIÓN #46828327905:** Carpeta 1 build/type-check PASS y suite **1300/1300 PASS**; ambas tandas pragmáticas incluidas. Carpeta 2 build PASS, suite **1019/1021** por dos recuentos desactualizados en `written-corpus-30.test.mjs` (20 vs 16 para `en`; 5 vs 4 docs `en-US`); auditorías base/ingesta/QA 30/97 PASS. Carpeta 3 build FAILURE por tipos en módulos narrativos; suite e integración omitidas. Evidencia en las fichas de ambos lotes. No editar otras áreas.

> **NUEVO LOTE CONTENIDO-30 — DATA-69 NUMERALES CARDINALES/ORDINALES — 2026-12-02:** se añadieron 60 oraciones originales asistidas por IA: 30 conteos cardinales de cuatro faroles y 30 expresiones ordinales de tercer farol, una de cada clase por idioma base (30/30). Archivo `data/own-language-packs/drafts/own-original-cardinal-ordinal-numerals-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CARDINAL_ORDINAL_NUMERALS_60.md`; verificador `npm run verify:cardinal-ordinal`; diez pruebas específicas. Se anotan valores 4/3, spans UTF-16 y clasificadores/unidades de conteo opcionales donde aparecen. No se asume un sistema obligatorio universal. Los textos son candidate; revisión lingüística competente, derechos y privacidad pendientes; no corpus humano, gold ni integrado. **No duplicar este lote de cardinales/ordinales concretos.** No cambiar DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no modificar Carpetas 2 o 3.



> **DATA-80 — LITOTES/CIRCUNLOQUIO EUFEMÍSTICO — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA, 30 litotes y 30 circunloquios eufemísticos, dos por idioma base. Archivo `data/own-language-packs/drafts/own-original-litotes-euphemism-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_LITOTES_EUPHEMISM_60.md`; verificador `scripts/verify-own-litotes-euphemism-60.mjs`; seis pruebas específicas. Los spans cubren la oración completa y su delimitación figurativa requiere revisión nativa. No corpus humano/gold ni integración; no cambiar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni modificar Carpetas 2 o 3.


> **DATA-81 — CONTRASTE DE REGISTRO FORMAL/INFORMAL — 2026-12-02:** 60 borradores originales asistidos por IA (30 formales/deferentes + 30 informales/familiares), emparejados por escenario en los 30 idiomas base. Archivo `data/own-language-packs/drafts/own-original-register-contrast-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_REGISTER_CONTRAST_60.md`; verificador `scripts/verify-own-register-contrast-60.mjs`; seis pruebas. Los rótulos son hipótesis candidatas, no una oposición universal; revisión nativa, regional y sociolingüística pendiente. No corpus humano/gold ni integración; no alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni otras carpetas.


> **DATA-82 — ACUERDO MATIZADO/DESACUERDO RESPETUOSO — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 acuerdos matizados y 30 desacuerdos respetuosos, emparejados por escenario editorial. Archivo `data/own-language-packs/drafts/own-original-qualified-agreement-disagreement-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_QUALIFIED_AGREEMENT_DISAGREEMENT_60.md`; verificador `npm run verify:qualified-agreement-disagreement`; siete pruebas específicas. Incluye spans UTF-16 para la pista de postura. Fuerza pragmática, cortesía y naturalidad son candidatas y requieren revisión nativa/regional. No corpus humano/empírico, no gold ni integración; no alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni otras carpetas.


> **DATA-83 — DISCULPA RESPONSABLE/REPARACIÓN CONCRETA — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 disculpas por incumplimiento de un plazo y 30 compromisos concretos de reparación, emparejados por escenario. Archivo `data/own-language-packs/drafts/own-original-apology-accountable-repair-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_APOLOGY_ACCOUNTABLE_REPAIR_60.md`; verificador `npm run verify:apology-accountable-repair`; siete pruebas específicas. Incluye spans UTF-16. Naturalidad, cortesía, tratamiento y formulación de responsabilidad requieren revisión nativa/regional. No corpus humano/empírico, no gold ni integración; no alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-84 — SOLICITUD DE PERMISO/CONSENTIMIENTO CONDICIONADO — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 solicitudes de permiso para citar una frase de un borrador y 30 concesiones condicionadas a conservar la redacción y atribuir la autoría. Archivo `data/own-language-packs/drafts/own-original-permission-consent-conditions-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_PERMISSION_CONSENT_CONDITIONS_60.md`; verificador `npm run verify:permission-consent-conditions`; siete pruebas específicas. Incluye spans UTF-16. No constituye autorización legal real. Cortesía, tratamiento, naturalidad y alcance pragmático requieren revisión nativa/regional. No corpus humano/empírico, no gold ni integración; no alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-85 — INCERTIDUMBRE CALIBRADA/COMPROMISO DE VERIFICACIÓN — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 enunciados que expresan posibilidad no verificada y 30 compromisos de contrastar dos fuentes antes de confirmar. Archivo `data/own-language-packs/drafts/own-original-uncertainty-verification-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_UNCERTAINTY_VERIFICATION_60.md`; verificador `npm run verify:uncertainty-verification`; siete pruebas específicas. Incluye spans UTF-16. Modalidad, aspecto verbal, género, tratamiento y naturalidad requieren revisión nativa/regional. No corpus humano/empírico, no gold ni integración; no alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-88 — EVIDENCIALIDAD/ATRIBUCIÓN DE FUENTE — 2026-12-02:** se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 observaciones presentadas como percepción directa y 30 reportes atribuidos a una fuente nombrada con verificación personal pendiente. Archivo `data/own-language-packs/drafts/own-original-evidential-source-attribution-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_EVIDENTIAL_SOURCE_ATTRIBUTION_60.md`; verificador `npm run verify:evidential-source-attribution`; siete pruebas. El lote no presupone que la atribución léxica sea evidencialidad gramatical; revisar morfología, aspecto, certeza y naturalidad por lengua. Borradores IA, no corpus humano/empírico, no gold ni integración; no modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-89 — RELACIONES CONCESIVAS/CONSECUTIVAS — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas base: 30 concesivas y 30 consecutivas/resultativas, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-concession-result-relations-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CONCESSION_RESULT_RELATIONS_60.md`; verificador `npm run verify:concession-result-relations`; siete pruebas. Las etiquetas son funcionales y candidatas, no universales; revisar subordinación, partículas, conectores, aspecto y pragmática por lengua. No corpus humano/empírico, no gold ni integración; no modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-90 — RELACIONES TEMPORALES — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas base: 30 ejemplos de anterioridad y 30 de posterioridad, emparejados por escenario. Archivo `data/own-language-packs/drafts/own-original-temporal-anteriority-posteriority-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_TEMPORAL_ANTERIORITY_POSTERIORITY_60.md`; verificador `npm run verify:temporal-anteriority-posteriority`; siete pruebas. Revisar tiempo, aspecto, referencia temporal y mecanismos propios de cada lengua; no asumir equivalencia de tiempos compuestos. Borradores IA, no corpus humano/empírico, no gold ni integración; no modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-91 — CONDICIONALES Y EXCEPTIVAS — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 condiciones abiertas con consecuencia y 30 construcciones condicionales negativas/exceptivas. Archivo `data/own-language-packs/drafts/own-original-conditional-unless-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CONDITIONAL_UNLESS_60.md`; verificador `npm run verify:conditional-unless`; siete pruebas. «A menos que» no tiene equivalencia formal universal; revisar polaridad, alcance, modo, tiempo y pragmática. No corpus humano/empírico, no gold ni integración; no modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-92 — DEIXIS DEMOSTRATIVA — 2026-12-02:** 60 borradores originales IA en 30/30 idiomas: 30 referencias proximales y 30 distales. Archivo `data/own-language-packs/drafts/own-original-demonstrative-proximal-distal-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DEMONSTRATIVE_PROXIMAL_DISTAL_60.md`; verificador `npm run verify:demonstrative-proximal-distal`; siete pruebas. Revisar sistemas de dos/tres grados, visibilidad, anáfora, concordancia y variación regional; no imponer una oposición universal. No corpus humano/empírico, no gold ni integración; no modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-93 — NÚMERO GRAMATICAL — 2026-12-02:** 60 borradores originales IA en 30/30 idiomas: 30 referencias singulares y 30 plurales. Archivo `data/own-language-packs/drafts/own-original-number-singular-plural-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_NUMBER_SINGULAR_PLURAL_60.md`; verificador `npm run verify:number-singular-plural`; siete pruebas. Revisar morfología nominal, numerales, clasificadores, concordancia, animacidad y variación regional; no asumir plural morfológico obligatorio. No corpus humano/empírico, no gold ni integración; no modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-94 — CUATRO FORMAS DE TEXTO EN 30 IDIOMAS — 2026-12-02:** se añadieron 120 textos originales breves (cuatro por cada idioma base): observación descriptiva, instrucción procedimental, micro-narrativa y discurso directo. Archivo `data/own-language-packs/drafts/own-original-four-text-forms-120-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_FOUR_TEXT_FORMS_120.md`; verificador `npm run verify:four-text-forms`; cinco pruebas. Cada fila conserva spans UTF-16 completos. Borradores IA candidate, no corpus humano/empírico, no gold ni integración; revisión nativa, regional, cultural, derechos y privacidad pendientes. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-95 — POLARIDAD AFIRMATIVA/NEGATIVA — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 afirmativos y 30 negativos emparejados por el estado descrito. Archivo `data/own-language-packs/drafts/own-original-polarity-affirmative-negative-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_POLARITY_AFFIRMATIVE_NEGATIVE_60.md`; verificador `npm run verify:polarity`; seis pruebas. No se presupone una estrategia morfológica universal de negación; revisar partículas, auxiliares, cópulas, afijos y construcciones específicas. No corpus empírico ni gold, revisión pendiente y sin integración; no modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-96 — GRADO COMPARATIVO/SUPERLATIVO — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 comparativos y 30 superlativos sobre el silencio de espacios de archivo/lectura. Archivo `data/own-language-packs/drafts/own-original-degree-comparative-superlative-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DEGREE_COMPARATIVE_SUPERLATIVE_60.md`; verificador `npm run verify:degree`; seis pruebas. No se asume formación universal con sufijos: revisar partículas, construcciones analíticas, reduplicación, concordancia y estrategias léxicas por idioma. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-97 — LOCALIZACIÓN ESPACIAL INTERIOR/EXTERIOR — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 ubicaciones interiores y 30 exteriores respecto de un cajón, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-spatial-containment-in-out-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SPATIAL_CONTAINMENT_IN_OUT_60.md`; verificador `npm run verify:spatial-containment`; seis pruebas. No se asume una preposición equivalente universal: revisar adposiciones, casos, partículas locativas, clasificadores y selección verbal. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-98 — LOCALIZACIÓN ESPACIAL ARRIBA/ABAJO — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 ubicaciones superiores y 30 inferiores respecto de muebles, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-spatial-above-below-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SPATIAL_ABOVE_BELOW_60.md`; verificador `npm run verify:spatial-above-below`; seis pruebas. No asumir preposiciones equivalentes: revisar adposiciones, casos, partículas locativas, verbos y marcos de referencia. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-99 — LOCALIZACIÓN ESPACIAL DELANTE/DETRÁS — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 ubicaciones anteriores y 30 posteriores respecto de una biblioteca. Archivo `data/own-language-packs/drafts/own-original-spatial-front-behind-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SPATIAL_FRONT_BEHIND_60.md`; verificador `npm run verify:spatial-front-behind`; seis pruebas. Revisar punto de vista, orientación de fachada, trayectoria y marco de referencia; no asumir preposiciones equivalentes. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-100 — MOVIMIENTO HACIA/DESDE UN PUNTO — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 trayectorias hacia una estación y 30 que se alejan de ella. Archivo `data/own-language-packs/drafts/own-original-motion-toward-away-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_MOTION_TOWARD_AWAY_60.md`; verificador `npm run verify:motion-toward-away`; seis pruebas. No asumir equivalencia de adposiciones: revisar casos, partículas, verbos y construcciones seriales por variedad. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-101 — DIRECTIVA AFIRMATIVA Y PROHIBICIÓN — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 peticiones para cerrar una ventana y 30 prohibiciones de cerrarla. Archivo `data/own-language-packs/drafts/own-original-imperative-prohibitive-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_IMPERATIVE_PROHIBITIVE_60.md`; verificador `npm run verify:imperative-prohibitive`; seis pruebas. No asumir imperativo morfológico equivalente: validar subjuntivos, partículas, honoríficos, persona, formalidad y estrategias indirectas por variedad. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-102 — MODALIDAD: CAPACIDAD Y OBLIGACIÓN — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 expresiones de capacidad para abrir una puerta y 30 de obligación. Archivo `data/own-language-packs/drafts/own-original-modality-ability-obligation-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_MODALITY_ABILITY_OBLIGATION_60.md`; verificador `npm run verify:modality-ability-obligation`; seis pruebas. No asumir auxiliares equivalentes: revisar verbos, morfología, partículas, perífrasis y lectura contextual por variedad. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-103 — VOZ ACTIVA Y PASIVA/FOCO EN PACIENTE — 2026-12-02:** se añadieron 60 borradores originales IA en 30/30 idiomas: 30 construcciones con agente como sujeto y 30 pasivas o equivalentes de foco en paciente. Archivo `data/own-language-packs/drafts/own-original-voice-active-passive-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_VOICE_ACTIVE_PASSIVE_60.md`; verificador `npm run verify:voice-active-passive`; seis pruebas. No forzar una pasiva perifrástica donde no sea natural: validar pasiva morfológica, impersonal, voz media o foco del paciente y la expresión del agente por variedad. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-104 — RELACIONES CAUSALES Y DE PROPÓSITO — 2026-12-02:** 60 borradores originales IA en los 30 idiomas base: 30 explicaciones causales y 30 cláusulas de propósito, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-cause-purpose-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CAUSE_PURPOSE_60.md`; verificador `npm run verify:cause-purpose`; seis pruebas. Evaluar causa real/explicativa frente a intención/finalidad, no solo el conector; revisar modo, orden y ambigüedad por variedad. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-105 — PREGUNTAS DE LUGAR Y TIEMPO — 2026-12-02:** 60 borradores originales IA en los 30 idiomas base: 30 preguntas sobre dónde y 30 sobre cuándo, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-interrogative-place-time-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_INTERROGATIVE_PLACE_TIME_60.md`; verificador `npm run verify:interrogative-place-time`; seis pruebas. Validar palabras interrogativas, partículas, caso, orden, puntuación y estrategias sin inversión según lengua/variedad. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-106 — LECTURAS DISTRIBUTIVAS Y COLECTIVAS — 2026-12-02:** lote de 60 borradores originales IA en 30/30 idiomas, 30 lecturas distributivas y 30 colectivas. Archivo `data/own-language-packs/drafts/own-original-distributive-collective-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DISTRIBUTIVE_COLLECTIVE_60.md`; verificador `npm run verify:distributive-collective`; cuatro pruebas. Cada registro anota grupo, predicado y marcador candidato con offsets UTF-16. CI del workflow #46820129234 completó con éxito: build y suite 1240/1240 PASS. Esto valida compilación e integridad automatizada, no naturalidad lingüística. Revisión competente nativa/regional, cultural, derechos y privacidad pendientes; no corpus empírico ni gold, sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-107 — ASPECTO PROGRESIVO Y HABITUAL — 2026-12-02:** 60 borradores originales IA en 30/30 idiomas: 30 eventos en curso en el momento de referencia y 30 lecturas habituales/recurrentes, con dos muestras emparejadas por idioma. Archivo `data/own-language-packs/drafts/own-original-aspect-progressive-habitual-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_ASPECT_PROGRESSIVE_HABITUAL_60.md`; verificador `npm run verify:aspect-progressive-habitual`; seis pruebas. No presuponer equivalencia tipológica de progresivo: revisar morfología, auxiliares, partículas, adverbios y contexto por variedad. No corpus empírico ni gold; revisión nativa/regional, cultural, derechos y privacidad pendientes; sin integración. No alterar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-108 — CANTIDAD EXACTA Y APROXIMADA — 2026-12-02:** 60 borradores originales IA en 30/30 idiomas: 30 cantidades numéricas exactas y 30 estimaciones aproximadas; el par conserva el escenario y el numeral de referencia. Archivo `data/own-language-packs/drafts/own-original-exact-approximate-quantity-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_EXACT_APPROXIMATE_QUANTITY_60.md`; verificador `npm run verify:exact-approximate-quantity`; seis pruebas. Cada fila registra `sentenceSpan`, `quantityCueSpan`, `numeralSpan` y `countedNounSpan` en UTF-16. No suponer posición o morfología universal del marcador de cantidad: verificar alcance y naturalidad por lengua y variedad. Procedencia: borrador original IA; no corpus empírico, no gold, `packageIntegration:false`; revisión nativa/regional, cultural, derechos y privacidad pendientes. No modificar DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni carpetas 2/3.


> **DATA-148 — PROGRESO DE ENTRENAMIENTO — 2026-12-02:** el entrenador de perfiles Unicode emite un evento seguro cada 1.000 registros: filas usadas, idiomas vistos y lengua actual. No incluir transcripciones, n-gramas, IDs, contribuyentes ni hashes por oración. El callback se propaga por DATA-140 al CLI y al workflow live. Área 1 CI: 1.778/1.778 PASS; prueba de privacidad aprobada. Ficha: `docs/DATA_148_SAFE_TRAINING_PROGRESS.md`.


> **DATA-153 — LANZADOR PRIVADO EN WINDOWS — 2026-12-03:** para persistir corpus y perfiles en el equipo del propietario, usar `1/scripts/prepare-private-training-data.ps1`. El lanzador verifica Node.js 22.13.0 o superior, instala solo las dependencias de desarrollo del Área 1 y llama al pipeline completo con adquisición 30/30, auditoría de licencia/procedencia, lector SHA verificado, DATA-147, perfiles Unicode y métricas DATA-151. Admite `-MaxPerLanguage`, `-Cc0Only`, `-Resume`, `-Overwrite`, `-DryRun` y `-OutputRoot`. Por defecto guarda bajo `1/data/external-corpus/acquired/`, excluido de Git. No imprime frases ni sube corpus/modelos como artifact. **El éxito de una CI en runner temporal no significa que exista una copia persistente en el PC del propietario; esa copia solo se confirma después de ejecutar el lanzador localmente.** Prueba Windows dry-run [#47033010559](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033010559): success, sin adquisición.


> **DATA-154 — PROGRESO VISIBLE DE ADQUISICIÓN:** el CLI del pipeline privado emite `tatoeba-language-started` al entrar en cada idioma (código base, código de fuente, posición/total y límite por idioma), seguido de progreso por página, fin de idioma y entrenamiento cada 1.000 filas. Ningún evento incluye transcripciones ni IDs de oraciones. El mismo callback se usa en el job de GitHub Actions y en el lanzador Windows.


> **RESULTADO DATA-138 — 2026-12-03:** workflow #47032338129 success; 115.414 registros Tatoeba reales, 30/30 idiomas, 0 errores, auditoría sin incidencias, hashes de manifiesto y perfil verificados. El corpus/perfil viven solo en RUNNER_TEMP de GitHub Actions. **DATA-157:** para ampliar Tamil (574 Tatoeba) y Urdu (2.840), el lanzador admite `-CommonVoiceTamilTrainTsv` y `-CommonVoiceUrduTrainTsv` con paquetes Common Voice 27.0 CC0 descargados y extraídos localmente. Ningún TSV se sube a Git.


> **DATA-160 — TOP-UP SIN REDESCARGA:** después de completar DATA-153 y persistir Tatoeba local, para agregar Common Voice usar `-ReuseExistingTatoeba` junto con los TSV train. El modo valida el resumen completo 30/30, cero errores/partials y hashes por idioma/archivo; no hace llamadas HTTP ni elimina archivos Tatoeba. No combinar con `-Resume`, `-Cc0Only` ni `-DryRun`; repetir el mismo `-OutputRoot`.


> **RUNTIME-30 — PRIORIDAD RESTABLECIDA POR EL PROPIETARIO — 2026-12-03:** detener nuevos lotes CONTENIDO-30 y centrar cada continuación en procesamiento funcional integrado de los 30 idiomas. Se añadió `src/language-document-runtime.ts`, API pública `processLanguageDocument(input)`, que compone lectura TXT/Markdown, documento canónico, perfil de escritura por bloque y segmentación de grafema/palabra/oración. Suite `tests/language-document-runtime.test.mjs`, comando `npm run verify:runtime-30-document`, ejecución por 30 idiomas base. La validación CI está en curso y los fallos deben corregirse antes de declarar PASS. No contar corpus/entrenamiento/contenido como RUNTIME. Capacidad actual host-backed `Intl.Segmenter`/ICU-CLDR; reglas de palabras/oraciones propias por idioma, detección automática, morfología, sintaxis, variantes regionales y UBA visual siguen pendientes. Ficha: `docs/LANGUAGE_DOCUMENT_RUNTIME.md`.
