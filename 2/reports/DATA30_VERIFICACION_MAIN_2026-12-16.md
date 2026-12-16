# DATA-30 — verificación de main y entrenamiento propio en CI (2026-12-16)

## Snapshot verificado

- Repositorio: `jmpixelapp-jpg/desarrollo`.
- Rama: `main`.
- HEAD: `1401e8eca718240a966f1fd76ad29bd897d2974b`.
- Último commit: `DATA-30: validate source acquisition outcome receipts (#916)`.
- Alcance del cambio documentado: `2/`; no se hicieron cambios en `1/`, `3/` ni workflows raíz.

## CI del HEAD exacto

Ambos workflows asociados al HEAD terminaron `completed / success`:

- [Cross-area contract integration #49903598254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49903598254).
- [Area 2-3 narrative integration #49903598179](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49903598179).

Los jobs completaron compilación independiente de Área 2, auditorías de corpus y pruebas de integración. En los logs se observa la suite de Área 2 con **3.078 pruebas aprobadas y 0 fallidas**; el workflow transversal también completó las suites de las otras áreas y sus contratos. Los pasos opcionales de adquisición/auditoría que aparecen como `skipped` no se contabilizan como fuentes descargadas.

## Entrenamiento neuronal propio realmente ejecutado

El log del job de integración registra la prueba:

`DATA-30 standalone neural motor trains the owned original corpus across all 30 languages and 97 variants`

Resultado del recibo de ejecución:

| Métrica | Resultado |
|---|---:|
| Documentos propios | 1.940 |
| Train / validation / test | 1.164 / 194 / 582 |
| Muestras MLP consumidas | 1.920 |
| Muestras Transformer consumidas | 1.920 |
| Bits por byte en holdout | 5,5600068632 |
| Perplejidad en holdout | 262,6345119762 |
| Idiomas evaluados | 30/30 |
| Variantes evaluadas | 97/97 |

La ejecución acredita entrenamiento e inferencia del motor propio con el corpus original del proyecto. Los documentos están clasificados como escritos originales asistidos por IA; no son autoría humana ni evaluación gold. Las métricas son una referencia observada y no prueban por sí solas comprensión, fluidez o calidad nativa.

## Integración BPE multifuente y límites de evidencia

En `main` están integrados el intake nativo Wikisource y el entrenador DATA-30 BPE multifuente. Las pruebas herméticas verifican el cableado de Tatoeba CC0/Wikisource, la contabilidad por fuente/locale, la persistencia de recibos y los checkpoints. El commit HEAD también endurece la validación de los estados de recibo de adquisición: una fuente omitida debe conservar una advertencia, una fuente admitida debe aportar documentos y una respuesta IndicCorp malformada no se transforma silenciosamente en fallback.

**No se atribuye a este HEAD un entrenamiento BPE con snapshots públicos frescos.** Los logs consultados no contienen un recibo de ejecución real de ese entrenador con consumo de Tatoeba, Wikisource o IndicCorpV2; las pruebas con fixtures no sustituyen esa evidencia. Tampoco se declara mejora pareada en bits/byte ni finalización DATA-30.

## Siguiente acción con mayor impacto

Ejecutar en un runner con red pública el comando ya integrado:

```bash
npm --prefix 2 run train:wikisource-native
```

Conservar el directorio privado de artefactos fuera del repositorio y exigir en el recibo:
1. muestras positivas por fuente para MLP y Transformer;
2. desglose `samplesByLocaleAndSource` y `samplesBySourceFamily`;
3. cobertura de entrenamiento y evaluación por 30 idiomas / 97 tags;
4. hashes, licencias, versiones y pins de cada fuente;
5. fingerprint held-out propio idéntico al baseline de comparación;
6. checkpoints recuperables y comparación por idioma/variante, incluyendo regresiones.

Si una fuente falla, el runner debe continuar con las demás fuentes admitidas. No se deben publicar textos ni checkpoints privados en Git.

## Estado de aceptación

- CI de `main`: **PASS** para los dos workflows citados.
- Motor neuronal propio entrenado en CI con corpus propio: **VERIFICADO**.
- Evaluación técnica 30/30 idiomas y 97/97 variantes: **VERIFICADA** para esa ejecución.
- Entrenamiento BPE con corpus externos públicos frescos en el HEAD: **PENDIENTE DE RECIBO**.
- Mejora pareada con holdout idéntico: **PENDIENTE**.
- Comprensión semántica, fluidez nativa y preparación de producción: **NO DEMOSTRADAS**.
- DATA-30: **ABIERTO**.
