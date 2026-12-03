# DATA-111 — generación reproducible de la cola de revisión CJK

## Objetivo

Convertir el reporte completo de mine:cjk-residual-candidates en una cola legible y revisable, unificando las propuestas del canal de n-gramas de límites exactos y el canal de palabras completas ICU por superficie. No se copian rutas del corpus, IDs, hashes ni pasajes originales.

## Ejecución

```bash
npm --prefix 2 run mine:cjk-residual-candidates:with-review-queue
```

La secuencia habitual `npm run mine:cjk-residual-candidates --prefix 2` ahora también construye la cola, para que la ejecución estándar de CI no deje solo el reporte bruto. La secuencia:
1. Construye Área 2 y ejecuta el minero v5 sobre la cohorte integrada.
2. Escribe reports/cjk-residual-ngram-candidates.json.
3. Ejecuta scripts/build-cjk-residual-review-queue.mjs.
4. Escribe reports/cjk-residual-candidate-review-queue.json.

El alias `npm run mine:cjk-residual-candidates:with-review-queue --prefix 2` se conserva por compatibilidad y delega en el comando normal. También se puede ejecutar el generador por separado:

```bash
npm --prefix 2 run build:cjk-residual-review-queue
```

Opciones del CLI:
- --input PATH: reporte completo de entrada; por defecto reports/cjk-residual-ngram-candidates.json.
- --output PATH: destino; por defecto reports/cjk-residual-candidate-review-queue.json.
- --no-write: validar y resumir sin escribir.
- --help: mostrar el uso.

## Reglas de integridad

- Acepta el esquema 1.0.0 del algoritmo v5, con canales de candidatos n-grama e ICU completos.
- Rechaza idiomas faltantes/duplicados, documentos inconsistentes, candidatos duplicados, superficies vacías o con espacios/control, evidencia por debajo de los umbrales, conteos que no coinciden con las listas y una política que permita inserción automática.
- Une por superficie dentro de cada idioma y marca channelOverlap cuando la misma superficie aparece en ambos canales.
- Conserva por canal los documentos y ocurrencias de train y holdout.
- Conserva candidatos de ambos canales como filas independientes de evidencia; no confunde los totales elegibles con candidatos únicos combinados.
- La salida no incluye sourceFiles, rutas de origen, documentId, sourceId, textos fuente ni hashes.
- Todo candidato queda pending-native-linguistic-review; approvedLexiconInsertions es 0. No se modifica ningún léxico.

## Interpretación permitida

La recurrencia en train y holdout solo demuestra que una superficie aparece en documentos separados bajo el segmentador/filtros actuales. No prueba que sea una palabra correcta, una unidad morfológica, una variante adecuada, ni que sea semánticamente pertinente. La revisión debe clasificar cada candidato como palabra, nombre propio, unidad compuesta, fragmento, artefacto o falso positivo antes de cualquier promoción.

El corpus de origen está redactado por el proyecto con asistencia de IA. La cola no es gold ni evidencia de revisión humana. G-DATA-30 y G-EXTRACT-30 permanecen 0/30 y la interpretación de producto sigue bloqueada.


## Incorporación DATA-110

La cohorte de revisión incluye ahora 418 documentos CJK (zh 284, ja 67, th 67). El minero produce 47 candidatos n-grama y 185 candidatos ICU whole-word por canal; son conteos independientes y pueden solaparse. Train/holdout por idioma: zh 234/50, ja 58/9, th 47/20.

En la ejecución CI #47148550607 la cola persistente informó **194 superficies únicas** y **38 coincidencias entre los dos canales**, manteniendo `approvedLexiconInsertions=0`. Los candidatos permanecen `pending-native-linguistic-review`; no se promocionan palabras por mera recurrencia. La adquisición no convierte los escritos asistidos por IA en gold ni acredita revisión dialectal nativa.


### Regresión exacta de la cola — HEAD `400be9ab6705f8ec91c3585e29fdd2076ca20f35`

La suite de Área 2 ahora exige que la cola generada tenga `uniqueCandidatesAcrossLanguages=194`, `crossChannelOverlaps=38`, `approvedLexiconInsertions=0` y que cada candidato permanezca `pending-native-linguistic-review`. CI #47148550607 terminó success; Área 2 1.144/1.144, Área 3 2.303/2.303 e integración 16/16.
