# DATA-30 — Adquisición Tatoeba CC0 y piloto multilingüe de cinco tareas

Fecha: 2026-12-07  
Rama: `work/data30-tatoeba-cc0-multilingual-pilot-20261207`

## Objetivo

Ejecutar en paralelo una fuente CC0 complementaria de frases originales para ampliar la cobertura de idioma base y entrenar un piloto real, separado del piloto narrativo largo ELTeC/MOT/Tamil.

## Fuente y límites de uso

- Exportación oficial exclusiva `sentences_CC0.tar.bz2`.
- Solo frases originales bajo CC0; no se descargan traducciones, audio, nombres de usuarios ni metadatos demográficos.
- Mapeo ISO 639-3 a los 30 idiomas base explícito; no se infieren variantes regionales.
- La importación prepara cinco objetivos: reconocimiento de idioma (etiqueta de origen), reconstrucción de orden de palabras, cloze, continuación y continuación de cláusula dentro de oración.
- Los cuatro últimos son señales débiles derivadas automáticamente; no son análisis expertos, gold, traducción paralela, morfología ni semántica profunda.

## Entrenamiento

El workflow entrena un checkpoint piloto de cinco tareas con los splits de documento train/dev/test. No sustituye al dataset multitarea completo ni se presenta como entrenamiento final 30/97.

## Evidencia que debe conservar CI

- hash SHA-256 del archivo oficial.
- número de frases originales aceptadas, duplicados y rechazados.
- cobertura real por idioma y códigos ISO sin mapear.
- conteos por tarea y split.
- métricas por tarea en dev/test, checkpoint y limitaciones.
- informes sin texto bruto ni identificadores por frase.

## Próximos pasos

1. Completar adquisición y comprobar cobertura real en los 30 idiomas.
2. Añadir fuentes PD/CC0 de textos largos para los idiomas ausentes.
3. Obtener supervisión nativa revisada para morfología, sintaxis, semántica, comprensión y variantes.
4. Integrar los pilotos solo después de comprobar licencias, particiones por documento y métricas independientes.

## Registro de ejecución CI

- Primera ejecución del job paralelo: falló antes de la descarga porque el workflow apuntaba a un archivo de test inexistente (`acquire-tatoeba-cc0-original-sentences.test.mjs`). No se descargó ni entrenó ningún dato en ese intento.
- Corrección: el job ahora ejecuta la suite completa existente de Área 2 (`npm test --prefix 2`), que también valida el importador Tatoeba.
- Nueva ejecución del workflow #47767413620: pruebas de Área 2 en curso; la adquisición y el entrenamiento Tatoeba aún no se consideran completados.

## Endurecimiento de extracción del archivo

- Antes de extraer, el importador inspecciona tanto el listado de nombres como el listado verbose del TAR.
- Solo admite exactamente una entrada, `sentences_CC0.csv`, cuyo tipo sea archivo regular.
- Rechaza symlinks, hardlinks, FIFO, dispositivos, directorios, entradas adicionales y cualquier otro tipo especial.
- Pruebas unitarias específicas cubren archivo regular, symlink, hardlink, FIFO y entradas adicionales.
- El workflow de adquisición se activa también cuando cambia esta batería de seguridad.
