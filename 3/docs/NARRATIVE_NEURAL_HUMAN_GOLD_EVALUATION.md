# Evaluación humana independiente del motor narrativo neuronal

Este procedimiento compara un checkpoint COMPRENSIÓN-30 con anotaciones humanas independientes. **No entrena ni modifica el modelo** y el informe mantiene `productionEligible: false`. Las etiquetas débiles de DATA-77, las salidas del propio modelo y los fixtures sintéticos no son anotaciones gold.

## 1. Preparar el entorno privado

Usa Node.js 22.13 o posterior. Mantén el checkpoint, el JSONL de anotaciones y el informe fuera del repositorio. En sistemas POSIX, el directorio debe tener permisos `0700` y los archivos `0600`; no se admiten enlaces simbólicos ni rutas dentro del repositorio.

El directorio privado debe contener el checkpoint con este nombre exacto:

```text
comprension30-neural-model.json
```

El checkpoint debe ser un artefacto válido de `NarrativeNeuralSequenceEngine`. No uses el informe de entrenamiento como si fuera el checkpoint.

## 2. Formato de anotaciones JSONL

Cada línea es un objeto `IndependentHumanGoldRecord` con:

- `documentId`: identificador estable de la obra narrativa; todos los fragmentos de una obra comparten este valor.
- `example`: ejemplo completo compatible con `NarrativeNeuralExample`, incluyendo `id`, `task`, `text`, `language`, `variant`, `label` y `provenance`.
- `annotations`: exactamente dos anotaciones de personas distintas, ambas declaradas independientes y humanas. Cada una contiene `annotatorId`, `annotatorType: "human"`, `independent: true` y `label`.
- `adjudication` (opcional): para desacuerdos, decisión justificada de una tercera persona con `adjudicatorId`, `adjudicatorType: "human"`, `decision` y `rationale`. La decisión debe coincidir con una de las dos etiquetas originales y la justificación debe contener al menos 20 caracteres sustantivos.

La procedencia del ejemplo debe identificar `origin: "project-original"`, `rightsVerified: true`, un `licenseId` no vacío, `split: "test"`, `purpose: "evaluation"`, `sourceId`, `workId` y `release`. El evaluador rechaza material externo, derechos no verificados o licencias sin identificar; no basta con que el registro no sea sintético. El idioma y la variante deben ser una pareja exacta del catálogo de 30 idiomas/97 variantes. Los IDs de ejemplo no se pueden repetir. No combines obras, fuentes, releases o variantes bajo un mismo `documentId`, ni dividas una misma obra/fuente/release/variante entre varios `documentId`: la relación debe ser uno a uno.

Las dos anotaciones coincidentes se aceptan. Un desacuerdo sin adjudicación se excluye; un desacuerdo adjudicado se acepta solo con la decisión de la tercera persona. El evaluador exige dos anotadores independientes por ejemplo y mantiene pares estables por tarea/variante para calcular acuerdo. Kappa se omite cuando no se puede estimar sin mezclar pares distintos.

## 3. Ejecutar

Define las dos variables de entorno con rutas absolutas fuera del repositorio:

- `COMPRENSION30_PRIVATE_ARTIFACT_DIR`: directorio privado que contiene el checkpoint y recibirá el informe.
- `COMPRENSION30_SEQUENCE_GOLD_JSONL`: archivo JSONL privado con las anotaciones humanas.

Ejemplo POSIX (ajusta las rutas a tu entorno):

```sh
chmod 700 /ruta/privada/comprension30
chmod 600 /ruta/privada/comprension30/comprension30-neural-model.json
chmod 600 /ruta/privada/comprension30/annotations.jsonl
COMPRENSION30_PRIVATE_ARTIFACT_DIR=/ruta/privada/comprension30 \
COMPRENSION30_SEQUENCE_GOLD_JSONL=/ruta/privada/comprension30/annotations.jsonl \
npm run eval:sequence-human-gold
```

Ejecuta el comando desde `3/`. El script compila TypeScript y escribe `comprension30-neural-human-gold-sequence-report.json` en el directorio privado, con permisos `0600`. La salida de consola contiene métricas agregadas, cobertura y limitaciones; no publica los textos ni los registros individuales.

## 4. Interpretar el informe

Revisa, como mínimo:

- `submittedRecords`, `acceptedRecords`, `excludedRecords` y los desacuerdos adjudicados/no resueltos.
- Acuerdo por tarea y por variante; no agregues kappa entre pares de anotadores distintos.
- Cobertura narrativa: documentos completos para las ocho tareas y tareas faltantes.
- Cobertura por idioma/variante: 97 variantes objetivo no significa que estén representadas.
- Métricas del motor frente a las etiquetas humanas aceptadas, por tarea y clase.

Una ejecución válida del evaluador demuestra que el protocolo se ejecutó; no demuestra por sí sola calidad suficiente. Este informe **no habilita producción**. La decisión de despliegue requiere un protocolo independiente de suficiencia, cobertura, revisión humana y seguridad, fuera del alcance de este CLI.
