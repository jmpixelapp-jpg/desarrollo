# DATA-192 — entrenamiento subléxico experimental con Wikisource público

**Fecha:** 2026-12-10  
**Área:** exclusivamente DATA-30, carpeta `2/`  
**Estado:** implementación añadida; ejecución final de GitHub Actions pendiente.

## Fuente y derechos

Se usa el manifiesto fijado `wikisource-ai-review-manifest-2026-12-08.json`:

- 35 páginas fijadas por `sourceEdition`, `pageId`, `revisionId` y licencia.
- 30 idiomas base; 33 obras.
- 34 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0.
- Las obras subyacentes están declaradas de dominio público para la jurisdicción revisada; la licencia de la transcripción se conserva separadamente.
- La revisión registrada es asistida por IA y no equivale a revisión humana independiente ni certificación jurídica.
- No hay tags regionales: el seed no demuestra cobertura de 97 variantes.

No se usan Common Voice ni sus credenciales MDC en este flujo. La adquisición Wikisource usa endpoints públicos, sin secretos ni API keys.

## Pipeline añadido

El workflow `.github/workflows/area2-wikisource-public-seed.yml` se activa en PR cuando cambian el manifiesto, los importadores, el entrenador o sus pruebas. Corre de forma independiente junto a MASSIVE y las validaciones restantes.

1. Descarga las revisiones exactas del manifiesto y verifica metadatos, licencia, revisión y extracción.
2. Prepara texto UTF-8 en staging privado; verifica cada documento contra su SHA-256.
3. Rechaza cualquier registro que no corresponda exactamente a una página, revisión y licencia revisadas.
4. Entrena un tokenizador BPE multilingüe con selección equilibrada por idioma.
5. Entrena un Transformer causal subléxico de un bloque y una cabeza de atención, con un presupuesto acotado y semilla fija.
6. Ejecuta comprobaciones de generación para cada idioma base.
7. Publica únicamente métricas agregadas y elimina el staging textual y el checkpoint efímero.

Comando local (desde `2/`):

```bash
npm run train:wikisource-neural-subword-seed
```

El comando espera que primero se haya ejecutado la adquisición fijada de Wikisource y que existan el manifiesto, el recibo y el JSONL privado.

## Interpretación de resultados

Este seed es train-only. No se divide una página por idioma artificialmente para fabricar una evaluación independiente. El informe declara expresamente `heldOutEvaluation: false`, `comprehensionClaim: false` y `productionEligible: false`.

Las comprobaciones de generación solo prueban que la tubería puede producir texto después del prompt; no miden fluidez, fidelidad, comprensión, razonamiento ni calidad nativa. Para una evaluación real se requieren documentos independientes por idioma y una partición que evite fuga entre revisiones de una misma obra.

## Privacidad y artefactos

El checkpoint se guarda temporalmente con permisos privados y se verifica por SHA-256 y tamaño. No se sube como artefacto ni se versiona en Git. Actions conserva solo el informe agregado: número de documentos, idiomas, distribución de licencias, vocabulario, muestras, pérdida por época y hash del checkpoint efímero. El texto fuente y el modelo se eliminan al final del job, incluso ante fallo.

## Validación

La nueva prueba `tests/train-wikisource-neural-subword-seed.test.mjs` verifica los 30 idiomas base, el hash, los pins, la licencia, el contrato de entrenamiento y la ausencia de afirmaciones de comprensión. El workflow ejecuta esa prueba antes de la adquisición y verifica el recibo de entrenamiento después.

No declarar la adquisición o el entrenamiento completados hasta que el workflow de este commit termine en `success`.
