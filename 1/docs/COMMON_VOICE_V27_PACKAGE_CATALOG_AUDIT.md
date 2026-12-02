# Auditoría de disponibilidad — Common Voice Scripted Speech 27.0

**Corte de consulta:** 2026-12-02
**Fuente primaria:** Mozilla Data Collective — organización Mozilla Common Voice
**Tipo:** Scripted Speech 27.0, transcripciones de habla leída
**Licencia de los paquetes incluidos:** CC0-1.0
**Estado de adquisición del proyecto:** catálogo verificado; **0 paquetes descargados / 0 importados en esta carpeta**.

## Resultado del catálogo

Tras ampliar la primera revisión, el índice `data/external-corpus/common-voice-v27-availability.json` registra **14 locales exactos** que coinciden con códigos base del catálogo del proyecto, de los 30 idiomas objetivo. Quedan **16 sin coincidencia exacta** en la consulta en vivo del 2 de diciembre de 2026. La consulta leyó los 170 elementos reportados por la API pública. Esto no demuestra que no existan paquetes en otras versiones, locales regionales o fuentes autorizadas.

## Altas verificadas en esta revisión

| Idioma | Locale exacto | Dataset ID | Tamaño publicado | Ficha oficial |
|---|---|---|---:|---|
| Bengali (`bn`) | `bn` | `cmu5kut0d00pomh07yay2f34r` | No re-medido en smoke | https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc |
| Neerlandés (`nl`) | `nl` | `cmu62gjbl00nso107n7ct8dyl` | 3.17 GB | https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl |
| Polaco (`pl`) | `pl` | `cmu5wsxwp00e0nq07m8v0274j` | 4.49 GB | https://mozilladatacollective.com/datasets/cmu5wsxwp00e0nq07m8v0274j |

Las fichas mostradas en la consulta en vivo coinciden con Scripted Speech 27.0 y los filtros CC0-1.0 del descubridor. Los tamaños no re-medidos se dejan sin cifra, en vez de reutilizar tamaños de un paquete distinto. El portal prohíbe intentar determinar la identidad de los hablantes y re-alojar o redistribuir los paquetes.

## Reglas de clasificación

- **Paquete listado/verificado:** existe una ficha oficial cuyo release, locale y licencia coinciden con la consulta. No significa que el proyecto tenga los archivos.
- **Descargado:** solo cuando el archivo oficial se haya guardado en un entorno privado y exista tamaño y SHA-256 medidos localmente.
- **Importado:** solo después de que el importador acepte registros del split de entrenamiento y genere su manifiesto privado con hashes y recuentos.
- **Entrenado:** solo cuando el proceso de entrenamiento lea esos registros reales y emita un artefacto de modelo con manifiesto de procedencia.

No mezclar estos estados. El catálogo mantiene `downloadedPackageCount: 0`.

## Importación segura

El importador local de Área 1 acepta `train.tsv` o `train.tsv.gz`, exige confirmación de release `27.0`, licencia `CC0-1.0` y locale exacto, y conserva únicamente el texto de `sentence` y metadatos mínimos de procedencia. Lee `client_id` solo para comprobar la estructura del TSV y lo descarta. No persiste rutas de clips, audio, IDs de hablantes ni datos demográficos. Las frases vacías, datos de contacto/URLs y controles se rechazan.

Ejemplo de ejecución después de obtener y verificar localmente el paquete:

```bash
npm --prefix 1 run import:common-voice -- \
  --input=/ruta/privada/nl/train.tsv \
  --language=nl --locale=nl \
  --release=27.0 --license=CC0-1.0
npm --prefix 1 run audit:common-voice
```

La ruta de entrada y el directorio de salida deben permanecer fuera de Git. No subir el archivo descargado, el JSONL preparado, manifiestos privados ni perfiles/modelos de entrenamiento al repositorio. No re-alojar ni redistribuir el paquete.

## Limitaciones

Common Voice es habla leída. No debe describirse como corpus equilibrado de literatura, diálogo espontáneo ni evaluación gold. La licencia del texto no convierte las transcripciones en validación lingüística nativa del Motor Literario. Los resultados sirven como evidencia adicional para entrenamiento lingüístico, con dominio, sesgo de fuentes y cobertura por idioma documentados.

El catálogo dinámico se obtuvo de la API pública (170 elementos reportados y leídos); la ejecución CI revisó 14 locales exactos y 3 regionales. Las pruebas CI verifican estructura y consistencia local, no la descarga ni el entrenamiento real. Estado siguiente: localizar más locales exactos, descargar paquetes de manera privada, ejecutar auditoría real y registrar por idioma el número de transcripciones aceptadas antes de entrenar.

## Consulta pública y acceso a descarga

El catálogo puede consultarse sin credenciales mediante el endpoint público GET `https://mozilladatacollective.com/api/datasets`. El comando `npm --prefix 1 run discover:common-voice-v27` pagina ese catálogo y separa coincidencias de locale base de variantes regionales; solo imprime metadatos, no modifica el índice ni descarga archivos.

La descarga es un paso distinto: el endpoint POST `/api/datasets/{datasetId}/download` requiere una clave API Bearer y que el usuario ya haya completado su perfil, aceptado los términos y satisfecho cualquier requisito de acceso desde la interfaz web. No se incluye ni se solicita una clave en el repositorio o en el chat. La clave debe configurarse únicamente en el entorno privado local cuando el propietario decida efectuar la descarga.

Documentación oficial de la API: https://mozilladatacollective.com/api-reference/docs (secciones List and search datasets, Create dataset download y Authentication).

## Variante regional candidata separada

Se verificó también el paquete **Chinese (Taiwan)** (`zh-TW`), dataset `cmu5wkw5i00c6o107jnm3t51u`, 2.96 GB, CC0-1.0, Scripted Speech 27.0. La ficha lo describe expresamente como *Taiwan Mandarin* (`cmn-TW`) y chino tradicional (`zh-TW`): https://mozilladatacollective.com/datasets/cmu5wkw5i00c6o107jnm3t51u

Se registran en `regionalVariantCandidates`, asociados al objetivo base `zh`, pero **no suman** a los 14 locales base exactos. Su incorporación requiere mantener una etiqueta regional/ortográfica explícita y decidir si el proyecto acepta mandarín taiwanés y texto tradicional como variante del perfil de mandarín. No se debe colapsar con cantonés (`zh-HK`) ni con mandarín genérico sin esa política.
