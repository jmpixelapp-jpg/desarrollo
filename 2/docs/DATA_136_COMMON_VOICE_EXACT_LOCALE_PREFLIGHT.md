# DATA-136 — preflight de Common Voice por locale exacto y licencia

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe una antigua búsqueda, descarga, preflight, importación o preparación de material de terceros. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza adquisición/copia, importación, procesamiento, entrenamiento, evaluación, redistribución ni incorporación al producto. No reutilizar archivos, transcripciones, corpus, perfiles ni recibos aquí descritos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Estado de autorización — 6 de diciembre de 2026:** la política vigente [DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md) y `PROJECT_PERMISSIONS.md` autoriza adquisición y uso de corpus externos cuando la licencia concreta lo permite. Common Voice v27.0 está admitido en el registro de fuentes de DATA-30 exclusivamente para texto de frases CC0-1.0, con manifiesto de licencia por locale exacto. Esta ficha es un preflight local de solo lectura; no es una descarga ni un recibo de importación. La autorización no sustituye la comprobación de la página/licencia de cada locale ni convierte estas frases en narrativa, originales propios o gold.

**Área:** 2 — adquisición y preparación de fuentes auxiliares.  
**Fecha:** 3 de diciembre de 2026.  
**Estado:** implementado en rama; pendiente de CI sobre este HEAD y de ejecución con paquetes reales de Mozilla Data Collective.  
**Alcance:** Common Voice v27.0, texto validado solamente y entrenamiento auxiliar.

## Problema

La disponibilidad de un locale en el catálogo, la atestación de licencia y el archivo realmente descargado son evidencias distintas. No se debe contar una carpeta con alias de idioma como si fuera un tag regional exacto, mezclar dos paquetes del mismo locale ni procesar un archivo para el cual no se haya acreditado CC0-1.0.

## Implementación

El script scripts/audit-common-voice-locale-intake.mjs ejecuta un preflight de solo lectura reutilizando los validadores y el parser de ingestión existentes:

- Requiere un manifiesto de Mozilla Data Collective, con release exacta y atestación CC0-1.0 para cada tag que se vaya a procesar.
- Reconoce solo directorios cuyo nombre corresponda al tag canónico del catálogo. Acepta _ como separador equivalente a -, pero rechaza aliases como eng o english.
- Rechaza dos archivos validated_sentences.tsv que terminen representando el mismo tag (por ejemplo en-US y en_US).
- No abre ni interpreta el contenido de un archivo de locale hasta comprobar que ese tag tiene una atestación CC0 exacta.
- Procesa exclusivamente validated_sentences.tsv: el parser existente conserva el campo sentence tras filtrar is_used=true y clips_count>=1.
- Reutiliza las validaciones de ingestión para idioma, URL HTTPS oficial, licencia CC0, longitud y posibles emails/teléfonos.
- No infiere cobertura regional desde el idioma base: en no acredita en-US, pt no acredita pt-BR, etc.
- Emite estado por cada uno de los 97 tags y conciliación de cobertura por cada uno de los 30 idiomas base.
- El informe agregado no incluye texto, IDs de registros, hashes individuales, rutas locales, audio, identificadores de hablantes ni metadatos demográficos.

Los estados por tag distinguen: archivo y atestación ausentes; atestación presente sin archivo local; archivo bloqueado por falta de atestación; archivo válido pero vacío después de los filtros; y listo para importación.

## Ejecución

    node 2/scripts/audit-common-voice-locale-intake.mjs --input /ruta/al/directorio-extraido-v27 --manifest /ruta/privada/common-voice-cc0-manifest.json --release v27.0

Opciones:
- --output PATH: cambia el destino del informe agregado.
- --no-report: muestra el informe sin escribirlo en disco.
- --help: muestra el uso.

No se añadió un script a package.json porque esa ruta está siendo modificada en paralelo por otra PR de Área 2. La ejecución directa con Node evita conflictos con ese trabajo.

## Forma del manifiesto privado

El manifiesto debe incluir solamente los locales realmente descargados y cuya página/licencia fueron comprobadas. Ejemplo ilustrativo:

    {
      "schemaVersion": "1.0.0",
      "provider": "Mozilla Data Collective",
      "release": "v27.0",
      "datasets": [
        {
          "languageTag": "en-US",
          "datasetUrl": "https://mozilladatacollective.com/datasets/ID_REAL",
          "license": "CC0-1.0",
          "verifiedAt": "2026-12-03"
        }
      ]
    }

ID_REAL es un marcador que debe sustituirse por el identificador de la página del dataset realmente descargado. No se deben inventar URLs, locales ni atestaciones. El manifiesto debe permanecer fuera del repositorio.

## Pruebas

tests/data136-common-voice-locale-intake.test.mjs cubre:
1. preparación de un locale exacto (en-US) sin convertirlo en en;
2. no procesar un archivo que carece de atestación CC0;
3. rechazo de aliases de idioma en nombres de directorio;
4. rechazo de dos archivos para el mismo locale;
5. rechazo de una licencia compuesta o URL fuera de Mozilla Data Collective;
6. separación entre licencia declarada y archivo realmente presente;
7. rechazo de manifiestos y directorios raíz enlazados simbólicamente;
8. omisión segura de TSV enlazados fuera del directorio de entrada;
9. constancia explícita de que la licencia no ha sido verificada independientemente por el script.

Las pruebas usan fixtures controladas. Verifican el contrato del preflight, no sustituyen la descarga ni la revisión de licencia de los paquetes reales.

## Límites y siguientes pasos

- El preflight no descarga ni importa archivos; tampoco escribe textos externos o altera el corpus DATA-30.
- El informe etiqueta la evidencia de licencia como declarada en manifiesto y no verificada independientemente; la validez jurídica del registro depende de la revisión humana de la fuente.
- Un tag marcado ready-for-import es un candidato a importación, no un recibo de importación. Después se debe ejecutar el importador existente, conservar el recibo privado y volver a ejecutar la auditoría de cobertura externa.
- No se actualizan los contadores públicos de Common Voice. El registro vigente indicaba cero paquetes y cero documentos importados antes de esta ejecución.
- No cambia G-DATA-30, G-EXTRACT-30 ni la elegibilidad de producto. No inicia COMPRENSIÓN-30.
- Quedan pendientes los paquetes y atestaciones reales de Mozilla Data Collective; este cambio no demuestra cobertura 30/30 ni 97/97.
