# DATA-67 — tercer diálogo original en los 97 tags

**Fecha:** 2026-12-02  
**Área propietaria:** 2/  
**Paquete:** 0.32.0  
**Prioridad:** P0 — producción y adquisición original de datos

## Objetivo

Añadir una tercera muestra dialogal independiente para cada tag de los 30 idiomas base y 67 variantes regionales. Cada escena contiene cuatro intervenciones breves y fue compuesta directamente en su idioma/variante declarada, sin traducir una escena base ni usar material de terceros.

## Contenido incorporado

- 30 diálogos base con género `original-dialogue-3`.
- 67 diálogos regionales con género `original-variant-dialogue-3`.
- 97 textos únicos, uno por tag; cada texto tiene cuatro líneas de diálogo.
- Nombres, objetos y situaciones variados; las escenas se redactaron en el sistema de escritura y dirección del tag correspondiente.
- IDs de documento y source IDs independientes.

El corpus total pasa a 970 registros: 300 documentos base y 670 regionales, diez por tag. La distribución por tag es de dos narraciones cortas, dos descripciones, tres diálogos, dos cartas y una narración larga de tres párrafos. Familia literaria: 679. Familia dialogal: 291.

## Ejecución técnica

Se incorpora el quinto shard JSONL `data/original-written-corpus-30/written-corpus-30-data67.jsonl`. El preparador carga los cinco shards, exige diez escritos por tag y calcula `dialogueStructure`: 291 diálogos, tres por cada uno de los 97 tags. Las 970 entradas pasan por `acquireSourceText`.

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 run test
```

## Procedencia y límites

Todo el contenido DATA-67 es original asistido por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. Las escenas regionales son borradores propios; no certifican naturalidad dialectal, competencia de hablante nativo ni corpus gold. DATA-67 no eleva RUNTIME-30, G-DATA-30 ni G-EXTRACT-30. La interpretación continúa bloqueada. No se modificó ninguna ruta fuera de `2/`.

## Pruebas añadidas o ampliadas

- Cobertura de diez documentos para 30/30 tags base y 67/67 regionales.
- Unicidad de 970 document IDs, source IDs y textos.
- Tercer diálogo original en 97/97 tags, con familia y género base/regional verificados.
- Cuatro líneas por muestra y métrica `dialogueStructure` de 291 documentos, tres por tag.
- Lectura de cinco shards en pruebas de corpus, adquisición y regresiones de límites/presupuestos.

## Resultado de CI

**Pendiente** al crear esta ficha. Se anotarán solamente los resultados confirmados por GitHub Actions para el HEAD que incluye los cinco shards, el preparador y las pruebas.


## CI DATA-67 — resultado confirmado

Run [46839462706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839462706), commit `7874f639cbb26a6f4b18bee65bdce54ac9badef4`: typecheck/build, suite de pruebas y auditoría QA 30/97 de Carpeta 2 en success. La suite integrada confirmó 970 documentos completos, cobertura 30/30 idiomas y 97/97 tags, 291 diálogos (tres por tag) y cero discrepancias de escritura o dirección. El workflow general quedó en failure por el build independiente de Carpeta 3; sus pruebas y la integración 2→3 se omitieron.

El resultado valida la adquisición asistida por IA del proyecto; no equivale a corpus humano, certificación dialectal ni datos gold. G-DATA-30 y G-EXTRACT-30 permanecen sin cambios y la interpretación continúa bloqueada.
