# DATA-30 — estado de CI y entrenamiento paralelo

**Fecha de corte:** 2026-12-08  
**Rama:** `feature/data30-massive-training-integration-test-20261208`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/548

## Ejecuciones verificadas

### MASSIVE 1.1
Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47998197308

- Pruebas de adquisición: SUCCESS.
- Prueba de extracción de características y entrenamiento end-to-end con fixture: SUCCESS.
- Descarga y preparación real MASSIVE 1.1: SUCCESS.
- Registros preparados: 479.109.
- Locales exactos: 29.
- Idiomas base: 28.
- Licencia declarada por fuente: CC BY 4.0.
- Entrenamiento neuronal auxiliar con split train real: EN EJECUCIÓN en el último chequeo.
- Validación del modelo, métricas test y publicación de artefactos: pendientes de completar.

### Tatoeba CC0
Workflow push: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47998110495

- Instalación de dependencias: SUCCESS.
- Pruebas de política externa y parser: SUCCESS.
- Descarga oficial y preparación del export CC0: EN EJECUCIÓN en el último chequeo.
- Validación de conteos, licencias, cobertura y publicación de informe agregado: pendientes.

### Integración
- Se ejecuta en una rama separada y mediante PR #548.
- No se modificó `main` directamente.
- Los workflows de otras ramas siguen siendo independientes.
- Los documentos de esta intervención están bajo `2/docs/`.

## Interpretación correcta

La preparación de 479.109 filas MASSIVE es adquisición real, no evidencia por sí misma de entrenamiento neuronal. La prueba end-to-end usa un fixture sintético y solo valida el software. La evidencia de entrenamiento real exige que el paso `Train auxiliary neural intent head on the real train split` termine SUCCESS y que el control posterior confirme los artefactos, validation/test y el baseline.

Tatoeba aporta datos de frases CC0 y perfiles de n-gramas auxiliares. No se contabiliza como corpus narrativo largo ni como gold de comprensión.

## Próximo paso inmediato

Comprobar las dos ejecuciones, registrar sus informes agregados y corregir cualquier fallo en la misma rama. Después ampliar fuentes licenciadas independientes, empezando por las lagunas lingüísticas del catálogo de 30 idiomas y manteniendo separadas las 97 variantes.

## Resultados finales verificados — 2026-12-08 05:58 UTC

### MASSIVE 1.1 — entrenamiento neuronal real SUCCESS

Run: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47998197308  
Artifact: `data30-massive-1.1-aggregate-report` (artifact ID `16140133095`; digest SHA-256 `247fa1fadfc642bc9499d4c173a526d11bec6d762f1ff0a40d58621922338181`).

- Archivo fuente oficial: 40.251.390 bytes; SHA-256 `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Registros: 479.109; locales: 29; idiomas base: 28; clases de intención: 60.
- Particiones: train 333.906; validation 58.957; test 86.246.
- Entrenamiento: 10 épocas; mejor checkpoint en época 10.
- Test: accuracy 0,434385 (43,44 %); macro-F1 0,393017 (39,30 %); cross-entropy 2,18724.
- Baseline mayoritario en test: accuracy 0,070276 (7,03 %); macro-F1 0,002226.
- Validación: accuracy 0,425751; macro-F1 0,390490.
- Cobertura por locale: 29/29 con 2.974 ejemplos de test cada uno; accuracy mínima 37,49 % (ar-SA) y máxima 52,08 % (da-DK).
- Integridad: test no usado para optimización; utterances no serializados en el modelo; modelo derivado de 4.068.505 bytes; hash del modelo `cf3e3764d55126cc357219aa7de04853b30269d9b458f3218d520951d163f22c`.
- Alcance: clasificador auxiliar experimental de intención. No es un motor de comprensión narrativa y no entrenó head de slots en esta ejecución.

### Tatoeba CC0 — adquisición y perfil auxiliar SUCCESS

Run: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47998110495  
Artifact: `data30-tatoeba-cc0-aggregate-report` (artifact ID `16138749565`; digest SHA-256 `150ab19c1808e8597647c38ac572b090cd55a69b8f65dab9f971bb6d91ef16f4`).

- Export oficial: 41.873.598 bytes; SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- Frases aceptadas: 86.954; rechazadas: 475.361; duplicados: 0; licencia aceptada: exclusivamente CC0-1.0.
- Idiomas base representados: 20/30; tags regionales explícitos: 0. El export proporciona códigos de idioma base y no demuestra por sí mismo las 97 variantes.
- Volumen suficiente para perfil provisional: bn 7.151, en 41.515, fr 14.202, ru 23.127, uk 393.
- Los otros 15 idiomas tienen volumen insuficiente: ar, cs, da, de, es, he, hi, it, ja, nl, no, pl, pt, sv, zh.
- Holdout determinista: 8.651 frases evaluadas, 8.509 correctas; top-1 accuracy 98,3586 %, macro-promedio 98,7847 %, sobre cinco idiomas comparables (bn, en, fr, ru, uk). Resultado provisional y limitado a perfiles de n-gramas, no comprensión.
- Privacidad: no se incluyeron frases, IDs de documento, hashes de documentos, audio, identificadores de hablantes ni metadatos demográficos en el artefacto.

## Corrección de prioridades basada en resultados

1. Mantener MASSIVE como cabeza auxiliar ya entrenada y reproducible; no presentarla como capacidad narrativa.
2. Priorizar adquisición adicional para los 15 idiomas con bajo volumen Tatoeba, especialmente cs, ar, de, es, hi, it, ja, ko, fa, ro, ta, th, tr, ur, vi y zh, verificando la lista exacta de targets antes de importar.
3. Buscar fuentes de texto largo con derechos y procedencia por documento para complementar frases cortas. Common Corpus queda como candidato prioritario, sujeto a filtro documental y al control de política existente; no descargarlo masivamente ni saltar el bloqueo de la carpeta 1.
4. Construir una validación separada para 97 variantes. No asignar variantes por inferencia desde idioma base ni contar los 29 locales MASSIVE como cobertura completa de DATA-30.
5. Entrenar los siguientes componentes narrativos solo con corpus admisibles y etiquetas válidas; no convertir intención, idioma o n-gramas en etiquetas de personaje, evento, memoria, referencia, temporalidad, causalidad o coherencia.


### DATA-148 — Wikisource multilingüe, páginas fijadas SUCCESS

Run: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47998559229  
Artifact: `data148-wikisource-es-cs-uk-aggregate` (artifact ID `16140571557`; digest SHA-256 `1c6811a881727c4577fb68b4a2b59d4327ed2ea76d5cbe1a2fd9c34623e55c53`).

- Se recuperaron y prepararon cinco revisiones exactas fijadas por `pageId`, `revisionId` y licencia: una página en español, dos en checo y dos en ucraniano.
- Los cinco documentos están declarados como obras subyacentes de dominio público en Brasil y las transcripciones Wikisource se registraron como CC BY-SA 4.0; se conserva la atribución.
- Cobertura real de esta adquisición: 3 idiomas base de 30 y 3 tags exactos de 97 (`es`, `cs`, `uk`). No aporta tags regionales.
- No se publicaron textos, IDs individuales ni hashes de los documentos.
- Estado explícito: `prepared-external-candidates-not-independent-rights-certification`. La revisión es asistida por IA, no humana independiente ni dictamen jurídico.
- La salida permanece en staging privado y no cambia el inventario DATA-30 ni habilita COMPRENSIÓN-30.
- No se contabiliza todavía como entrenamiento neuronal: esta ejecución adquirió/preparó cinco páginas y validó su procedencia; el preparador no entrena un modelo con ellas.

La ejecución se habilitó en la rama de trabajo mediante el cambio de `.github/workflows/area2-wikisource-public-seed.yml`: el workflow ahora admite la rama feature y aísla concurrencia por `github.ref`. No se cambió `main`.



## MOT v1.11 — adquisición y perfil auxiliar real SUCCESS

- Run: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48001178689
- Artifact ID: `16141775620`; digest SHA-256 `7ecfa7b59b4f740644ff45a07b889414d7ef362cd8e9b8f9839c02d0dc0be8da`.
- 25.000 artículos CC BY 4.0 preparados (5.000 cada uno) en bn, el, fr, ko y th; 39.050.327 puntos de código; 0 duplicados y 0 rechazos finales.
- Train 22.502 / holdout 2.498; 2.497 correctos; top-1 99,96 %, macro 99,9594 %. Por idioma: bn 99,80 %, el/fr/ko/th 100 % cada uno. Un único error bn→fr.
- Perfil estadístico de n-gramas de caracteres, no red neuronal ni comprensión narrativa. Solo cinco clases de idioma comparadas; resultado provisional y no extrapolable a 30 idiomas.
- Texto, modelo y registros completos permanecieron en staging privado; solo se publicó informe agregado. Se conservaron licencias y atribución CC BY 4.0 en registros privados.
- El workflow MOT se separó del workflow Tatoeba y se integró en el workflow Wikisource para ejecución independiente/paralela. Las pruebas de política y del lector TAR pasaron.

