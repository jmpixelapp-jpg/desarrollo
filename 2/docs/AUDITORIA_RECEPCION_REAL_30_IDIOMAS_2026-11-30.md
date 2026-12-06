> **ACLARACIÓN DE ESTADO — 2026-12-06:** esta auditoría es una fotografía histórica de la recepción de datos al 2026-11-30. Las referencias a `pending-native-speaker-review` no establecen un gate humano vigente: la evaluación lingüística se realiza mediante DATA-189 por IA. Las cifras de autoría humana, recepción y cobertura reportadas en esa fecha se conservan como hechos históricos y no se actualizan retroactivamente.

# Auditoría de recepción de datos reales — 30 idiomas / 97 variantes

**Fecha de corte:** 2026-11-30 (hora local del proyecto)  
**Área:** 2 — continuación P0 de adquisición  
**Rama consultada:** `main`  
**Alcance:** 30 manifiestos de Área 1, registro maestro propio y tableros operativos de Área 3.  
**Estado:** auditoría documental remota; no se tuvo acceso a archivos locales privados de creadores.

## Resultado de manifiestos de Área 1

Se leyeron los 30 archivos `1/data/own-language-packs/packages/{code}/manifest.json`. En todos los casos:
- `packageVersion = 0.0.0`;
- `resources = []`;
- no hay recurso original declarado dentro del manifiesto.

| Código | Idioma | Tags objetivo declarados | Recursos en manifiesto |
|---|---|---:|---:|
| en | Inglés | 5 | 0 |
| zh | Chino mandarín | 9 | 0 |
| es | Español | 5 | 0 |
| fr | Francés | 4 | 0 |
| de | Alemán | 4 | 0 |
| ru | Ruso | 3 | 0 |
| ja | Japonés | 2 | 0 |
| pt | Portugués | 3 | 0 |
| it | Italiano | 3 | 0 |
| ar | Árabe | 5 | 0 |
| ko | Coreano | 3 | 0 |
| nl | Neerlandés | 3 | 0 |
| hi | Hindi | 2 | 0 |
| bn | Bengalí | 3 | 0 |
| ur | Urdu | 3 | 0 |
| tr | Turco | 2 | 0 |
| pl | Polaco | 2 | 0 |
| sv | Sueco | 3 | 0 |
| fa | Persa | 3 | 0 |
| id | Indonesio | 2 | 0 |
| vi | Vietnamita | 2 | 0 |
| el | Griego | 3 | 0 |
| he | Hebreo | 2 | 0 |
| uk | Ucraniano | 2 | 0 |
| ro | Rumano | 3 | 0 |
| cs | Checo | 2 | 0 |
| th | Tailandés | 2 | 0 |
| da | Danés | 2 | 0 |
| no | Noruego | 6 | 0 |
| ta | Tamil | 4 | 0 |
| **Total** | **30 idiomas** | **97 tags** | **0** |

El registro `1/data/own-language-packs/registry.json` continúa en `tracking-only`. Su README describe las 30 fichas/manifiestos como plantillas vacías, no paquetes con datos adquiridos.

## Verificación operativa de Área 3

El registro `3/docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md` indica:
- 30 briefs preparados, pero no significa que se hayan enviado;
- creadores: no localizados;
- encargos/derechos: no iniciados;
- originales recibidos: 0;
- recursos: 0;
- paquetes READY_OFFLINE: 0.

El registro por variante `3/docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md` declara 97 tags objetivo y estado inicial `NOT_REQUESTED`; 0 creadores identificados, 0 encargos acreditados, 0 originales recibidos y 0 variantes READY_OFFLINE. El brief de encargo declara que está preparado pero no enviado. También prohíbe contabilizar traducciones automáticas, obras de terceros copiadas o textos sintéticos presentados como humanos.

## Conclusión de puertas

| Control | Estado observado |
|---|---:|
| Manifiestos revisados | 30/30 |
| Manifiestos con recursos | 0/30 |
| Recursos originales declarados | 0 |
| Variantes objetivo | 97 |
| Variantes con original aceptado | 0/97 |
| G-DATA-30 | 0/30 |
| G-EXTRACT-30 integral validado | 0/30 |
| Interpretación | BLOQUEADA |

La lectura de GitHub no verifica archivos que pudieran existir en discos o expedientes privados fuera del repositorio. Por eso, esta auditoría afirma únicamente lo que muestran los manifiestos/tableros consultados; no afirma que ningún autor privado tenga un archivo no declarado.

## Dependencia humana que no puede suplirse con código

Para continuar la adquisición real debe ocurrir, por cada variante objetivo, una creación/encargo humano original, cesión expresa de derechos, revisión de privacidad, recepción privada del archivo, staging por Área 1, hash del original, revisión lingüística independiente y, posteriormente, anotación gold/adjudicación. No se deben inventar nombres, contratos, hashes, firmas, corpus ni estados.

El punto de entrada técnico documentado por Área 1 es `npm --prefix 1 run stage:own-data -- --help`; la auditoría de archivos y hashes se realiza con `npm --prefix 1 run audit:own-data`. El material privado no debe subirse a GitHub público.

## Próxima operación dentro de Área 2

Usar `observeSourceAcquisitionBatch` con:
1. los 97 `targetVariantTags` tomados de los manifiestos vigentes de Área 1;
2. snapshots canónicos de documentos realmente recibidos;
3. referencias reales de derechos/privacidad/originalidad/autoría humana/revisión del expediente privado, nunca placeholders;
4. hashes del original verificados por Área 1 y hash/byteLength del texto canónico verificados por Área 2.

El lote devuelve 30 idiomas y cada variante objetivo, incluidas las filas `not-received`. Los mínimos estructurales no sustituyen la anotación gold ni la evaluación; G-EXTRACT-30 seguirá cerrada hasta que las métricas y revisiones por variante lo demuestren.


## Corrección de auditoría — semilla léxica LNG-011B.5 / DATA-12 (2026-11-30)

La auditoría original describía el estado anterior a la publicación de la semilla; queda sustituida como descripción del HEAD actual. Área 1 incorporó después 30 recursos `lexicon`, uno por idioma base. Área 2 comprobó remotamente 30 archivos JSONL con 16 filas cada uno: **480 borradores léxicos**. Todas las filas declaran `project-original-ai-assisted-draft` y `pending-native-speaker-review`; los 30 manifiestos conservan revisión `pending`.

Cobertura actual: 30/30 idiomas base, 30/97 variantes y 30/1.358 pares familia × variante; solo 1/14 familias. No es corpus de escritura humana ni gold. G-DATA-30 y G-EXTRACT-30 siguen bloqueadas; interpretación BLOQUEADA.

DATA-12 en Área 2 realiza validación estructural de estos archivos y mantiene los datos separados del corpus. La validación no sustituye la revisión lingüística humana ni certifica los lemas.
