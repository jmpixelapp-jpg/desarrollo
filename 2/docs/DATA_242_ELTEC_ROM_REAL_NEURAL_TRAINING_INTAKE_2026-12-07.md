# DATA-242 — Incorporación ejecutable de ELTeC-rom al entrenamiento neuronal

**Fecha:** 2026-12-07  
**Rama:** `work/data241-neural-integration-audit-20261207`  
**Área:** integración de adquisición DATA-30 y RUNTIME-30  
**Estado:** implementación registrada; pendiente de ejecución completa en CI/runtime.

## 1. Fuente y derechos

Se fija ELTeC-rom v0.9.0, DOI `10.5281/zenodo.4662599`, en el commit Git:
`d88f336cbe1606d804621f8c7a5d5eb7b1e3176d`.

El README del release declara que todos los textos incluidos son de dominio público y distingue el marcado textual TEI bajo CC BY 4.0. No especifica la jurisdicción de esa declaración; el registro la conserva como `not-specified-by-release` y no inventa una conclusión bajo derecho rumano o estadounidense. La política de adquisición admite únicamente el texto extraído del cuerpo narrativo; el marcado TEI no se utiliza como contenido de entrenamiento. Se conserva la atribución al editor/colección y el enlace DOI.

Fuentes de evidencia:
- README fijado: https://github.com/COST-ELTeC/ELTeC-rom/blob/d88f336cbe1606d804621f8c7a5d5eb7b1e3176d/README.md
- Release Zenodo: https://doi.org/10.5281/zenodo.4662599
- Colección: https://github.com/COST-ELTeC/ELTeC-rom

## 2. Implementación realizada

### Registro de fuentes

Se añadieron 95 obras al registro privado de entrenamiento de RUNTIME-30:
- `sourceId` único por novela (`eltec-rom-rom001` … `eltec-rom-rom095`);
- ruta exacta `level1/ROMnnn.xml`;
- commit inmutable, Git blob SHA-1 y tamaño exacto por obra;
- idioma base `ro` y tag `ro` exacto;
- jurisdicción, base de derechos y licencia del marcado separadas;
- límite de muestreo de 4.000 code points por obra para acotar memoria/tiempo;
- sin asignación automática a `ro-RO` ni `ro-MD`.

### Adaptador

Nuevo módulo `1/scripts/eltec-rom-source-adapter.mjs`:
- exige XML UTF-8, TEI completo, `xml:lang=ro` e `xml:id` coincidente;
- rechaza DTD y declaraciones ENTITY;
- valida estructura de etiquetas;
- extrae únicamente párrafos de `text/body`;
- decodifica entidades XML estándar y normaliza el texto a NFC;
- conserva título, autor, año de primera edición y cantidad de párrafos;
- exige primera edición entre 1840 y 1920 y al menos 1.000 code points extraídos.

El adaptador de adquisición en `1/scripts/acquire-train-approved-literature-runtime30.mjs`:
- obtiene el README del release fijado y verifica la declaración PD/CC-BY;
- descarga cada XML desde raw.githubusercontent.com en el commit exacto;
- compara bytes y Git blob SHA-1 con el registro;
- calcula SHA-256 del archivo y del texto extraído;
- mantiene el texto transitorio en memoria y no lo imprime ni lo incorpora al repositorio;
- ejecuta el muestreo por obra para conservar identidades de fuente separadas en el ledger/holdout.

### Política

`1/scripts/external-corpus-policy.mjs` admite exclusivamente los campos/pins de ELTeC-rom v0.9.0. Un cambio de commit, ruta, tag, licencia, tamaño, SHA-1 o declaración de dominio público bloquea la fuente.

### Pruebas añadidas

`1/tests/eltec-rom-source-adapter.test.mjs` cubre:
- extracción TEI y conservación de diacríticos rumanos;
- metadatos y exclusión del encabezado/capítulos del cuerpo;
- rechazo de ID/tag/año incorrectos;
- rechazo de DTD, entidades no estándar y XML desequilibrado;
- validación de las 95 entradas y de sus controles de política;
- rechazo de alteraciones de SHA, declaración PD y tag.


### Holdout por novela

El trainer `1/scripts/train-approved-literature-runtime30.mjs` asigna a evaluación independiente cada quinta obra ELTeC (19/95) y no la incluye en `neuralTrainingDocuments` ni en el corpus de preentrenamiento especialista. Las 76 restantes se entrenan como documentos completos. El ledger persistente del checkpoint contiene solo las fuentes con puntos de entrenamiento; las 19 novelas reservadas no aparecen en ese ledger. Se calcula una evaluación separada mediante `authorizedEvaluationSourceIds` y `requireDisjointSources=true`. Si un checkpoint anterior contiene cualquiera de las 19 obras reservadas, el checkpoint previo se invalida y se reconstruye para impedir contaminación histórica del holdout. La política y el reparto están cubiertos por `1/tests/eltec-rom-source-adapter.test.mjs`.

## 3. Separación de datos

- Los 95 textos externos no son escritos originales propios de DATA-30.
- No cuentan como cobertura de originales humanos ni como gold humano.
- No se incorporan a `data/owned`, al producto ni a runtime público.
- El registro de Área 2 los identifica como entrenamiento auxiliar; el registro RUNTIME-30 es la allowlist efectiva.
- Solo se utiliza `ro`; las variantes regionales rumanas siguen sin entrenamiento independiente demostrado.
- Los datos externos, los originales asistidos por IA, los originales humanos propios y las evaluaciones gold se mantienen separados.

## 4. Tamil — estado prudente

Project Madurai permanece como candidato y no se admite aún al entrenamiento. La fuente declara que la colección mezcla obras de dominio público y obras incluidas con consentimiento; además, su política de distribución exige conservar el encabezado y pide contactar a los coordinadores antes de distribución en línea. Se requiere revisión individual de obra y confirmación de los términos aplicables a extracción/entrenamiento privado. No contar esta fuente como adquisición tamil.

## 5. Preflight real de adquisición (2026-12-07)

Se consultaron directamente los 95 XML del commit fijado en GitHub, por lotes, en memoria temporal y sin escribir textos al repositorio:

- 95/95 respuestas descargadas.
- 37.967.143 bytes transferidos en total.
- 95/95 tamaños coincidentes con el manifiesto.
- 95/95 Git blob SHA-1 coincidentes con los pins del registro.
- 95/95 con `xml:lang=ro`, `xml:id` coincidente, título, primera edición dentro del rango de admisión y `text/body` con más de 1.000 code points extraíbles.
- 0 fallos en este preflight.

**Alcance exacto:** esta comprobación externa confirma disponibilidad e integridad de la fuente y su estructura básica. No ejecutó todavía el script de adquisición del repositorio, no creó un staging persistente, no alimentó el entrenador y no produjo un checkpoint. La validación completa del parser del proyecto y el entrenamiento quedan sujetos al workflow privado.

## 6. Ejecución y aceptación pendientes

La implementación está comprometida en la rama y el preflight externo de los 95 XML pasó; todavía no se ha ejecutado el pipeline del repositorio con su parser, particiones, entrenamiento RUNTIME-30 y checkpoint privado. El siguiente PR/CI debe verificar:
1. Typecheck/build y suite de pruebas del Área 1.
2. Que las 95 obras pasan el hash y el parser; reportar fallos por ID sin imprimir texto.
3. Que el pipeline procesa los 95 source IDs y mantiene 30/30 idiomas de la allowlist.
4. Que el entrenamiento neuronal completa sin exceder el presupuesto de ejemplos.
5. Que el checkpoint privado se restaura y persiste únicamente fuera del repositorio.
6. Que los reportes no contienen texto, fragmentos, n-gramas literales ni datos personales.

No se declara que los 95 documentos estén ya descargados ni que se haya ejecutado entrenamiento nuevo en este commit. El cambio habilita la adquisición y el entrenamiento reproducible al ejecutarse en el runner autorizado.

## 7. Errores de integración detectados y correcciones

Durante la primera ejecución CI se detectaron y corrigieron estos defectos:

1. El validador TEI clasificaba incorrectamente etiquetas auto-cerradas como `<licence .../>`; se cambió la detección del slash de cierre y se añadió regresión.
2. El test de derechos intentaba invalidar un SHA-1 con 40 ceros, que sigue siendo un hash sintácticamente válido; se corrigió para usar un valor de formato inválido. El SHA-1 real se recalcula sobre el archivo descargado y se compara con el hash por obra del registro; esos 95 hashes se verificaron previamente contra el árbol Git del commit fijado.
3. El trainer esperaba bloques holdout internos para rumano aunque el corpus nuevo reserva novelas completas; cada novela reservada ahora aporta cuatro segmentos de evaluación, sin entrar en entrenamiento.
4. El ledger del checkpoint se restringió a fuentes realmente entrenadas. Las novelas holdout no se registran como fuentes de entrenamiento y una fuente previamente entrenada que pasa a holdout provoca invalidación del checkpoint por cambio del conjunto de fuentes.
5. El motor especialista ocultaba evidencia distribucional provisional cuando el parser lingüístico no completaba el análisis; ahora puede devolver esa evidencia separada, con estado candidate/abstained, solo para texto acotado y tag catalogado. No la eleva a evidencia gold ni a comprensión validada.

Estas correcciones se añadieron a la suite de pruebas. El resultado CI definitivo de la revisión actual sigue pendiente.

## 8. Próximo bloque paralelo

- Aumentar adquisición CC0/Common Voice por locale solo con manifiestos exactos y verificar qué tags de los 97 cuentan con evidencia independiente.
- Mantener el desarrollo de tokenización y objetivos neuronales multitarea sin etiquetar texto débil como gold.
- Preparar validación por obra y por tag exacto, con splits por documento y sin fuga.
- Continuar la revisión de fuentes tamil y de otros idiomas de baja cobertura.
- No cambiar el motor next-codepoint por una afirmación de comprensión: las tareas semánticas y de razonamiento requieren etiquetas y evaluación separadas.
