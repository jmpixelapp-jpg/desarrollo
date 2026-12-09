# DATA-185 — cabezas neuronales MASSIVE: intención y presencia de tipos de slot

**Fecha de actualización:** 2026-12-09  
**Área:** DATA-30 / motor neuronal auxiliar  
**Estado:** entrenamiento real de intención acreditado por workflow histórico; nueva cabeza de presencia de tipos de slot implementada y con pruebas añadidas, pendiente de ejecución sobre el corpus privado.

## 1. Evidencia de adquisición y entrenamiento real MASSIVE 1.1

El workflow [MASSIVE 1.1 #48055246953](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055246953) terminó `success` en `main`, commit `5ec0053201cfc5ccd8b2ca3b0b699be2e1f183e1`. Sus pasos de descarga, preparación, entrenamiento, verificación del modelo y publicación del informe agregado finalizaron correctamente.

- Fuente oficial: Amazon MASSIVE 1.1, descarga pública S3 sin credenciales.
- Licencia: CC BY 4.0; atribución obligatoria a FitzGerald et al. (2023), ACL 2023, y Amazon.
- Archivo: 40.251.390 bytes; SHA-256 `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Registros aceptados: **479.109**; train **333.906**, validation **58.957**, test **86.246**.
- Cobertura: **29 locales exactos y 28 idiomas base**. MASSIVE no incluye checo (`cs`) ni ucraniano (`uk`); no se fabrican locales para ellos.
- El staging de texto y los modelos permanecen privados. El artefacto agregado no contiene utterances.

### Cabeza de clasificación de intención ya entrenada

Modelo `data30-massive-intent-mlp-4`: MLP de una capa oculta, embeddings de n-gramas de caracteres y salida softmax para 60 clases.

| Métrica | Validación | Test reservado |
|---|---:|---:|
| Ejemplos | 58.957 | 86.246 |
| Exactitud | 0,425751 | 0,434385 |
| Macro-F1 | 0,390490 | 0,393017 |

- 10 épocas; mejor época 10.
- Modelo: 4.068.505 bytes; SHA-256 `cf3e3764d55126cc357219aa7de04853b30269d9b458f3218d520951d163f22c`.
- Test independiente; no se utilizó para optimización.
- Exactitud por locale en test: mínima 0,374916 (`ar-SA`), máxima 0,520847 (`da-DK`).
- Macro-F1 por locale: mínimo 0,312653 (`ta-IN`), máximo 0,480022 (`da-DK`).

Estas métricas solo acreditan clasificación de intención en MASSIVE; no prueban comprensión narrativa, razonamiento general ni generación.

## 2. Nueva cabeza neuronal de presencia de tipos de slot

Se añadió `scripts/train-massive-slot-presence-head.mjs` y el comando:

```bash
npm run train:massive-slot-presence-neural-head
```

El nuevo componente:

- Consume el mismo JSONL privado MASSIVE 1.1, con etiquetas `slots` y particiones originales.
- Entrena una cabeza multietiqueta de regresión logística sigmoide sobre características dispersas de n-gramas de caracteres.
- Usa solo `train` para ajustar parámetros; informa validación y test por separado.
- Equilibra positivos y negativos por tipo de slot mediante muestreo determinista.
- Publica métricas micro-F1 y macro-F1, resultados por tipo de slot, locale y idioma base.
- Informa explícitamente los tipos de slot que aparecen en validation/test pero no en train; estos no se cuentan como clases aprendidas.
- Guarda pesos, métricas y hash en staging privado ignorado por Git.

**Alcance exacto:** detecta presencia de un tipo de slot en una frase. No localiza el valor textual, no extrae spans y no equivale a extracción de entidades/eventos de una narración. La salida es una cabeza auxiliar separada, no una sustitución de la cabeza de intención.

Pruebas añadidas en `tests/massive-slot-presence-head.test.mjs`: normalización/validación de etiquetas, métricas binarias y umbral de inferencia. El ejecutor de suites del proyecto descubre automáticamente los archivos `.test.mjs` no retirados.

**Pendiente de evidencia:** la nueva cabeza aún no se ha ejecutado sobre el JSONL privado en un workflow. No declarar métricas, modelo entrenado ni mejora hasta ejecutar el comando con el artefacto privado disponible y guardar un informe agregado verificable.

## 3. Cobertura externa combinada y brechas

El snapshot `reports/data30-external-corpus-union-coverage-2026-12-08.json` muestra presencia de al menos una fuente externa en los 30 idiomas base, pero no cobertura equivalente de entrenamiento:

- MASSIVE: 28 idiomas base, 29 locales y clasificación de intención.
- Tatoeba CC0: 86.954 registros en 20 idiomas base. Perfiles provisionales de identificación lingüística entrenados para `bn`, `en`, `fr`, `ru` y `uk`; 15 idiomas con volumen bajo y 10 ausentes en ese export.
- Unión de presencia documental: 30/30 idiomas base. No demuestra volumen suficiente, entrenamiento en la misma tarea, 97 variantes exactas ni competencia lingüística.
- Checo (`cs`): solo presencia de bajo volumen en Tatoeba; no tiene supervisión MASSIVE.
- Ucraniano (`uk`): perfil provisional de identificación lingüística Tatoeba, pero sin supervisión MASSIVE de intención.

## 4. Common Voice v27.0 y autenticación

Mozilla documenta que desde Common Voice 23.0 los datasets se descargan exclusivamente desde Mozilla Data Collective. El catálogo público v27.0 muestra recursos CC0, pero la API de descarga del importador existente requiere `MDC_API_KEY`. El registro del proyecto contiene 33 locales objetivo publicados; eso es evidencia de catálogo, no de descarga o importación.

- No introducir claves, tokens ni credenciales en el repositorio.
- No eludir el control de acceso ni los términos de Mozilla.
- La ruta de adquisición sin credenciales solo se implementará si Mozilla ofrece un enlace público oficial compatible.
- Priorizar en paralelo las fuentes ya admitidas sin credenciales, especialmente Wikisource con revisión individual de obra, edición, jurisdicción, transcripción y tag exacto.

Referencias: [documentación oficial de datasets](https://common-voice.github.io/common-voice-docs/en/datasets/) y [catálogo Mozilla Data Collective](https://commonvoice.mozilla.org/es/datasets).

## 5. Derechos, privacidad y separación de datos

- MASSIVE CC BY 4.0: conservar atribución, versión, checksum y licencia.
- Tatoeba: importar exclusivamente el export CC0 admitido y mantener sus límites de uso.
- Wikisource: verificar por obra/edición/jurisdicción; la licencia de la transcripción debe revisarse por separado.
- No mezclar corpus externos con escritos humanos originales, escritos sintéticos o derivados.
- No publicar texto bruto, IDs de trabajadores, juicios individuales ni datos personales.
- Los informes públicos conservan metadatos y métricas agregadas; texto y artefactos privados permanecen fuera de Git.

## 6. Próximos pasos de ejecución

1. Ejecutar la suite de Área 2, corregir fallos y confirmar CI para la nueva cabeza de slots.
2. Ejecutar la nueva cabeza de presencia de slots en staging privado MASSIVE; registrar checksum, clases, métricas por locale/base y soporte no observado.
3. Añadir una cabeza de extracción de spans solo después de verificar alineación entre `annotatedUtterance`, `slots` y offsets Unicode; no presentar presencia de slot como extracción de valor.
4. Ampliar adquisición CC0/dominio público verificable para `cs` y `uk` y para los otros idiomas de bajo volumen; utilizar Wikisource con manifiestos exactos y continuar con fuentes independientes.
5. Desarrollar y evaluar tareas narrativas separadas: entidades/personajes, eventos, referencias, relaciones temporales y causales, con documentos completos y particiones por obra para evitar fuga entre train/validation/test.
6. Mantener auditoría por cada uno de los 97 tags. Un tag registrado no cuenta como cubierto sin documentos y pruebas con procedencia exacta.

## 7. Referencias de ejecución

- [Workflow MASSIVE 1.1 #48055246953](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055246953)
- [Registro de fuentes externas](../data/external-training-sources/registry.json)
- [Autorización DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md)
- [Auditoría de unión de corpus externos](../scripts/audit-external-corpus-union-coverage.mjs)
