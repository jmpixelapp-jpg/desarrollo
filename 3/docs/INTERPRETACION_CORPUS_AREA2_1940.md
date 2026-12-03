# Interpretación del corpus original de Área 2 desde Área 3

## Propósito

Ejecutar el intérprete proposicional de Área 3 sobre el corpus versionado de escritos originales de Área 2, conservando identidad de documento, fuente, idioma, variante, género, partición, revisión y hash SHA-256 del texto.

Comando reproducible desde la raíz:

`npm --prefix 3 run corpus:area2-interpretation -- --output=/tmp/area2-written-corpus-interpretation.json`

## Contrato de entrada

El script lee `2/data/original-written-corpus-30/registry.json` y todos los shards JSONL enumerados en `corpusFiles`. Exige el ID de dataset, los 30 códigos base, el número de documentos del manifiesto, IDs de documento/fuente únicos y la procedencia declarada por Área 2. Las rutas de shards deben permanecer directamente dentro del directorio del corpus.

## Alcance de interpretación

- Se procesan todos los documentos de los 30 idiomas.
- Inglés, español, portugués y francés pasan por el intérprete experimental de predicados, negación, modalidad y candidatos de proposición.
- Los otros 26 idiomas quedan registrados como abstención explícita; no se les asigna una interpretación inventada.
- Cada resultado conserva el ID y la fuente, el tag regional, el género, la partición, la revisión, el hash del texto y las evidencias con offsets del intérprete.
- El workflow de Área 3 publica el informe como artefacto independiente de CI.

## Límites de validez

El corpus de entrada contiene escritura original del proyecto asistida por IA; no es escritura humana certificada, no está revisado por hablantes y no es gold. Los resultados son candidatos producidos por reglas explícitas, no comprensión semántica validada. La cifra de documentos procesados no debe confundirse con cobertura lingüística: 26 idiomas se abstienen mientras no exista un intérprete específico y pruebas representativas para ellos.

La evaluación de precisión/recall requiere anotaciones gold adjudicadas independientes por idioma y fenómeno. Este informe no modifica ni sustituye las puertas de admisión de corpus ni la evaluación gold.

## Integridad de la revisión gold en Área 2

La puerta de evaluación de Área 2 valida referencias distintas de al menos dos revisores por variante, evidencia y adjudicación registradas, y fecha UTC de revisión con ida y vuelta de calendario. Una fecha imposible que JavaScript pudiera normalizar (por ejemplo, 31 de febrero) se rechaza. Esta validación estructural no demuestra por sí sola que las personas revisoras sean independientes en sentido institucional ni que su adjudicación lingüística sea correcta; esas garantías dependen de la procedencia y de la auditoría humana externa.

La asignación de variantes se contrasta con el registro oficial de objetivos de Área 2, no con una regla de prefijo improvisada. Esto conserva los mapeos explícitos del grupo noruego (incluidos `nb` y `nn`) al idioma base `no`, y exige veinte escritos por cada uno de los 97 tags.

La validación de fecha mantiene las precisiones UTC permitidas (segundos enteros o fracciones de 1 a 3 dígitos), normaliza solo para comparar el calendario y conserva el valor original registrado. Las fechas inexistentes se rechazan sin alterar la fecha aportada.
