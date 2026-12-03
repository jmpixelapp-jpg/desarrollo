# DATA-126 — evidencia de disponibilidad de Common Voice v27.0

**Área:** 2 — adquisición de datos auxiliares.  
**Verificación:** 3 de diciembre de 2026.  
**Estado:** evidencia parcial del catálogo; ningún archivo nuevo descargado ni importado.  
**Separación:** solo preparación auxiliar de superficie lingüística; sin efecto DATA-30 ni runtime.

## Qué cambia

El auditor `audit-external-training-coverage.mjs` ahora presenta por separado la evidencia pública de publicación de un locale y la evidencia de que el texto se descargó/importó de verdad. El informe previo solo decía que Common Voice esperaba la descarga y marcaba 30 idiomas y 97 tags pendientes; eso era correcto respecto de la importación local, pero no informaba qué paquetes se habían localizado en la fuente oficial.

La nueva propiedad `releaseDiscovery` del registro y la función `summarizeCommonVoiceReleaseDiscovery`:

- validan la release `v27.0`, licencia CC0-1.0, proveedor oficial y tags exactos del catálogo 30/97;
- distinguen página individual del dataset frente a mera entrada de catálogo;
- nunca incrementan el número de frases importadas ni la cobertura de tags por sí solas;
- mantienen como no verificados los tags que no aparecen en este snapshot, sin inferir que el dataset no exista;
- impiden que un listado de catálogo se presente como página individual apta para attestation.

## Evidencia verificada

| Tag | Base | Recurso | Evidencia | Resultado observado |
|---|---|---|---|---|
| `th` | `th` | [Common Voice Scripted Speech 27.0 — Thai](https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5) | Página individual; ID `cmu5x5tj000f2nq0755h8qcy5` | CC0-1.0; 8,38 GB; 64.491 frases validadas |
| `nb-NO` | `no` | Norwegian Bokmål v27.0 | Entrada en [catálogo Data Collective](https://mozilladatacollective.com/datasets?page=16) | CC0-1.0; 52,40 MB; falta la URL individual |
| `nn-NO` | `no` | Norwegian Nynorsk v27.0 | Entrada en [catálogo Data Collective](https://mozilladatacollective.com/datasets?page=16) | CC0-1.0; 38,95 MB; falta la URL individual |

El catálogo local reconoce explícitamente `nb` y `nn` como tags de base `no`. El informe preserva `nb-NO` y `nn-NO`; no copia ni reclasifica sus frases como el tag base `no`.

### Recurso coreano no equivalente

El catálogo consultado devuelve `Community CV Korean Test 25.0 - Noise-Augmented (SCAI)`, CC0, pero es un recurso comunitario de prueba y de la versión 25.0, no una entrega oficial de Common Voice Scripted Speech v27.0. No se trata como cobertura v27 ni se importa con este recibo.

## Qué no se debe concluir

Los tres registros verificados no equivalen a cobertura completa de Common Voice. Dos son solo entradas de catálogo y no pasan el validador que exige la página individual `/datasets/{id}`. Ningún archivo se descargó desde esta ejecución. Por tanto el estado de importación continúa en **0 documentos**, con los **30 idiomas y 97 tags pendientes** en el recibo Common Voice. Los tags fuera del snapshot se llaman “sin evidencia verificada” y no “idioma sin dataset”.

Para materializar la importación:

1. Descarga los archivos de locale desde Mozilla Data Collective.
2. Extrae únicamente `validated_sentences.tsv` en el workspace privado.
3. Registra la URL individual, release, CC0 y fecha verificada en el manifiesto por tag.
4. Ejecuta `npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir PATH --license-manifest MANIFEST`.
5. Comprueba el recibo privado y el reporte del auditor.

El parser conserva solo `sentence`, y exige `is_used=true` y `clips_count>=1`. No incorpora audio, IDs de hablantes ni metadatos demográficos. No intentes identificar a los hablantes ni redistribuyas los archivos del dataset.

## Verificación técnica

```bash
node --test 2/tests/external-training-release-discovery.test.mjs
npm --prefix 2 test
npm --prefix 2 run audit:external-training-coverage
```

La función nueva valida la coherencia entre cada tag exacto y su idioma base, las URLs oficiales, el ID de página individual, la distinción listado/página individual y la no-importación de los registros. La auditoría general sigue devolviendo salida incompleta hasta que existan archivos locales y recibos reales.
