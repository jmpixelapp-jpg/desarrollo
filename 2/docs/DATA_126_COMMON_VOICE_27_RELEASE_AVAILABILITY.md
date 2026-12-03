# DATA-126 — evidencia de disponibilidad de Common Voice v27.0

**Área:** 2 — adquisición de datos auxiliares.  
**Verificación:** 3 de diciembre de 2026.  
**Estado:** evidencia parcial del catálogo; ningún archivo nuevo descargado ni importado.  
**Separación:** solo preparación auxiliar; sin efecto DATA-30 ni runtime.

## Cambio ejecutable

El auditor `audit-external-training-coverage.mjs` separa ahora la evidencia de publicación del locale de la evidencia de que sus archivos se descargaron e importaron. El recibo local de Common Voice sigue con **0 documentos importados** y 30 idiomas/97 tags pendientes.

La nueva propiedad `releaseDiscovery` y la función `summarizeCommonVoiceReleaseDiscovery` validan la release, licencia CC0, proveedor, tag exacto y correspondencia del idioma base; separan página individual de catálogo; y nunca convierten un listado o una página publicada en un recibo de importación.

## Snapshot oficial comprobado

| Tag exacto | Base | Evidencia | Detalle |
|---|---|---|---|
| `th` | `th` | [Página individual Thai v27.0](https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5) | ID `cmu5x5tj000f2nq0755h8qcy5`, CC0-1.0, 8,38 GB, 64.491 frases validadas |
| `nb-NO` | `no` | [Listado oficial](https://mozilladatacollective.com/datasets?page=16) | Norwegian Bokmål v27.0, CC0-1.0, 52,40 MB; falta URL de la página individual |
| `nn-NO` | `no` | [Listado oficial](https://mozilladatacollective.com/datasets?page=16) | Norwegian Nynorsk v27.0, CC0-1.0, 38,95 MB; falta URL de la página individual |

El catálogo del proyecto incluye `nb-NO` y `nn-NO` como tags específicos de la base `no`. No se infiere ni se fusiona esa evidencia con `no`, `no-NO`, `nb` o `nn`.

### Candidato coreano excluido

El recurso `Community CV Korean Test 25.0 - Noise-Augmented (SCAI)` es una prueba comunitaria de la versión 25.0, no una publicación oficial de Scripted Speech v27.0. No acredita cobertura v27 de `ko`, `ko-KR` ni `ko-KP`.

## Límites

- Solo se han verificado tres entradas de catálogo en este snapshot: una página individual y dos listados. No es una búsqueda exhaustiva de los 97 locales.
- Los dos listados noruegos no pasan todavía el requisito de página individual/ID para una attestation de locale.
- No se descargó ni importó ningún archivo durante este cambio.
- Los 94 tags restantes están sin evidencia en el snapshot actual, no se declaran inexistentes.
- El parser del proyecto importa exclusivamente el campo `sentence` y filtra `is_used=true` y `clips_count>=1`; excluye audio, identificadores de hablantes y datos demográficos.

Para materializar la ingesta: descarga el paquete desde Mozilla Data Collective, extrae `validated_sentences.tsv` al espacio privado, completa attestation CC0 por página individual/tag y ejecuta `npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir PATH --license-manifest MANIFEST`.

## Pruebas

```bash
node --test 2/tests/external-training-release-discovery.test.mjs
npm --prefix 2 test
npm --prefix 2 run audit:external-training-coverage
```

La suite verifica la distinción página individual/listado, tag/base, el dominio oficial y la separación entre publicación y archivos importados. El auditor general debe seguir informando cobertura incompleta hasta recibir los datos locales y sus recibos.
