# DATA-148 — telemetría segura del entrenamiento estadístico Unicode

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación y prueba publicadas; CI pendiente de cierre  
**Fecha:** 2026-12-02

## Objetivo

Las adquisiciones largas ya muestran progreso por página y por idioma. El cálculo del perfil estadístico también puede llevar tiempo una vez iniciada la lectura verificada. DATA-148 añade señales de avance para distinguir la fase de entrenamiento de una descarga detenida.

## Evento

Cada 1.000 registros incorporados al acumulador, el entrenador puede llamar a `onTrainingProgress` con un objeto que contiene únicamente:

- `event: character-ngram-training-progress`;
- `recordsUsed`: filas procesadas hasta el momento;
- `languagesSeen`: idiomas que ya aportaron registros;
- `currentLanguage`: código base del idioma del registro actual;
- `recordsForCurrentLanguage`: filas incorporadas al perfil de ese idioma.

No se emiten frases, fragmentos, n-gramas literales, IDs de origen, contribuyentes, hashes por oración ni contenido de manuscritos. El callback se transmite por `prepareAndTrainExternalCorpusProfiles` al CLI y al paso de DATA-138 en GitHub Actions.

## Ejecución y privacidad

El progreso es informativo y no cambia el orden, muestreo ni contenido del entrenamiento. La salida final sigue informando el total leído, total usado, conteos por idioma/fuente, hash del manifiesto y SHA-256 del perfil. El workflow vuelve a calcular independientemente el hash del archivo para confirmar que el artefacto reportado coincide con el escrito.

Los perfiles producidos siguen siendo un modelo estadístico ortográfico de n-gramas de caracteres Unicode (órdenes 1–3), no un LLM ni un modelo neuronal. El progreso no significa que se haya validado comprensión, semántica, gramática profunda o calidad humana.

## Prueba

`tests/train-character-ngram-profiles.test.mjs` usa 1.000 filas simuladas y confirma que se emite un único evento con contadores, y que el evento no incluye ninguna frase de prueba. La prueba no descarga corpus ni entrena con datos externos reales.

## Evidencia CI

- Área 1, callback de entrenamiento integrado: [#47030750067](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47030750067), `success`, **1.777/1.777 PASS**, 0 fallos.
- Área 1, prueba de privacidad/progreso cada 1.000 filas: [#47030806444](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47030806444), `success`, **1.778/1.778 PASS**, 0 fallos. La prueba `emite progreso de entrenamiento solo con contadores sin frases ni n-gramas` pasó.
- Integración cruzada para la revisión de la prueba: [#47030806198](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47030806198), `success`; build y suites de las tres carpetas, auditoría de 30 idiomas/97 variantes e integración real completados.
