# DATA-189 — adquisición Common Voice v27 mediante API oficial MDC (2026-12-06)

**Área:** DATA-30 / carpeta 2  
**Fuente:** Mozilla Common Voice Scripted Speech v27.0  
**Estado de implementación:** adaptador y pruebas añadidos en la rama `data30/master-order-audit-fix-2026-12-06`; descarga real pendiente de credencial privada y aceptación humana previa de términos en Mozilla Data Collective.  
**Uso permitido:** texto CC0-1.0 para entrenamiento/evaluación auxiliar, únicamente en staging privado. No es corpus narrativo original, no es escritura humana propia y no eleva gates DATA-30.

## 1. Fuente y primer locale

La documentación pública oficial del catálogo y las fichas de Mozilla Data Collective se consultaron el 2026-12-06.

Primer lote de bajo tamaño:

- Tag objetivo exacto: `nn-NO` (Norwegian Nynorsk).
- Dataset ID: `cmu5ox9rt00ylmh073m7dl7ij`.
- Release: Scripted Speech 27.0.
- Licencia declarada: CC0-1.0.
- Locale del dataset: `nn-NO`.
- Tamaño de paquete publicado: 38,95 MB.
- Recuento de frases validadas publicado por MDC: 5.318; no equivale a filas importadas, porque el importador aplica `is_used=true` y `clips_count>=1`.
- Página oficial: https://mozilladatacollective.com/datasets/cmu5ox9rt00ylmh073m7dl7ij

Segundo candidato confirmado en catálogo:

- Tag base: `th`.
- Dataset ID: `cmu5x5tj000f2nq0755h8qcy5`.
- Release: Scripted Speech 27.0.
- Licencia: CC0-1.0.
- Tamaño publicado: 8,38 GB; el límite predeterminado de 1 GB del comando lo rechaza deliberadamente. No usar un límite mayor sin revisar espacio temporal, memoria y política de limpieza.
- Página oficial: https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5

`nb-NO` aparece en el catálogo, pero no se registra como importable hasta fijar su ID y ficha individual oficial. No se infiere un ID por semejanza con `nn-NO`.

## 2. Acceso y términos del proveedor

La API oficial utiliza base URL `https://mozilladatacollective.com/api` y autenticación `Authorization: Bearer YOUR_API_KEY`. El endpoint de descarga es `POST /datasets/{datasetId}/download`; devuelve una URL firmada, tamaño, tipo MIME, expiración y checksum.

Antes de llamar a la API, el titular debe:
1. Iniciar sesión en Mozilla Data Collective y aceptar los términos de uso del dataset desde la interfaz web.
2. Completar los requisitos del perfil y cualquier aprobación de acceso que la página solicite.
3. Crear una API key en la sección Profile/API y guardarla localmente como variable de entorno `MDC_API_KEY`.

El API no puede aceptar términos en nombre del titular. Una respuesta HTTP 403 debe tratarse como falta de consentimiento/acceso, no como un bloqueo que deba eludirse. No se debe copiar la API key a ChatGPT, GitHub, archivos versionados, logs o artefactos de CI.

Mozilla limita la automatización a la API autorizada; no usar scraping, mirrors ni enlaces descargados desde otras plataformas. El proveedor también prohíbe intentar identificar hablantes y re-hospedar/recompartir los datasets. Por eso el adaptador mantiene el paquete bruto como archivo temporal privado, lo elimina al finalizar y conserva solo el texto preparado privado, el perfil derivado privado y un recibo agregado. No publica los textos ni los perfiles.

## 3. Implementación de DATA-189

Archivos:
- `scripts/acquire-common-voice-mdc.mjs`: adquisición API, comprobación de metadatos públicos y descarga firmada.
- `scripts/prepare-external-training-corpus.mjs`: parser `validated_sentences.tsv`, filtros, controles de procedencia y entrenamiento auxiliar.
- `scripts/external-training-source-policy.mjs`: puerta de autorización específica de Common Voice.
- `data/external-training-sources/registry.json`: ID y evidencia por locale.
- `tests/acquire-common-voice-mdc.test.mjs`: pruebas del TAR, aislamiento de locale, rechazo de path traversal/enlaces/checksum y base URL API.
- `tests/external-training-corpus.test.mjs`: pruebas del manifiesto por locale y preparación local con metadatos actuales.

Recorrido de ejecución:
1. El registro debe aprobar Common Voice v27, texto CC0 y uso privado; el par ID/tag/locale debe coincidir con una ficha individual verificada.
2. GET de los detalles públicos y Croissant metadata: ID, página, locale, versión 27.0, tarea ASR y licencia CC0 exactos. El preparador de directorio local aplica la misma verificación antes de importar un TSV.
3. POST autenticado al endpoint oficial de descarga; comprobar expiración, nombre, Content-Type, tamaño y SHA-256 antes de procesar.
4. Descomprimir TAR-GZ en streaming y extraer solo un único `validated_sentences.tsv` del locale exacto. Rechazar rutas inseguras, enlaces, extensiones no permitidas, checksum TAR incorrecto, UTF-8 inválido y límites de tamaño.
5. Leer los campos de control únicamente para filtrar; conservar solo `sentence` de filas `is_used=true` y `clips_count>=1`. No guardar audio, `client_id`, edad, género, acentos, path, IDs ni otros metadatos de participante.
6. Validar idioma/tag, licencia, URL, hash, Unicode, duplicados e integridad; preparar JSONL CC0 en `.private-training-corpus`.
7. Entrenar el perfil n-grama auxiliar existente y su evaluación holdout. Se identifica como perfil provisional de superficie lingüística, no como LLM, parser ni comprensión semántica.
8. Eliminar siempre el TAR temporal; no persistir TSV bruto ni re-alojar el archivo descargado.

## 4. Ejecución local

Linux/macOS:

```bash
export MDC_API_KEY='API_KEY_LOCAL_NO_COMPARTIR'
npm --prefix 2 run acquire:common-voice-mdc -- \
  --dataset-id cmu5ox9rt00ylmh073m7dl7ij \
  --language-tag nn-NO \
  --confirm-terms-accepted
unset MDC_API_KEY
```

Windows PowerShell:

```powershell
$env:MDC_API_KEY = "API_KEY_LOCAL_NO_COMPARTIR"
npm --prefix 2 run acquire:common-voice-mdc -- --dataset-id cmu5ox9rt00ylmh073m7dl7ij --language-tag nn-NO --confirm-terms-accepted
Remove-Item Env:MDC_API_KEY
```

No guardar la clave en el historial permanente de comandos, en `.env` versionado ni en la configuración del repositorio. Utilizar un gestor local de secretos cuando esté disponible.

## 5. Estado real en este corte

- Código y pruebas añadidos en la rama de trabajo.
- Metadatos de dos fichas oficiales verificadas y una de ellas (`nn-NO`) incorporada al registro con ID exacto.
- **Paquetes descargados en esta sesión: 0.**
- **Frases Common Voice importadas en esta sesión: 0.**
- **Modelos/perfiles entrenados con nuevas frases Common Voice en esta sesión: 0.**
- La ejecución requiere API key privada del titular y aceptación real de términos en la interfaz MDC. No se declara cobertura hasta obtener el recibo privado del importador y pasar las auditorías.

La fuente y los límites se comprobaron contra:
- https://mozilladatacollective.com/api-reference/docs
- https://mozilladatacollective.com/datasets/cmu5ox9rt00ylmh073m7dl7ij
- https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5
- https://common-voice.github.io/common-voice-docs/en/datasets/

## 6. Siguiente trabajo concurrente

1. Ejecutar el primer lote autenticado `nn-NO`, reconciliar los registros aceptados/rechazados/duplicados y guardar el recibo privado.
2. Repetir el descubrimiento de locales oficiales que coincidan con los 97 tags; cada par ID/locale/CC0 se verifica individualmente.
3. Incorporar pruebas de rendimiento, fallo de red, expiración de URL firmada, espacio insuficiente, cancelación y reanudación por Range antes de ampliar a paquetes grandes.
4. Mantener en paralelo los corpus originales propios, los auditores Unicode/segmentación/grafemas, la deduplicación, las evaluaciones de calidad y el intake humano; no esperar a terminar Common Voice.
