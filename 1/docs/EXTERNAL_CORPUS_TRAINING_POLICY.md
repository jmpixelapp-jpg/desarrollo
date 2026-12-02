## Política vigente de corpus lingüístico externo — autorización específica del propietario (2026-12-02)

Se autoriza expresamente el uso de corpus textuales/lingüísticos externos **solo para entrenamiento de perfiles/modelos lingüísticos del proyecto**. Esta excepción queda limitada a datos; no autoriza copiar código fuente, bibliotecas de runtime, pesos de modelos preentrenados, software, servicios externos ni integrarlos en el producto.

Reglas obligatorias:
- Verificar fuente oficial, versión exacta, locale, licencia y condiciones de uso antes de cada adquisición.
- Mantener procedencia por registro, URL/ID de origen cuando esté permitido, licencia, fecha de captura y SHA-256.
- Mantener los datasets descargados, los registros preparados y los modelos de entrenamiento fuera de Git, en almacenamiento privado local.
- No redistribuir ni re-alojar paquetes Common Voice; no intentar identificar, vincular, perfilar ni reidentificar hablantes. Excluir IDs de hablante, rutas de audio, audio y demografía del material persistido por este importador.
- Common Voice se usa aquí solo como transcripción de habla para entrenamiento lingüístico superficial; no equivale a prosa literaria, corpus equilibrado ni gold lingüístico.
- Tatoeba requiere decisión por licencia y atribución registro a registro; excluir licencias desconocidas/no autorizadas, oraciones no aprobadas y huérfanas.
- No mezclar corpus externo con textos sintéticos originales, muestras de QA, gold, datos de producto o manuscritos. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por catálogo, preparación o entrenamiento provisional.
- Informar por separado: paquetes identificados, descargados, importados, registros aceptados, cobertura por idioma, calidad/privacidad pendiente y entrenamiento efectivamente ejecutado.

La autorización actualiza únicamente la prohibición general anterior en el alcance delimitado aquí. Si una fuente o paquete no supera la verificación, se conserva como no verificado y no se importa.

## Acceso al portal de datasets

La consulta de metadatos del catálogo Mozilla Data Collective es pública; la descarga exige autenticación Bearer y que el titular de la cuenta haya aceptado los términos y completado los requisitos del dataset en la interfaz web. No guardar tokens/API keys en Git, manifiestos, registros ni conversaciones. El comando `discover:common-voice-v27` solo consulta metadatos y no descarga.
