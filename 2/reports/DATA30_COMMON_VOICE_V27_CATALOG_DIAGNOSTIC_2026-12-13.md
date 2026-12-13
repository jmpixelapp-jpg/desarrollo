# DATA-30 — diagnóstico de descubrimiento Common Voice v27.0

Fecha: 2026-12-13

## Resultado de la ejecución pública

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49082333191

El descubrimiento consultó dos páginas del catálogo público de Mozilla Data Collective y obtuvo 139 filas. El resultado fue metadata-only: no descargó archivos y no leyó texto ni audio. No encontró candidatos elegibles: 0 datasets, 0 idiomas y 0 tags exactos de los 30 idiomas / 97 variantes. Las 139 filas se excluyeron en `wrongReleaseOrTitle`; los contadores de licencia, tarea/formato e identidad no se activaron porque el filtro de nombre detuvo primero todas las filas.

El artefacto del workflow `data30-common-voice-v27-public-catalog` confirma:
- 139 filas examinadas.
- 0 candidatos.
- 30 idiomas ausentes y 97 tags ausentes.
- Ninguna descarga realizada.
- Ningún texto ni audio leído.

## Contexto externo y limitaciones

La página pública de Common Voice muestra datasets Scripted Speech 27.0 con licencia CC0-1.0 y locales como árabe, bengalí, chino, checo, danés, persa, polaco y portugués. El anuncio de Mozilla informa que v27.0 contiene datasets para 295 idiomas. Sin embargo, la página de catálogo no sustituye un recibo de descarga ni prueba que el formato de texto validado requerido por el adaptador esté disponible para cada locale.

Fuentes públicas:
- https://commonvoice.mozilla.org/lss/datasets
- https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490
- https://common-voice.github.io/common-voice-docs/en/datasets/

El artefacto de descubrimiento también declara que la descarga por Mozilla Data Collective requiere API key de cuenta y aceptación de términos en la interfaz. Como DATA-30 debe seguir operando sin secretos obligatorios, esta fuente queda en estado metadata-only / bloqueada para adquisición automatizada sin credenciales; no se cuenta como corpus incorporado.

## Cambio técnico en esta tanda

Se añadió `catalogFieldPresence` al informe del descubridor. Cuenta, sin revelar valores de registros, cuántas filas contienen cada campo esperado (`id`, `name`, `locale`, `licenseAbbreviation`, `task`, `format`, `datasetUrl`). Esto permite diferenciar un cambio de esquema del catálogo de un filtro de versión/licencia demasiado estricto. Se añadieron aserciones de prueba para este diagnóstico.

## Próximo paso

Reejecutar el descubrimiento con el diagnóstico de presencia de campos. Si los campos esperados no están presentes, adaptar el parser al esquema público real mediante evidencia de catálogo y tests; si sí están presentes, inspeccionar el formato real de nombres/versiones y corregir únicamente el filtro exacto. No habilitar descargas con API key ni inferir tags regionales.

## Resultado tras corregir el parser y repetir el catálogo

El workflow se ejecutó de nuevo después de integrar el soporte de títulos compactos: [run 49089440492](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49089440492). La ejecución terminó correctamente y el artefacto confirma:

- 139 filas y 139 registros con todos los campos esperados (`id`, `name`, `locale`, `licenseAbbreviation`, `task`, `format`, `datasetUrl`).
- 0 candidatos Common Voice v27.0.
- 139 exclusiones por `wrongReleaseOrTitle`.
- 0 datasets, 0 idiomas y 0 variantes exactas identificados.
- Ninguna descarga, texto ni audio leído.

Los cinco primeros nombres devueltos corresponden a colecciones de audiolibros de Indonesia y encuestas/colecciones del DANE de Colombia, no a Common Voice v27.0. Por tanto, el problema observado en esta consulta ya no es un campo ausente: el catálogo CC0 consultado no contiene títulos que coincidan con los dos formatos v27 admitidos. No se debe forzar la aceptación de datasets ajenos a Common Voice ni inferir su release a partir del locale.

**Decisión:** Common Voice v27 permanece en estado metadata-only sin datasets elegibles en el catálogo consultado. No se cuenta como adquisición ni como entrenamiento. El cambio del parser es inocuo y conserva su utilidad ante títulos compactos futuros, pero no aumenta la cobertura actual. Priorizar otras fuentes que sí puedan descargarse y verificarse sin API keys.
