# DATA-149 — candidato Common Voice Spontaneous Speech Shared Task

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Corte de verificación:** 2026-12-02  
**Estado:** candidato de fuente revisado; no descargado, no importado, sin entrenamiento.

## Fuente exacta

- Nombre oficial: Mozilla Common Voice Spontaneous Speech ASR Shared Task Train/Dev Data.
- Dataset ID: `cmfzu8u8wa555eq8onrk334h4`.
- Release publicado: 25 de septiembre de 2025.
- Licencia declarada: CC0-1.0.
- Tamaño indicado por Data Collective: 4,30 GB.
- Contenido: particiones train y dev para 21 códigos de idioma; no incluye el test de la competición.
- Ficha oficial del bundle: https://mozilladatacollective.com/datasets/cmfzu8u8wa555eq8onrk334h4
- Ficha oficial individual `el-CY`: https://datacollective.mozillafoundation.org/datasets/cmflnuzz3xq2ok28b4o1ojacv
- Restricciones: no re-alojar ni redistribuir el dataset y no intentar identificar a los hablantes.

## Relevancia para los 30 idiomas

La única coincidencia directa con la lista base del proyecto es una variedad regional, no el idioma base:

| Código exacto | Nombre de la fuente | Train | Dev | Clasificación del proyecto |
|---|---|---:|---:|---|
| `el-CY` | Griego chipriota | 6 h 47 min | 2 h 02 min | Candidato regional relacionado con `el`; no es `el` estándar |

El datasheet publica 1.284 clips y aproximadamente 11 horas para `el-CY`, descritas como validadas. La separación regional debe mantenerse: no renombrar ni mezclar automáticamente estos registros con griego base, ni declarar `el-CY` aceptado como variante hasta revisar el catálogo de variantes del proyecto.

El paquete también contiene `sco` (Scots), pero no se asigna automáticamente a inglés (`en`): debe permanecer como lengua diferenciada, salvo decisión lingüística y de alcance expresa.

## Diferencia frente a Spontaneous Speech 5.0 por locale

Las fichas individuales de la release posterior no son intercambiables con el bundle Shared Task de 2025. En la revisión de ejemplo:

- `zh-CN`: [ficha oficial](https://mozilladatacollective.com/datasets/cmu60so4600hto107mg006pl7), 1 clip, 0 transcripciones validadas y 0 registros en train.
- `fr`: [ficha oficial](https://mozilladatacollective.com/datasets/cmu5z135s00ginq072mliz1as), 688 clips, 196 transcripciones validadas, pero 0 registros asignados a train/dev/test (todo aparece sin asignar).

Por eso no se deben importar esas fichas individuales solo por tener CC0 o transcripciones de muestra. Se exige un split de entrenamiento real y una auditoría de validación por registro. La existencia de la release Spontaneous Speech 5.0, por sí sola, no convierte esos paquetes en datos de entrenamiento disponibles.

## Condiciones antes de implementar importación

1. El propietario debe descargar el bundle desde el portal oficial después de aceptar sus condiciones; el proyecto no elude autenticación ni términos.
2. El archivo local debe verificarse como el paquete exacto y mantener su SHA-256 y procedencia.
3. Un importador separado debe leer solo la partición `train`, respetar `split`, descartar duración cero, transcripciones no validadas y filas con calidad no aceptada.
4. Solo puede persistir texto y metadatos mínimos de idioma, licencia y procedencia. Debe descartar `client_id`, `audio_id`, `audio_file`, audio, edad, género y cualquier dato que permita vincular hablantes.
5. `el-CY` debe quedar con locale regional propio; `sco` no debe forzarse a `en`.
6. El corpus Common Voice debe mantenerse separado de Tatoeba, de borradores IA y de los datos de manuscritos. No publicar paquetes, transcripciones ni artefactos de origen.

## Resultado actual

- Paquetes identificados: 1 bundle oficial compartido.
- Descargados/importados por el proyecto: 0.
- Registros incorporados: 0.
- Entrenamiento ejecutado desde esta fuente: no.
- Cobertura base 30/30 ganada: ninguna.
- Uso futuro más prometedor: datos regionales `el-CY`, si se aprueba el tag y la importación privada.

El candidato se registra para no perder una fuente regional útil, pero no retrasa el lote Tatoeba 30 × 4.000 ni se incorpora al entrenador hasta contar con paquete local, auditoría y pruebas independientes.
