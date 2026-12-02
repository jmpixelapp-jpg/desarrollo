# DATA-76 — Preguntas retóricas: evaluación implícita y afirmación evidente

**Lote:** OWN-BASE-RHETORICAL-QUESTIONS-60-2026-12-02  
**Fecha:** 2026-12-02 UTC  
**Estado:** borrador original asistido por IA; no aprobado ni integrado.

## Alcance

Se incorporan dos muestras por cada uno de los 30 idiomas base:

- 30 preguntas retóricas evaluativas negativas, cuya respuesta implícita rechaza o cuestiona una proposición incoherente.
- 30 preguntas retóricas de afirmación evidente, cuya respuesta implícita confirma una valoración positiva.

El objetivo es distinguir una interrogativa que no solicita información de una pregunta informativa ordinaria. Las estrategias son etiquetas candidatas: no afirman que cada idioma use los mismos marcadores, prosodia, registros o convenciones pragmáticas.

## Archivo y campos

- Datos: data/own-language-packs/drafts/own-original-rhetorical-questions-60-v0.1.0.jsonl.
- Verificador: scripts/verify-own-rhetorical-questions-60.mjs.
- Pruebas: tests/own-rhetorical-questions-60.test.mjs.
- Comando: npm run verify:rhetorical-questions.
- Cada fila anota estrategia, fuerza pragmática, respuesta implícita, intención no informativa, expresión retórica, blanco evaluado, signo interrogativo final y spans UTF-16.
- Cobertura: 60 filas, 30 idiomas, 30 por estrategia; 60 IDs y oraciones únicas.
- packageIntegration permanece false; no se modifican manifiestos ni recursos funcionales.

## Verificación

Desde 1/:

```sh
npm run verify:rhetorical-questions
node --test tests/own-rhetorical-questions-60.test.mjs
```

El verificador valida forma JSONL, cobertura, IDs y textos únicos, perfiles de escritura/dirección, spans UTF-16, puntuación interrogativa terminal, estado de borrador y procedencia. Estas comprobaciones no prueban naturalidad, fuerza ilocutiva ni equivalencia cultural.

## Procedencia y límites

Los textos son composiciones originales asistidas por IA, redactadas para Motor Literario directamente en cada lengua objetivo. No se copiaron ni importaron corpus, diccionarios, traducciones ni datasets de terceros. Permanecen como candidate, no son escritura humana, corpus empírico ni gold y no deben considerarse datos validados por hablantes. La revisión nativa/regional, registro, prosodia, derechos y privacidad sigue pendiente. No incrementan DATA-30, RUNTIME-30 o COMPRENSIÓN-30.

## Validación CI — workflow #46842562247

La ejecución sobre el commit 66b0327416e39185f8aea08e33517cf99f9e633a confirmó typecheck/build de Carpeta 1 PASS y suite completa 1.436/1.436 PASS, 0 fallos. El verificador aprobó 60 registros, 30/30 idiomas, 30 preguntas negativas evaluativas y 30 afirmativas evidentes; 105.365 bytes UTF-8; SHA-256 40b6774004206acc7d988463ec8ff56f91977b91cc1776998c8966cfc5de486f.

Carpeta 2 también pasó typecheck/build y suite 1.028/1.028. El workflow global terminó en FAILURE por errores TypeScript del build independiente de Carpeta 3; su suite y la integración cruzada se omitieron. La validación de Carpeta 1 se registra por separado.
