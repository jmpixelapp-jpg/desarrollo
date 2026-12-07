# Corrección de resiliencia de adquisición RUNTIME-30 — 2026-12-07

## Incidente observado
La ejecución de entrenamiento `47750676478` llegó a registrar muestras verificadas en 27 de los 30 idiomas objetivo y terminó con `SOURCE_NETWORK_RETRIES_EXHAUSTED` al descargar la fuente autorizada `commons-id-si-djamin-dan-si-djohan-1918`. El error reportado por Node fue `TypeError`; no se modificó ni se relajó la validación de licencia, procedencia, host, redirecciones o hashes.

## Cambio aplicado
- Se amplió la política de reintentos de red de 5 a 8 intentos.
- Backoff acotado: 1, 2, 4, 8, 10, 10 y 10 segundos (45 segundos acumulados).
- Los errores HTTP permanentes siguen fallando inmediatamente.
- Las respuestas HTTP transitorias continúan sujetas a reintento.
- Los límites de tamaño, hosts permitidos, pruebas de derechos, integridad y hashes permanecen intactos.
- Se actualizó la prueba unitaria para verificar el límite de ocho intentos y los retardos exactos.

## Alcance y cautelas
Este cambio mejora tolerancia a interrupciones temporales; no garantiza que un servidor remoto vuelva a estar disponible. Si la adquisición de una fuente falla de forma persistente, la ejecución completa debe seguir fallando: no se debe declarar cobertura 30/30 ni entrenar como si esa fuente hubiera sido adquirida. Los textos, OCR y perfiles derivados siguen siendo temporales y privados.

## Validación pendiente
La corrección requiere que CI compile y ejecute la prueba unitaria; después debe ejecutarse de nuevo el flujo de adquisición/entrenamiento y comprobar evidencias por idioma y por motor. La integración entre áreas 1–3 ya había pasado en el commit previo, pero eso no sustituye la validación del entrenamiento.
