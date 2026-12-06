> Política operativa central: **RUNTIME-30 solamente**. El desarrollo simultáneo se realiza dentro de sus cinco capas lingüísticas en `1/`; este proceso no modifica DATA-30 ni COMPRENSIÓN-30.

# Instrucciones obligatorias del propietario

**Evaluación vigente:** [política de evaluación lingüística por IA](1/docs/RUNTIME30_AI_EVALUATION_POLICY.md). El propietario decidió expresamente que no habrá validación humana externa obligatoria. El asistente de IA asume la evaluación lingüística, detección de errores, correcciones, regresiones y registro de resultados. No esperar revisores, hablantes nativos ni adjudicadores externos.

**Políticas vigentes de datos y entrenamiento RUNTIME-30:** estadísticas `OWNER-CC0-PD-TRAINING-2026-12-05`; motor neuronal propio `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`. La autorización neuronal está documentada en `1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md`.

El propietario autoriza usar textos auténticos escritos por personas únicamente desde la lista cerrada `1/data/external-corpus/authorized-literature-sources-v1.json`: 27 obras CC0 1.0 con derechos de la obra verificados, dos obras Project Gutenberg declaradas de dominio público en EE. UU. y un escaneo indonesio de 1918 con evidencia territorial.

**Uso permitido:** pruebas funcionales, validación del runtime y entrenamiento estadístico acotado con la lista exacta de 30 fuentes; además, desde 2026-12-06, entrenamiento privado de un motor neuronal multilingüe propio con esas mismas 30 fuentes exactas. Se permiten checkpoints/pesos propios privados y trazables, sujetos a pruebas de memorización y auditoría antes de cualquier distribución. No se habilitan colecciones ni adaptadores externos genéricos. El perfil estadístico existente sigue siendo ortográfico y no equivale a modelo neuronal ni comprensión morfosintáctica, semántica o pragmática.

Toda fuente debe volver a comprobar título, autor, idioma/variante, edición, URL, licencia, jurisdicción, evidencia, SHA-256 y, cuando corresponda, calidad/OCR. Solo CC0 1.0 o dominio público verificable por obra y jurisdicción. No se admiten CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas ni derechos no comprobados. No copiar código de terceros.

## Privacidad y salidas

Texto bruto solo en memoria; PDF e imágenes OCR solo en temporales privados que se eliminan al terminar cada prueba. No versionar ni subir corpus bruto, extractos, frases u OCR. Los únicos derivados externos autorizados son perfiles privados de hashes/frecuencias, metadatos y métricas; no contienen texto ni n-gramas literales. Los informes y artefactos privados pueden conservar únicamente hashes, metadatos de procedencia, contadores, perfiles de n-gramas hasheados y métricas; nunca frases ni fragmentos de texto fuente. Los logs nunca imprimen texto fuente.

## Fuentes que siguen bloqueadas

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y cualquier colección o adaptador que no esté en la allowlist permanecen bloqueados. La autorización no se extiende por analogía a una fuente nueva. No eludir autenticación, paywalls, límites API ni condiciones de acceso.

## Cinco desarrollos RUNTIME-30 en paralelo

1. Comprensión morfológica y sintáctica.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Evaluación lingüística interna por IA, a cargo del asistente, con detección/corrección de errores y regresiones.

Estas cinco capas comparten contratos tipados y pruebas cruzadas; ninguna espera a las otras para desarrollarse.

## Validación y registro

La aceptación operativa usa evaluación interna por IA conforme a `1/docs/RUNTIME30_AI_EVALUATION_POLICY.md`; la certificación humana externa no es requisito ni bloqueo. Distinguir evaluación IA, ejecución real de capas, CI aprobada/fallida/cancelada/en ejecución y certificación humana (fuera de alcance). No declarar comprensión universal ni cobertura que no se haya medido. Actualizar bitácora/estado de RUNTIME-30 en cada tanda con commit, rutas, pruebas, límites y siguientes pasos.


## Separación de políticas por área

Este archivo y la allowlist descrita arriba regulan **exclusivamente RUNTIME-30 (1/)**. No extienden sus restricciones de corpus a COMPRENSIÓN-30. Para el permiso y las condiciones de uso de datos externos en Área 3, consultar el apartado “Autorización del propietario — COMPRENSIÓN-30” en PROJECT_PERMISSIONS.md y la política específica 3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md. La autorización de Área 3 no amplía la allowlist de RUNTIME-30 ni modifica las políticas de DATA-30.

## Arquitectura integrada obligatoria de RUNTIME-30

La arquitectura objetivo incorpora tres motores cooperantes: motor estadístico, motor neuronal multilingüe propio y motor lingüístico especializado. Su especificación operativa es `1/docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md`. Los tres motores y la evaluación IA avanzan en paralelo mediante contratos tipados y reconciliación conservadora; no presentar el motor neuronal como existente hasta implementarlo, entrenarlo con datos autorizados y evaluarlo. La autorización estadística anterior fue ampliada expresamente el 2026-12-06: el motor neuronal propio puede entrenarse privadamente con las mismas 30 fuentes exactas de la allowlist, conforme a `1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md`. No usar modelos, pesos, código, APIs ni servicios neuronales de terceros. Fuentes adicionales siguen bloqueadas.


## Ámbito DATA-30 — aclaración de autoridad del propietario (2026-12-06)

Las restricciones de este archivo sobre la allowlist cerrada, bloqueo de Tatoeba/Common Voice/UD/LitBank/StorySparkQA y entrenamiento exclusivo de RUNTIME-30 se aplican **solo a la carpeta `1/`**. No deben utilizarse como prohibición general para DATA-30 (`2/`). DATA-30 cuenta con autorización propia para adquirir, descargar, preparar, entrenar y evaluar materiales lingüísticos externos cuando la licencia y condiciones de cada recurso permitan la finalidad concreta: véanse `2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md` y `2/docs/DATA_184_OWNER_MASTER_DEVELOPMENT_ORDER.md`. Mantener los controles de derechos, privacidad, atribución, procedencia, cuotas e integridad. Esta aclaración no amplía ni modifica la allowlist ni las restricciones de RUNTIME-30.
