# DATA-30 — Common Voice v27.0 CC0: fuente candidata, no adquirida

Fecha: 2026-12-06  
Rama: `fix/data30-source-intake-20261206`  
Estado: `candidate-verified-in-catalogue / access-restricted / not-acquired / not-in-training`

## Hallazgo

La catalogación oficial de Mozilla Data Collective muestra Common Voice Scripted Speech v27.0 como CC0-1.0 para diez localidades que aún faltan en el export Tatoeba CC0 de esta tanda:

| Idioma base DATA-30 | Localidad Common Voice | Tamaño publicado del paquete |
|---|---|---:|
| Griego | `el` | 772,78 MB |
| Persa | `fa` | 10,46 GB |
| Indonesio | `id` | 1,43 GB |
| Coreano | `ko` | 208,48 MB |
| Rumano | `ro` | 1,08 GB |
| Tamil | `ta` | 8,58 GB |
| Tailandés | `th` | 8,38 GB |
| Turco | `tr` | 2,79 GB |
| Urdu | `ur` | 5,79 GB |
| Vietnamita | `vi` | 462,06 MB |

Estos tamaños corresponden a los paquetes completos publicados, no al volumen del TSV de texto. No se han descargado.

## Derechos, privacidad y acceso

- La documentación oficial declara que las ediciones lingüísticas de Common Voice se distribuyen bajo CC0-1.0; la guía de contribución exige que cada frase aportada carezca de restricciones de copyright y sea CC0.
- Desde Common Voice 23.0, los datasets se distribuyen exclusivamente a través de Mozilla Data Collective. La API para solicitar un archivo requiere API key y que el usuario haya completado el perfil, aceptado los términos y, cuando aplique, obtenido aprobación de acceso. El API no sirve para saltarse esos requisitos.
- Los paquetes Scripted Speech incluyen audio MP3 y una tabla TSV con texto y rutas de audio; otras columnas pueden incluir identificadores de clips y metadatos de edad, sexo o acento. El proyecto solo podría procesar el campo textual y la procedencia necesaria. Audio, speaker/client IDs, edad, sexo, acento y demás datos de contribuyentes quedan excluidos.
- No se va a crear cuenta, obtener credenciales, automatizar una aceptación de términos ni eludir las condiciones del portal. El propietario ya indicó que no realizará trámites con Mozilla; por lo tanto, la fuente se conserva como candidata documental y no se solicita ninguna acción al propietario.
- Aunque el catálogo anuncie CC0, la admisión futura debe verificar la licencia/version exacta descargada, esquema, procedencia, calidad textual, duplicados, columnas sensibles, idioma base y exact tag. La etiqueta de locale no autoriza inferir cobertura de una variante DATA-30 distinta.

## Decisión

`not-acquired`. No se modifica la cobertura de Tatoeba, no se añaden registros a ningún corpus y no se declara cobertura de los diez idiomas por Common Voice. La fuente permanece fuera del dataset de entrenamiento y de los manifiestos de adquisición efectiva hasta disponer de un archivo descargado lícitamente y auditado.

## Referencias oficiales

- Catálogo de datasets y versiones/locales: https://commonvoice.mozilla.org/en/datasets
- Documentación de datasets: https://common-voice.github.io/common-voice-docs/en/datasets/
- Guía de contribución de frases CC0: https://common-voice.github.io/common-voice-docs/en/contribute/guidelines/sentences/
- API y condiciones de descarga: https://mozilladatacollective.com/api-reference/docs
- Release v27.0 (18-09-2026): https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490
