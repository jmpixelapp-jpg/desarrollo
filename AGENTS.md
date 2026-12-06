> Política operativa central: las áreas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) se desarrollan en paralelo conforme a [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). La autorización transversal de textos y corpus externos para desarrollar componentes propios está en [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md) y aplica a las tres áreas, sujeta a derechos y términos por fuente/release. No volver a pedir autorización general al propietario; revisar la fuente, el release y la operación concreta y escalar solo incertidumbres reales de derechos o acceso. Las autorizaciones específicas de entrenamiento y allowlists de RUNTIME-30 restringen esos pipelines, no el uso autorizado de datos en DATA-30/COMPRENSIÓN-30.

## Exclusión expresa de fuentes

**Common Voice y Mozilla están excluidos de las áreas 1, 2 y 3 por instrucción expresa del propietario.** No buscar, consultar, descargar, adquirir, validar, importar, entrenar, calibrar ni evaluar con datos de Common Voice/Mozilla. No reintroducir entradas de esas fuentes en registros, allowlists, manifests ni workflows, aunque se alegue CC0. Los entrenadores deben rechazar estas fuentes de forma fail-closed. Para cualquier otro corpus externo, solo se admiten licencias individuales verificadas de dominio público o CC0-1.0; CC BY, CC BY-SA, ODC-By y otras licencias de atribución están excluidas aunque permitan uso con atribución.

# Instrucciones obligatorias del propietario

**Evaluación vigente:** [política de evaluación lingüística por IA](1/docs/RUNTIME30_AI_EVALUATION_POLICY.md). El propietario decidió expresamente que no habrá validación humana externa obligatoria. El asistente de IA asume la evaluación lingüística, detección de errores, correcciones, regresiones y registro de resultados. No esperar revisores, hablantes nativos ni adjudicadores externos.

**Políticas vigentes de datos y entrenamiento RUNTIME-30:** estadísticas `OWNER-CC0-PD-TRAINING-2026-12-05`; motor neuronal propio `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`. La autorización neuronal está documentada en `1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md`.

Para los pipelines específicos de entrenamiento estadístico/neural de RUNTIME-30, los textos auténticos se admiten desde la allowlist versionada y ampliable `1/data/external-corpus/authorized-literature-sources-v1.json`. El registro actual contiene 91 entradas candidatas en los 30 idiomas objetivo; cada obra nueva debe superar la comprobación de manifiesto, licencia, derechos, procedencia e integridad durante la adquisición antes de aportar datos al entrenamiento.

**Uso permitido:** pruebas funcionales, validación del runtime y entrenamiento privado de los motores estadístico y neuronal propios con tantas fuentes como sean necesarias para los 30 idiomas objetivo, siempre que cada obra/recurso se verifique individualmente como CC0 1.0 o dominio público comprobable y se incorpore a la allowlist versionada. Se permiten checkpoints/pesos propios privados y trazables, sujetos a pruebas de memorización y auditoría antes de cualquier distribución. No se habilitan colecciones ni adaptadores externos genéricos. El perfil estadístico existente sigue siendo ortográfico y no equivale a modelo neuronal ni comprensión morfosintáctica, semántica o pragmática.

Toda fuente debe volver a comprobar título, autor, idioma/variante, edición, URL, licencia, jurisdicción, evidencia, SHA-256 y, cuando corresponda, calidad/OCR. Solo CC0 1.0 o dominio público verificable por obra y jurisdicción. No se admiten CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas ni derechos no comprobados. No copiar código de terceros.

## Privacidad y salidas

Texto bruto solo en memoria; PDF e imágenes OCR solo en temporales privados que se eliminan al terminar cada prueba. No versionar ni subir corpus bruto, extractos, frases u OCR. Los únicos derivados externos autorizados son perfiles privados de hashes/frecuencias, metadatos y métricas; no contienen texto ni n-gramas literales. Los informes y artefactos privados pueden conservar únicamente hashes, metadatos de procedencia, contadores, perfiles de n-gramas hasheados y métricas; nunca frases ni fragmentos de texto fuente. Los logs nunca imprimen texto fuente.

## Fuentes que siguen bloqueadas

Para RUNTIME-30, Tatoeba, Universal Dependencies, LitBank, StorySparkQA y cualquier fuente no verificada permanecen bloqueados hasta que cada obra/recurso supere los controles CC0/dominio público y se registre en la allowlist ampliable. Para DATA-30, Tatoeba solo aporta frases originales CC0 (20/30 idiomas base, sin traducciones ni tags regionales inferidos); PleIAs solo aporta documentos individuales PD/CC0 fijados por shard y hash (el shard validado actual contiene 18 documentos PD alemanes y carece de test para sintaxis, comprensión y generación); Wikisource requiere revisión por obra/jurisdicción y transcripción CC0. No usar FineWeb-2 mientras permanezca en hold. No contar una adquisición como entrenamiento hasta que el workflow de entrenamiento termine y publique su checkpoint. COMPRENSIÓN-30 se rige por su política específica. No extender permisos por analogía ni eludir autenticación, paywalls, límites API o condiciones de acceso.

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

Este archivo y la allowlist descrita arriba regulan **exclusivamente RUNTIME-30 (1/)**. DATA-30 (2/) tiene autorización independiente `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`, documentada en `PROJECT_PERMISSIONS.md` y `2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md`, con registro source-specific en `2/data/external-training-sources/registry.json`. COMPRENSIÓN-30 (3/) tiene autorización independiente `OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06` en `PROJECT_PERMISSIONS.md` y `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. Ninguna autorización amplía la allowlist de otra área ni libera lotes históricos en cuarentena.

## Arquitectura integrada obligatoria de RUNTIME-30

La arquitectura objetivo incorpora tres motores cooperantes: motor estadístico, motor neuronal multilingüe propio y motor lingüístico especializado. Su especificación operativa es `1/docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md`. Los tres motores y la evaluación IA avanzan en paralelo mediante contratos tipados y reconciliación conservadora; no presentar el motor neuronal como existente hasta implementarlo, entrenarlo con datos autorizados y evaluarlo. La autorización del propietario ampliada el 2026-12-06 permite añadir nuevas fuentes sin solicitar permiso individual adicional, sujeto a verificación CC0/dominio público y registro de procedencia por obra. No usar modelos, pesos, código, APIs ni servicios neuronales de terceros.
