# DATA-167 — adquisición Tatoeba 30/30 y perfil estadístico verificados

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza copias/descargas, importaciones, procesamiento, pruebas con texto externo, entrenamiento, redistribución ni integración al producto. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Fecha:** 2026-12-03  
**Workflow:** [Area 1 runtime and corpus preparation #47046929049](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47046929049)  
**Commit probado:** `2cc7c1aa541637bf5777df404ce5a1334e758dde`  
**Estado:** `prepared-and-trained`; adquisición, auditoría, manifiesto, lector y perfil completados con las puertas de integridad aprobadas.

## Resultado ejecutivo

| Control | Resultado |
|---|---:|
| Idiomas objetivo | 30 |
| Idiomas con datos | 30/30 |
| Registros adquiridos | **115.414** |
| Errores de adquisición | 0 |
| Registros parciales | 0 |
| Incidencias de auditoría | 0 |
| Registros confirmados por lector streaming | 115.414 |
| Registros realmente usados por el entrenador | 115.414 |
| Licencias registradas | CC BY 2.0 FR y CC0 1.0 |
| Reintentos consumidos | 0 ms de 60.000 ms disponibles |

El límite fue de hasta 4.000 registros por idioma. Veintiocho idiomas llegaron a 4.000; Urdu y Tamil siguen por debajo de ese máximo. La cobertura 30/30 significa que cada idioma aportó al menos un registro en esta captura; no significa aceptación lingüística humana ni calidad equivalente entre idiomas.

## Recuento por idioma

| Código | Idioma | Registros |
|---|---|---:|
| `en` | Inglés | 4.000 |
| `zh` | Chino mandarín | 4.000 |
| `es` | Español | 4.000 |
| `fr` | Francés | 4.000 |
| `de` | Alemán | 4.000 |
| `ru` | Ruso | 4.000 |
| `ja` | Japonés | 4.000 |
| `pt` | Portugués | 4.000 |
| `it` | Italiano | 4.000 |
| `ar` | Árabe | 4.000 |
| `ko` | Coreano | 4.000 |
| `nl` | Neerlandés | 4.000 |
| `hi` | Hindi | 4.000 |
| `bn` | Bengalí | 4.000 |
| `ur` | Urdu | 2.840 |
| `tr` | Turco | 4.000 |
| `pl` | Polaco | 4.000 |
| `sv` | Sueco | 4.000 |
| `fa` | Persa occidental (Farsi) | 4.000 |
| `id` | Indonesio | 4.000 |
| `vi` | Vietnamita | 4.000 |
| `el` | Griego | 4.000 |
| `he` | Hebreo | 4.000 |
| `uk` | Ucraniano | 4.000 |
| `ro` | Rumano | 4.000 |
| `cs` | Checo | 4.000 |
| `th` | Tailandés | 4.000 |
| `da` | Danés | 4.000 |
| `no` | Noruego Bokmål | 4.000 |
| `ta` | Tamil | 574 |
| **Total** | **30 idiomas** | **115.414** |

**Déficit respecto al tope de 4.000:** Urdu, 1.160; Tamil, 3.426. Los otros 28 idiomas alcanzaron el máximo en esta captura.

## Auditoría de contenido y descartes

- Auditoría Tatoeba: `pass`, 0 incidencias, 115.414 registros.
- Adquisición: 30/30 idiomas, 0 errores, 0 archivos parciales.
- Se descartaron por controles de contenido algunos registros candidatos: posibles datos de contacto en ruso (5), japonés (1), árabe (2), coreano (2) y vietnamita (2); árabe también tuvo 2 descartes por whitespace periférico. Estos descartes no se suman al volumen aceptado.
- El filtrado no adjudica revisión lingüística humana ni convierte la muestra en corpus gold.

## Licencias y procedencia

El lector verificó:
- **98.457** registros con licencia `CC BY 2.0 FR`.
- **16.957** registros con licencia `CC0 1.0`.
- Fuente del 100% de los registros: Tatoeba.

La atribución y procedencia CC BY permanecen asociadas a los registros privados. No redistribuir corpus, extractos o perfiles derivados sin revisar los términos y obligaciones de atribución aplicables.

## Manifiesto, lector y hashes

| Artefacto/control | Resultado |
|---|---|
| Manifiesto | `ready`, 30 archivos, 115.414 registros |
| SHA-256 del manifiesto | `60bd376f7c011883937f8e5c84f7ce44f8bf83a242d41e5dd79d2db9692363f3` |
| Lector | `consumed`, 115.414 registros y 30 archivos |
| Bytes verificados por el lector | 128.278.516 |
| SHA-256 del manifiesto observado por el lector | Coincide con el manifiesto: `60bd376f7c011883937f8e5c84f7ce44f8bf83a242d41e5dd79d2db9692363f3` |
| Auditoría descriptiva | `analyzed`, 115.414 registros; texto bruto ni almacenado ni impreso |
| Perfil | `trained`, 30 idiomas, 115.414 registros |
| Tipo de perfil | `hashed-unicode-character-ngram-frequency-profile` |
| SHA-256 del perfil | `b422aeff4aa4212f4036cc50e95ad41f9ba2c5de359666fe5145598bb488aeda` |
| Recalculo independiente del perfil | Coincide exactamente con el SHA-256 declarado |

El perfil no almacena frases originales ni cadenas literales de n-gramas. **No es un LLM ni un modelo neuronal:** `neuralModelTrained=false`. El resultado acredita el entrenamiento del perfil estadístico implementado, no comprensión semántica, traducción o calidad literaria.

## Retención y límite de persistencia

El workflow confirmó expresamente:
- `runnerTemporaryStorageOnly=true`
- `localRootIsRunnerTemp=true`
- `storedInRepository=false`
- `uploadedAsArtifact=false`

Por tanto, esta ejecución es adquisición real, auditada y entrenada en un entorno privado temporal de GitHub Actions. **No deja una copia persistente en el ordenador del propietario.** Para conservar el corpus y el perfil localmente hay que ejecutar el lanzador privado documentado en DATA-153 desde el equipo Windows del proyecto, y después verificar el resultado en la carpeta privada excluida de Git.

## Relación con DATA-155: no sumar dos veces

Esta ejecución y la captura anterior DATA-155 tuvieron el mismo total de 115.414 y la misma distribución por idioma. Sin embargo, son capturas distintas con hashes diferentes. Este resultado no se suma otra vez al total del proyecto: se registra como una nueva captura verificada y pasa a ser la evidencia live más reciente.

- Captura anterior DATA-155: manifiesto `7970fe8d84526664875566ef04a05f992b5426969cf347db6e7f762ffbf6d5dc`; perfil `53bb24c6a215679530422d67c2eb3893dc86800041c9fa4d900135a124bb9138`.
- Captura actual DATA-167: manifiesto `60bd376f7c011883937f8e5c84f7ce44f8bf83a242d41e5dd79d2db9692363f3`; perfil `b422aeff4aa4212f4036cc50e95ad41f9ba2c5de359666fe5145598bb488aeda`.

No se deben sumar ambos conjuntos de snapshots como si fueran 230.828 registros independientes sin deduplicación inter-captura y análisis de licencias.

## Pendientes reales

1. Urdu permanece en 2.840 y Tamil en 574; su déficit de volumen no se resuelve con esta captura.
2. Los TSV oficiales Common Voice Tamil/Urdu todavía no han sido descargados/importados por el propietario; el contador Common Voice real sigue en cero.
3. Los archivos y el perfil de DATA-167 son temporales; falta ejecutar y validar la persistencia local DATA-153.
4. La aceptación lingüística humana y las evaluaciones de calidad por idioma siguen separadas de esta validación técnica.
