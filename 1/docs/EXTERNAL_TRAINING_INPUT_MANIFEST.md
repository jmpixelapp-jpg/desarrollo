# Manifiesto privado de entradas de entrenamiento externo

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este manifiesto describía entradas de entrenamiento externo. El lector, manifiesto y preparación de corpus externos están bloqueados bajo la política reference-only vigente. No crear ni consumir manifiestos de terceros; usar referencias y fixtures propios/sintéticos. Política: [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).


**Área:** 1 — adquisición de datos de 30 idiomas  
**Componente:** DATA-124  
**Estado:** constructor y pruebas implementados; el manifiesto solo se genera cuando hay archivos locales que pasan las auditorías.

## 1. Finalidad

El constructor crea un índice de metadatos para los archivos externos ya descargados y auditados por los importadores Tatoeba y Common Voice. No copia frases, no modifica los paquetes propios, no convierte material externo en gold y no entrena parámetros del modelo.

Cada entrada mantiene la procedencia, código de idioma, licencia(s), partición, número de registros, ruta relativa y SHA-256. Los datos permanecen fuera de Git en `data/external-corpus/acquired/`.

## 2. Comando

Desde la raíz del repositorio:

```bash
npm install --prefix 1 --no-audit --no-fund
npm run prepare:external-training-manifest --prefix 1
npm run verify:external-training-manifest --prefix 1
```

Para utilizar rutas distintas:

```bash
node 1/scripts/prepare-external-training-manifest.mjs ^
  --tatoeba-dir="RUTA\\tatoeba" ^
  --common-voice-dir="RUTA\\common-voice" ^
  --output-dir="RUTA\\training-manifests"
```

El modificador `--overwrite` permite sustituir expresamente un manifiesto del mismo día. Sin él, una colisión de nombre detiene la escritura.

## 3. Condiciones de admisión

- Tatoeba: el auditor debe devolver `pass` o `pass-with-coverage-gaps`; comprueba licencia, atribución, idioma, identificadores y hashes de registros/archivos.
- Common Voice: el auditor debe devolver `pass` o `pass-with-coverage-gaps`; comprueba CC0-1.0, release 27.0, locale, train-only, contenido, privacidad y hashes.
- Si cualquier fuente presente devuelve `blocked`, no se escribe manifiesto.
- Si ninguna fuente tiene lotes locales, el resultado es `no-corpus-found`; no se genera un manifiesto vacío que parezca utilizable.

La cobertura se calcula sobre los 30 idiomas objetivo del registro. Los idiomas no cubiertos se enumeran; no se asume que un idioma está disponible por figurar en el catálogo.

## 4. Salida

Directorio predeterminado:

`1/data/external-corpus/acquired/training-manifests/`

Nombre:

`external-training-input-AAAA-MM-DD.manifest.json`

Estados:
- `ready`: archivos auditados con cobertura de los 30 idiomas.
- `ready-with-coverage-gaps`: archivos válidos, pero cobertura inferior a 30 idiomas.
- `blocked`: una auditoría detecta una discrepancia.
- `no-corpus-found`: aún no hay archivos adquiridos y auditados.

El manifiesto referencia los JSONL por ruta relativa y SHA-256. No incluye texto de las oraciones ni contenido de archivos fuente. Tatoeba conserva por archivo la licencia y atribución; Common Voice conserva la licencia CC0 y la huella del archivo original.

## 5. Límites

Este componente entrega una lista trazable de entradas `train` para un futuro cargador de entrenamiento. No define tokenizer, arquitectura, objetivo de optimización, parámetros, checkpoints, evaluación ni runtime del modelo. No debe describirse como entrenamiento completado.

Los archivos nunca se mezclan con DATA-30, RUNTIME-30, los paquetes originales, validación, test o gold. En particular, Common Voice no puede re-alojarse ni compartirse de nuevo, y no se permite intentar identificar a sus hablantes.
