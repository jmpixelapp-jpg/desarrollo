# Lector verificado de entradas externas de entrenamiento

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** guía de lectura de corpus externo de entrenamiento bajo autorización anterior. El lector queda bloqueado para material de terceros; no utilizarlo para procesar, auditar o entrenar con corpus externos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).


**Componente:** DATA-125  
**Estado:** lector en streaming implementado; compilación y suite de Área 1 aprobadas en GitHub Actions el 2 de diciembre de 2026 (1.728 pruebas, 0 fallos).  
**Entradas:** manifiestos externos que ya pasaron las auditorías independientes de Tatoeba y Common Voice.

## Comando

```bash
npm install --prefix 1 --no-audit --no-fund
npm run read:external-training-manifest --prefix 1 -- --manifest="RUTA/external-training-input-AAAA-MM-DD.manifest.json"
npm run verify:external-training-reader --prefix 1
```

El lector no inicia el entrenamiento. Su API ESM exporta:

- `inspectExternalTrainingManifest(options)`: verifica estructura, idiomas, licencias, rutas privadas y SHA-256 de todos los archivos antes de exponer registros.
- `iterateExternalTrainingRecords(options)`: devuelve un `AsyncIterable` de registros `train`, validando registro por registro.
- `consumeExternalTrainingRecords(options, onRecord)`: entrega cada registro a un callback sin cargar el corpus completo en memoria.

## Garantías

1. Verifica primero el hash completo de todos los archivos JSONL referenciados por el manifiesto.
2. Rechaza rutas absolutas, traversal o destinos fuera de `data/external-corpus/acquired/`.
3. Acepta solo fuentes Tatoeba y Mozilla Common Voice 27.0, esquemas conocidos y la partición `train`.
4. Revalida el idioma, la licencia, la atribución Tatoeba, el locale y la política de privacidad Common Voice, además del SHA-256 del texto.
5. Nunca incorpora audio, IDs de hablantes ni campos demográficos de Common Voice.
6. Rechaza cambios de archivos después de generar el manifiesto y conteos no coincidentes.
7. Emite un registro a la vez; el manifiesto no duplica los textos.

El lector verifica el hash de todos los archivos antes de comenzar a entregar registros. No obstante, un proceso que use `iterateExternalTrainingRecords` debe consumir el iterador hasta el final para comprobar también los conteos reales. Los errores interrumpen el flujo.

## Contrato con el futuro entrenador

El entrenador deberá leer los registros mediante el iterador o callback. Cada registro conserva `source`, `languageBase`, `sourceLanguageCode`, `license`, `textSha256`, `recordId`, `split=train` y la finalidad de entrenamiento.

Los lotes externos se mantienen separados del corpus original y de validación/test/gold. El lector no tokeniza, calcula gradientes, actualiza pesos, escribe checkpoints ni declara un modelo entrenado. Es una interfaz segura de entrada de datos, no el entrenador.
