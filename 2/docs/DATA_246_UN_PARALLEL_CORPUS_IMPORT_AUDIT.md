# DATA-246 — auditoría del corpus paralelo oficial de Naciones Unidas

**Fecha:** 2026-12-08  
**Fuente:** United Nations Parallel Corpus v1.0  
**Ejecución:** [47981185265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981185265)  
**Estado:** adquisición e importación reales completadas; artefacto descargado e inspeccionado; auditor automatizado añadido para futuras publicaciones.

## Datos comprobados

- Base jurídica registrada: dominio público; se conserva atribución a Naciones Unidas, cita de Ziemski, Junczys-Dowmunt y Pouliquen (LREC 2016) y el descargo oficial.
- Archivos originales: cuatro partes del archivo 6-way con tamaños y SHA-256 registrados; tamaño combinado de 3.858.704.445 bytes; archivo de evaluación oficial separado.
- Filas alineadas observadas por el importador: 11.365.709.
- Muestra determinista por reservoir sampling: 2.000 filas alineadas de seis idiomas.
- Idiomas base: árabe, chino, inglés, francés, ruso y español.
- Direcciones de traducción: 30 (cada par ordenado distinto).
- Ejemplos producidos: 60.000 (2.000 por cada dirección).
- Archivo de entrenamiento JSONL: 79.865.220 bytes; SHA-256 `d4bb0450ef60a4fb12860931ae6b4af5b0b96696740ff87fbd98b64bb757f30a`.
- Cada ejemplo conserva URI/fuente, ID documental, hash del par, split, base jurídica y etiqueta `source-annotated` con anotación `parallel-translation`.

## Aislamiento de evaluación

Solo se importó el subcorpus 6-way de entrenamiento. El archivo oficial UN 2015 dev/test se descargó y registró como fuente de evaluación, pero no se incorporó al JSONL de entrenamiento. El importador no mezcla esas particiones.

## Alcance y límites

- Aporta supervisión real de traducción en seis idiomas base y sus 30 direcciones.
- No cubre los otros 24 idiomas DATA-30 ni las 97 variantes regionales.
- No debe contarse como supervisión de razonamiento semántico, comprensión, morfología o generación narrativa.
- La muestra de 2.000 segmentos alineados es un subconjunto reproducible, no el uso completo del corpus.
- El corpus oficial se describe como documentos y registros de Naciones Unidas; el dominio de contenido puede estar sesgado hacia asuntos institucionales y diplomáticos.

## Corrección añadida

Se creó `2/scripts/audit-un-parallel-translation-import.mjs`, que verifica:
- exactamente 60.000 ejemplos y 30 direcciones;
- 2.000 filas por dirección;
- seis códigos de idioma permitidos;
- contenido no vacío;
- fuente, derechos, hashes, split y estado de supervisión;
- ausencia de duplicados por ID de par;
- integridad del hash del archivo;
- aislamiento de dev/test oficial.

El workflow `.github/workflows/data30-acquire-un-corpus.yml` ejecutará esta auditoría antes de publicar el artefacto. El workflow de entrenamiento conjunto también reacciona a cambios en el auditor.

## Próximos pasos

1. Validar la nueva ejecución del workflow con el auditor integrado.
2. Integrar los 60.000 ejemplos solo en el objetivo de traducción del dataset mixto.
3. Mantener una evaluación separada con el test oficial, sin entrenamiento sobre esos ejemplos.
4. Ampliar cobertura fuera de los seis idiomas de Naciones Unidas con otras fuentes autorizadas.
5. Medir calidad por dirección y no ocultar resultados débiles bajo un promedio agregado.
6. Entrenar y publicar métricas únicamente cuando el dataset mixto y los demás cuatro artefactos obligatorios hayan pasado sus validaciones.

No se afirma que el modelo conjunto haya entrenado con este artefacto todavía.


## Ejecución de la auditoría automatizada

Se ejecutó localmente el mismo auditor `audit-un-parallel-translation-import.mjs` contra el artefacto descargado. Resultado: `UN_TRANSLATION_IMPORT_AUDIT_PASSED`; 60.000 filas válidas, 30 direcciones exactas, 2.000 por dirección, checksum coincidente y sin importación de los conjuntos oficiales dev/test.

El workflow con el auditor integrado se está ejecutando en [47982137465](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982137465); todavía no hay artefacto publicado por esa nueva ejecución.

La ejecución integrada [47982137465](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982137465) finalizó correctamente: el paso de auditoría automatizada pasó y el artefacto actualizado se publicó.
