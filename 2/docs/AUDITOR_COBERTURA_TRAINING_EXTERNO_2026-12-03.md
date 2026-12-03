# Cobertura de fuentes externas — Área 2

**Fecha:** 3 de diciembre de 2026.  
**Comando:** `npm run audit:external-training-coverage`.

## Resultado declarado por el registro de importación

El recibo guardado para el export oficial Tatoeba `sentences_CC0` declara 86.952 frases CC0 aceptadas en 20 de los 30 idiomas base. Cinco perfiles de idioma alcanzaron el umbral provisional, quince idiomas están en volumen bajo y diez no aparecen en ese export. La evidencia de importación está vinculada al workflow 47043436964 y a una huella del export; el auditor no incluye esa huella ni texto/IDs en su propio informe.

Los datos externos son auxiliares para entrenamiento de superficie lingüística; no son escritos literarios DATA-30, no se mezclan con el corpus original y no se habilitan para el runtime del producto.

## Common Voice v27.0

El registro aprueba únicamente texto de frases CC0. El importador de Common Voice v27 ya está implementado, pero todavía no hay paquetes reales ni recibo de importación; el auditor informa **0 frases importadas / 30 idiomas pendientes / 97 tags pendientes** hasta que se aporten los archivos reales.

El parser integrado consume exclusivamente `validated_sentences.tsv`; no se importan clips, audio, identificadores de participantes ni metadatos demográficos. La descarga oficial se realiza mediante [Mozilla Data Collective](https://commonvoice.mozilla.org/en/datasets). La [documentación oficial de Common Voice](https://common-voice.github.io/common-voice-docs/en/datasets/) indica que desde Common Voice 23.0 los datasets se descargan exclusivamente desde Data Collective y que las colecciones de idiomas usan licencia CC0. No hay descarga automática anónima en este flujo.

Después de descargar los locales requeridos, extrae los archivos `validated_sentences.tsv` a un directorio privado con la estructura de carpetas por locale y ejecuta:

```bash
npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root
```

El preparador conserva solo el campo `sentence`; no importa `client_id`, `path`, audio ni metadatos demográficos. No intentes identificar hablantes. No subas archivos de frases sin procesar ni audio al repositorio.

## Auditor y privacidad

`audit-external-training-coverage.mjs` comprueba que las tres categorías Tatoeba (volumen entrenable, volumen bajo y ausentes) formen una partición exacta de los 30 idiomas y que Common Voice no se marque como importado sin recibo. El informe excluye frases fuente, IDs, hashes y metadatos de hablantes.

```bash
npm run audit:external-training-coverage
npm run audit:external-training-coverage -- --no-report
```

Un informe de cobertura incompleta devuelve código de salida 2 deliberadamente. El catálogo de locales, por sí solo, nunca cuenta como frases adquiridas.

**Auditoría automática confirmada en CI:** Área 2→3 [47074465514](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47074465514) y transversal [47074465570](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47074465570), ambos success. El test valida 86.952 Tatoeba CC0, la partición exacta 5/15/10 para 30 idiomas y que Common Voice v27 no se marque como importado sin recibo.


## Recuento exacto por idioma — recibo CC0 del 3 de diciembre de 2026

La auditoría ya contrasta un recibo agregado sin frases, IDs ni hashes con el recibo de importación del registro. El workflow [47043436964](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47043436964) descargó el export oficial `sentences_CC0.csv` (CC0-1.0): 41.873.338 bytes, 86.952 frases aceptadas, 475.361 rechazadas y cero textos duplicados.

| Idioma | Frases | Estado del perfil |
|---|---:|---|
| Inglés (en) | 41.514 | Provisional entrenado |
| Ruso (ru) | 23.126 | Provisional entrenado |
| Francés (fr) | 14.202 | Provisional entrenado |
| Bengalí (bn) | 7.151 | Provisional entrenado |
| Ucraniano (uk) | 393 | Provisional entrenado |
| Sueco (sv) | 208 | Volumen bajo |
| Polaco (pl) | 57 | Volumen bajo |
| Hindi (hi) | 57 | Volumen bajo |
| Neerlandés (nl) | 50 | Volumen bajo |
| Alemán (de) | 46 | Volumen bajo |
| Danés (da) | 34 | Volumen bajo |
| Hebreo (he) | 27 | Volumen bajo |
| Italiano (it) | 19 | Volumen bajo |
| Portugués (pt) | 17 | Volumen bajo |
| Noruego (no) | 5 | Volumen bajo |
| Checo (cs) | 4 | Volumen bajo |
| Japonés (ja) | 2 | Volumen bajo |
| Árabe (ar) | 2 | Volumen bajo |
| Chino (zh) | 1 | Volumen bajo |
| Español (es) | 37 | Volumen bajo |
| Griego, persa, indonesio, coreano, rumano, tamil, tailandés, turco, urdu y vietnamita | 0 | Ausentes |

Los perfiles se marcan como provisionales si alcanzan simultáneamente al menos 10 documentos de entrenamiento y 10.000 puntos de código. Por eso un idioma como ucraniano puede quedar en el grupo entrenado con 393 frases y español, con 37, no alcanza el criterio. Esta etiqueta es una regla operativa del prototipo, no una certificación de calidad.

## Evaluación holdout del perfil de caracteres

El workflow separó documentos de forma determinista (10 % para holdout), con 8.717 candidatos a holdout y 8.658 evaluados entre los cinco perfiles comparables. Top-1 global: **98,0827 % (8.492/8.658)**; media macro por idioma: **98,5904 %**. Resultados por idioma entrenado: bn 740/740 (100 %), en 4.076/4.080 (99,902 %), fr 1.463/1.463 (100 %), ru 2.169/2.331 (93,0502 %) y uk 44/44 (100 %).

La matriz de confusión muestra que la principal confusión detectada es ruso→ucraniano (162 de 2.331 casos rusos). El resultado es una evaluación provisional de un clasificador de perfiles de n-gramas de caracteres; no mide semántica, traducción, interpretación narrativa ni calidad en los 30 idiomas. No se debe extrapolar a los 15 idiomas de volumen bajo ni a los diez ausentes.

El archivo agregado [tatoeba-cc0-language-distribution-2026-12-03.json](../reports/tatoeba-cc0-language-distribution-2026-12-03.json) contiene solo recuentos, métricas y procedencia, sin texto, IDs de frases ni hash del export. El auditor valida que esos recuentos sumen exactamente 86.952 y que coincidan con el recibo original.

## Corte de adquisición y licencia verificado — 3 de diciembre de 2026

Este corte separa **disponibilidad publicada**, **cobertura del catálogo** y **adquisición local**. No deben contarse como equivalentes.

### Tatoeba CC0 — export realmente importado

- Export oficial `sentences_CC0.csv`, snapshot de 28 de noviembre de 2026, licencia CC0-1.0.
- 41.873.338 bytes, 86.952 frases aceptadas, 475.361 rechazadas, 0 textos duplicados.
- Cobertura: 20/30 idiomas base. Perfiles auxiliares provisionales: 5 entrenados, 15 de volumen bajo y 10 ausentes.
- Holdout determinista: 8.658 documentos evaluados, 8.492 Top-1 correctos (98,0827 %) y media macro 98,5904 %. Es una evaluación de perfiles de n-gramas de caracteres, no de comprensión semántica ni calidad literaria.
- La fuente permanece en almacenamiento privado de entrenamiento, separada de DATA-30 original y del producto.

### Common Voice Scripted Speech v27.0 — publicado, pero no descargado/importado aquí

- La publicación oficial v27.0 se anunció el 18 de septiembre de 2026; Mozilla comunicó datasets Scripted Speech en 295 idiomas.
- Desde Common Voice 23.0 la descarga oficial se realiza exclusivamente a través de Mozilla Data Collective; la documentación declara CC0 para los datasets de idiomas.
- En el catálogo de este proyecto figuran 27/30 idiomas base y 29/97 tags objetivo disponibles para la configuración prevista; faltan por confirmar ko, no y th.
- **Adquisición local:** 0 paquetes, 0 archivos `validated_sentences.tsv`, 0 frases y 0 modelos. El auditor local mantiene 30 idiomas y 97 tags como pendientes hasta que existan archivos y attestations CC0 por locale.
- Próximo paso: descargar los paquetes desde Data Collective con una cuenta autorizada, revisar individualmente la attestation CC0-1.0 y ejecutar `prepare:common-voice-30`. No se simula una licencia ni se cuenta un locale por aparecer en el catálogo.

### Invariantes

Ambas fuentes son auxiliares de entrenamiento, no escritos originales DATA-30. No alteran el inventario propio, no activan runtime/producto y no cambian los gates. El importador Common Voice excluye audio, identificadores de hablante y demografía.
