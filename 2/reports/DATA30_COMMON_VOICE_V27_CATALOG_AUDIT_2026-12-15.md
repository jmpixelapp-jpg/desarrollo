# DATA-30 — Common Voice v27: auditoría de discrepancia de versión

- Workflow: [DATA-30 Common Voice v27 public locale catalog discovery #49537374881](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49537374881).
- Artefacto metadata-only: [16877084518](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49537374881/artifacts/16877084518).
- Filas recibidas: 524; candidatos v27 aceptados: 0; idiomas candidatos: 0; tags candidatos: 0.
- Las 524 filas fueron rechazadas por discrepancia de versión/título. Los nombres visibles corresponden a Common Voice Scripted Speech **28.0**, no v27.0.
- Resultado: 30 idiomas base y 97 tags siguen ausentes de esta fuente en esta ejecución.
- No se descargó audio ni texto; no se usó API key ni secreto. El propio catálogo indica que la descarga requiere API key de cuenta y aceptación de términos.

Decisión: no usar estas 524 filas como Common Voice v27 ni contabilizarlas como cobertura. La auditoría funcionó correctamente al rechazar la versión incorrecta. Para una futura ingesta habrá que resolver la versión exacta y el mecanismo de descarga compatible con la política de no secretos.
