> Política operativa de **RUNTIME-30 (Área 1)**. Esta sección conserva las reglas específicas de Área 1; las reglas de DATA-30 y COMPRENSIÓN-30 se definen en sus apartados independientes más abajo y en sus políticas de área. El desarrollo simultáneo se realiza dentro de sus cinco capas lingüísticas en `1/`; este proceso no modifica DATA-30 ni COMPRENSIÓN-30.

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


## Política independiente — DATA-30 (Área 2)

La autorización y los requisitos de DATA-30 se rigen por el apartado específico de DATA-30 en PROJECT_PERMISSIONS.md, por 2/INSTRUCCIONES_IA.md y por DATA-159/DATA-189. El propietario autoriza adquirir y utilizar corpus externos para desarrollo y entrenamiento cuando los derechos, licencias, privacidad y términos de cada recurso cubran la operación concreta. DATA-30 no hereda la allowlist cerrada de RUNTIME-30 descrita en este archivo.

La evaluación lingüística de DATA-30 la realiza el asistente de IA conforme a DATA-189; no se exige validación lingüística humana, nativa ni independiente externa. Esto no elimina la revisión legal por recurso, la privacidad, las declaraciones de autoría/firmas de originales propios ni los controles técnicos.

Los entrypoints heredados de Área 2 que todavía delegan en el guard compartido de Área 1 pueden seguir técnicamente bloqueados. Ese bloqueo debe migrarse con guardas DATA-30 específicas y pruebas; no debe interpretarse como prohibición normativa ni eludirse. No declarar adquisiciones, entrenamiento o cobertura 30/97 sin evidencia de ejecución.

