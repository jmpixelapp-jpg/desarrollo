# DATA-153 — adquisición Tatoeba CC0 y perfil auxiliar provisional

> **ACLARACIÓN DE POLÍTICA VIGENTE — 2026-12-06:** esta ficha conserva resultados y decisiones históricas de una ejecución anterior. La prohibición reference-only de 2026-12-03 quedó sustituida para DATA-30 por DATA-159 y PROJECT_PERMISSIONS.md: ahora se pueden adquirir/utilizar corpus externos para desarrollo y entrenamiento cuando la licencia, los términos, la privacidad y los derechos de cada recurso y release cubran la operación concreta. Esta nota no aprueba automáticamente reutilizar el archivo, perfil o artefacto histórico: verificar de nuevo versión, campos, licencia, procedencia, condiciones, retención y permisos; migrar los guards técnicos antes de ejecutar importadores. La allowlist cerrada de RUNTIME-30 no limita DATA-30. Los resultados históricos no equivalen a cobertura 30/97 ni a gold.


> **ACLARACIÓN DE POLÍTICA VIGENTE — 2026-12-06:** esta ficha conserva resultados y decisiones históricas de una ejecución anterior. La prohibición reference-only de 2026-12-03 quedó sustituida para DATA-30 por DATA-159 y PROJECT_PERMISSIONS.md: ahora se pueden adquirir/utilizar corpus externos para desarrollo y entrenamiento cuando la licencia, los términos, la privacidad y los derechos de cada recurso y release cubran la operación concreta. Esta nota no aprueba automáticamente reutilizar el archivo, perfil o artefacto histórico: verificar de nuevo versión, campos, licencia, procedencia, condiciones, retención y permisos; migrar los guards técnicos antes de ejecutar importadores. La allowlist cerrada de RUNTIME-30 no limita DATA-30. Los resultados históricos no equivalen a cobertura 30/97 ni a gold.


**Fecha de ejecución:** 4 de diciembre de 2026 (UTC)  
**Área:** 2 — adquisición externa y entrenamiento auxiliar  
**Versión del conjunto:** `2026-12-03`  
**Workflow:** [#47256618418](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47256618418)  
**Commit de ejecución:** `964189e3190e14a8f3ad44beacd9508094fed7c4`  
**Estado:** adquisición, preparación, evaluación provisional y publicación del artefacto terminadas con éxito.

## Resultado comprobado

Se descargó el export oficial Tatoeba CC0 desde:

`https://downloads.tatoeba.org/exports/sentences_CC0.csv`

| Métrica | Resultado |
|---|---:|
| Bytes del export | 41.873.338 |
| SHA-256 del export | `57c16a549ae0d3edf9f9adb3a2a45adeb8eb1e9c664f7cfcfd68ea17989d1460` |
| Documentos aceptados | 86.952 |
| Documentos rechazados | 475.361 |
| Textos duplicados aceptados | 0 |
| Idiomas base con documentos | 20/30 |
| Tags objetivo del catálogo | 97 |
| Tags representados | 20/97 |
| Documentos con tag regional explícito | 0 |
| Documentos asignados al tag base por fallback | 86.952 |
| Idiomas con perfil entrenado | 5/30 |

Todas las 86.952 entradas aceptadas se registraron como `cc0-1.0`. No se incorporaron audio, identificadores de hablantes ni metadatos demográficos.

## Cobertura real por idioma

| Código | Documentos | Perfil |
|---|---:|---|
| en | 41.514 | Entrenado |
| fr | 14.202 | Entrenado |
| ru | 23.126 | Entrenado |
| bn | 7.151 | Entrenado |
| uk | 393 | Entrenado |
| sv | 208 | Volumen insuficiente |
| hi | 57 | Volumen insuficiente |
| pl | 57 | Volumen insuficiente |
| nl | 50 | Volumen insuficiente |
| de | 46 | Volumen insuficiente |
| es | 37 | Volumen insuficiente |
| da | 34 | Volumen insuficiente |
| he | 27 | Volumen insuficiente |
| it | 19 | Volumen insuficiente |
| pt | 17 | Volumen insuficiente |
| no | 5 | Volumen insuficiente |
| cs | 4 | Volumen insuficiente |
| ar | 2 | Volumen insuficiente |
| ja | 2 | Volumen insuficiente |
| zh | 1 | Volumen insuficiente |

No hubo documentos admitidos para los otros diez idiomas base del catálogo. El resumen del ejecutor lista como idiomas de bajo volumen `ar, cs, da, de, es, he, hi, it, ja, nl, no, pl, pt, sv, zh`. Para todos ellos el modelo declara `insufficient-training-profile`; no se inventan modelos ni se extrapolan perfiles desde otras lenguas.

Los 77 tags no representados incluyen idiomas base ausentes y todas las variantes regionales. La importación no asigna una variante regional a partir de una etiqueta base: `explicitLanguageTagDocuments=0` y `explicitRegionalVariantDocuments=0`.

## Perfil y evaluación provisional

El perfil generado es `character-ngram-frequency-profile` (frecuencias de n-gramas de caracteres); no es un modelo neuronal, traductor ni modelo semántico.

La evaluación usa una partición determinista del 10% del mismo export, no un conjunto independiente de gold:

- 8.715 documentos elegibles para holdout y 8.651 puntuados.
- 8.509 aciertos top-1; exactitud global provisional: **98,3586%**.
- Media macro top-1: **98,7847%**.
- Perfiles evaluados: `bn`, `en`, `fr`, `ru`, `uk`.
- Los otros 15 idiomas de bajo volumen no recibieron un perfil puntuable; por tanto, la métrica no representa los 30 idiomas ni las 97 variantes.

Resultados top-1 por perfil evaluado: bengalí 713/713; inglés 4.104/4.107; francés 1.471/1.472; ruso 2.187/2.325; ucraniano 34/34. Estos resultados describen consistencia interna del propio conjunto Tatoeba; **no** demuestran generalización lingüística ni constituyen gold. No se exige revisión nativa humana: cualquier reutilización actual para evaluación DATA-30 requiere una ejecución de evaluación IA separada y trazable conforme a DATA-189. La matriz de confusión registra especialmente confusiones ruso/ucraniano.

## Rechazos y privacidad

Los 475.361 rechazos se explican por:

- 475.350 registros fuera del catálogo de 30 idiomas.
- 7 registros con posible correo/teléfono.
- 4 registros vacíos o demasiado cortos.

No se admitieron duplicados. El informe no conserva ni publica texto fuente, IDs documentales ni hashes individuales de las frases. El artefacto contiene únicamente dos archivos: el informe agregado y `character-ngram-profiles.json`; el export y el JSONL preparado permanecieron en el directorio privado temporal del runner y no fueron publicados.

## Artefacto y retención

- Artefacto: `tatoeba-cc0-auxiliary-model-and-report-2026-12-03`.
- ID: `15805571372`.
- ZIP SHA-256: `0a3ec78e9076d9704876236c74b0b28636b3f0e1392f0d7f6bc5ca7727cca533`.
- Tamaño: 606.546 bytes.
- Retención: 90 días; expiración prevista **4 de marzo de 2027**.
- Contenido: `preparation-report.json` y `character-ngram-profiles.json`; no incluye el export ni el corpus JSONL fuente.

Este artefacto proporciona retención temporal del perfil derivado y del informe en GitHub Actions; **no equivale a persistencia local en el PC del propietario** ni convierte el corpus de entrenamiento en una biblioteca propia permanente.

## Separación de producto y gates

El propio resultado registra:

- `gateEffect: "none"`
- `data30InventoryEffect: "none"`
- `productCorpusEffect: "none"`

Tatoeba es corpus externo auxiliar de entrenamiento. No se mezcla con los escritos originales del proyecto, no se incorpora al runtime, no completa G-DATA-30/G-EXTRACT-30, no valida léxicos por variante y no habilita COMPRENSIÓN-30. La descarga CC0 de esta ejecución tampoco sustituye la adquisición Tatoeba anterior de 115.414 registros en 30 idiomas: son ejecuciones y conjuntos separados, con distinta licencia y cobertura.

## Próximos bloqueos verificables

1. Adquirir y auditar fuentes con volumen suficiente para los diez idiomas sin registros aceptados y aumentar los 15 perfiles insuficientes.
2. Incorporar evidencia exacta por variante; el presente lote no tiene documentos regionales explícitos (0/97 tags regional/base según la matriz de tags del resultado).
3. Ejecutar evaluación independiente por idioma, variante, género y familia lingüística; el holdout actual procede del mismo origen.
4. Mantener la revisión humana nativa y los recursos gold como puertas separadas.
5. Para persistencia del propietario, ejecutar adquisición/verificación en el PC y comprobar el resultado localmente; el runner de CI no escribe en el equipo personal.

**Conclusión:** DATA-153 acredita una adquisición real de 86.952 registros CC0 y cinco perfiles estadísticos provisionales, con retención de solo el artefacto derivado durante 90 días. No acredita cobertura operativa, entrenamiento suficiente ni aprobación lingüística de los 30 idiomas.
