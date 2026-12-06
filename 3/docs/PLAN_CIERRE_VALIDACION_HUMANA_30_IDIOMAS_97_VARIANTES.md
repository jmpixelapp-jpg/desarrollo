# Plan de cierre de validación humana — COMPRENSIÓN-30

**Versión:** 1.0.0  
**Corte:** 2026-12-04  
**Estado:** protocolo operativo preparado; ejecución humana pendiente  
**Ámbito:** 30 idiomas base / 97 variantes objetivo

> **Alcance de este plan:** recepción y validación humana de originales propios o contribuciones humanas nuevas para la aceptación gold. No es una prohibición de corpus externos: su uso separado como datos de desarrollo, entrenamiento, calibración, regresión o evaluación se rige por `PROJECT_PERMISSIONS.md` (sección de COMPRENSIÓN-30) y `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. Los datos externos no se cuentan como aportes humanos propios ni gold independiente.

## 1. Decisión de cierre

La integración técnica está implementada y el workflow transversal más reciente terminó en `success` para el commit `a7b84b169c54e9e1b135aea7010749530bc2115a`. Esto no equivale a aceptación lingüística.

La aceptación de COMPRENSIÓN-30 permanece **BLOQUEADA POR EVIDENCIA HUMANA** hasta disponer de textos originales con permiso documentado, revisión nativa por variante, anotación doble independiente y adjudicación. No se rebaja este requisito para declarar una entrega completa.

## 2. Alcance y unidades de trabajo

| Unidad | Objetivo | Regla de conteo |
|---|---:|---|
| Idiomas base | 30 | Un idioma solo se acepta si todas sus puertas obligatorias pasan |
| Variantes objetivo | 97 | Cada variante se evalúa separadamente; no hereda aprobación del idioma base |
| Espacios de revisión independiente | 194 | Dos revisiones ciegas por variante; son asignaciones de revisión, no personas ni respuestas |
| Adjudicaciones | 97 | Una resolución por variante cuando existan desacuerdos o decisiones gold |
| Paquetes humanos aceptados | 0 hasta evidencia | No contar prompts, borradores sintéticos ni fixtures como aportes humanos |

Los 30 prompts originales existentes son instrumentos de elicitación pendientes de revisión. No cubren por sí solos las 97 variantes ni constituyen respuestas humanas.

### Mínimo estructural por variante (alineado con el registro operativo vigente)

El registro `3/docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md` establece, para **cada una** de las 97 variantes: al menos 3 documentos originales distintos, 3 fuentes independientes, 2 titulares/creadores, 2 géneros y representación en las particiones development, validation y test. Por tanto, el mínimo agregado es 291 documentos originales y 291 relaciones documento/fuente independientes distribuidas por variante; no se puede completar una variante con excedentes de otra. Los dos creadores son un mínimo por variante, no necesariamente 194 personas únicas en todo el proyecto. La revisión lingüística y la adjudicación se registran separadamente de la autoría.

El estado publicado en el catálogo operativo al corte es **0/97 variantes READY_OFFLINE**. La existencia de recursos propios o fixtures técnicos no modifica ese estado sin pasar el flujo de derechos, privacidad, revisión e integridad.

## 3. Política de contenido y derechos (bloqueante)

Aplicar `PROJECT_PERMISSIONS.md` (sección específica de COMPRENSIÓN-30) y `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. `AGENTS.md` regula RUNTIME-30 (Área 1) y no se extrapola como política de Área 3:

- Corpus externos: su uso como datos de desarrollo, entrenamiento, calibración y evaluación de componentes propios está autorizado por el propietario conforme a la política específica de COMPRENSIÓN-30 y sujeto a derechos/licencias por fuente. No se deben confundir estos datos con originales propios ni con gold humano independiente.
- Una etiqueta CC0/dominio público no sustituye la verificación de titularidad, alcance, privacidad, procedencia y condiciones de la fuente. El uso de corpus externos como datos está autorizado para Área 3 cuando la revisión individual documente que la licencia y los términos cubren la finalidad prevista; no confundirlos con corpus propio ni gold humano.
- Los 29 archivos históricos de `3/corpus/human/` permanecen en cuarentena: no abrir, procesar, auditar ni reutilizar sus resultados.
- Admitir únicamente textos originales del proyecto o contribuciones nuevas aportadas directamente por sus autores/titulares con autorización específica, verificable y compatible con el uso previsto.
- Mantener consentimientos e identidades fuera de Git. El repositorio solo recibe identificadores seudónimos y metadatos no sensibles necesarios.
- No usar modelos, traducciones automáticas o generación automática para simular respuestas humanas.

Si falta prueba de autoría, permiso, alcance, variante o procedencia, el registro queda bloqueado y no se procesa.

## 4. Flujo por variante

1. **Definir la variante:** código locale, región/registro previsto y fenómenos que se van a evaluar. No inferir dialecto a partir del país o del idioma base.
2. **Revisar el instrumento:** un revisor competente en la variante evalúa naturalidad, claridad, sesgo, sensibilidad cultural y adecuación del prompt. Versionar cualquier cambio.
3. **Convocar participantes:** participación voluntaria; explicar finalidad, retención, acceso, derechos y usos. No recopilar atributos sensibles ni datos personales innecesarios.
4. **Recibir original:** respuesta escrita directamente por el participante en la variante declarada, sin traducción, copia ni asistencia generativa. Registrar procedencia y permiso en el sistema privado.
5. **Admitir en staging:** validar UTF-8 estricto, integridad, hashes, offsets, duplicados, privacidad, permiso y metadatos. El original queda inmutable.
6. **Anotación ciega A/B:** dos anotadores distintos, competentes en la variante exacta, anotan independientemente sin ver la salida del motor ni la anotación del otro.
7. **Adjudicar:** tercer revisor competente resuelve desacuerdos; conservar ambas anotaciones y la decisión. Si la evidencia no permite resolver, marcar incertidumbre y abstenerse.
8. **Evaluar motor:** ejecutar sobre el snapshot autorizado e inmutable; medir por fenómeno y variante, no solo agregado por idioma.
9. **Publicar estado:** actualizar el registro con referencias a artefactos internos, versiones, métricas, errores y limitaciones. No publicar texto fuente ni datos personales.

## 5. Etiquetas y evidencia

Cada anotación debe usar el esquema vigente y distinguir como mínimo:

- `confirmed`: respaldado explícitamente por spans del original.
- `candidate`: hipótesis plausible que requiere evidencia adicional.
- `ambiguous`: más de una interpretación sustentable.
- `insufficient_evidence`: el texto no permite decidir.
- `rejected`: hipótesis contradicha por la evidencia.

Registrar spans UTF-16 sobre el snapshot exacto, inicio inclusivo y fin exclusivo; el extracto debe coincidir byte/lógicamente con el original decodificado. No normalizar ni corregir el original. Preservar ZWJ, ZWNJ y demás controles que puedan ser ortográficamente significativos.

Fenómenos mínimos: segmentación y límites; negación/modalidad; menciones y correferencia; sujetos omitidos; atribución de diálogo; eventos y participantes; temporalidad; causalidad explícita frente a mera sucesión; cambios de estado; contradicciones y continuidad.

## 6. Puertas de aceptación por variante

Una variante solo puede pasar a `accepted` cuando todas las puertas siguientes estén documentadas:

- [ ] Prompt/instrumento revisado por hablante competente de esa variante.
- [ ] Originales propios suficientes según el criterio de cobertura vigente, con autoría y permisos comprobados.
- [ ] Integridad, snapshot, hash, offsets y metadatos verificados.
- [ ] Dos anotaciones independientes completas y ciegas.
- [ ] Adjudicación completa; incertidumbres conservadas, no forzadas.
- [ ] Separación por obra/autor entre desarrollo, validación y test; sin fuga entre particiones.
- [ ] Métricas por fenómeno calculadas contra gold adjudicado y con denominadores explícitos.
- [ ] Errores, límites, sesgos y abstenciones revisados.
- [ ] Aprobación registrada por responsable de idioma/variante.

No inventar umbrales retrospectivamente. Los umbrales cuantitativos deben aprobarse y versionarse antes de abrir el conjunto de test. Un resultado agregado no puede ocultar el fallo de una variante.

## 7. Tablero de estado inicial

| Frente | Estado al corte | Próxima acción verificable |
|---|---|---|
| Integración técnica | PASS en CI transversal | Conservar SHA y ejecución como evidencia técnica |
| 30 prompts originales | Preparados; revisión pendiente | Revisión lingüística humana antes de convocatoria |
| 97 variantes | Sin aceptación lingüística demostrada | Crear un expediente independiente por variante |
| Revisiones ciegas | 0/194 espacios completados acreditados | Asignar dos revisores por variante |
| Adjudicaciones | 0/97 acreditadas | Asignar adjudicador por variante |
| Corpus humano activo | 0 paquetes aceptados acreditados | Recibir contribuciones originales con permiso |
| Gold independiente | 0 conjuntos aceptados acreditados | Completar doble anotación y adjudicación |
| Métricas nativas por variante | Pendientes | Ejecutar evaluación solo tras cerrar gold |
| Recursos externos | Datos autorizados para entrenamiento/evaluación según licencia | No sustituir originales propios ni gold humano independiente |

Los ceros describen la evidencia acreditada en el repositorio al corte; no afirman que no existan hablantes en el mundo ni sustituyen una convocatoria.

## 8. Registro mínimo por variante

Crear un expediente separado con estos campos:

```json
{
  "schemaVersion": "comprehension-30-human-validation-1.0.0",
  "language": "BCP-47 language tag",
  "variant": "BCP-47 locale tag",
  "status": "blocked-no-human-evidence",
  "promptVersion": null,
  "promptReviewer": null,
  "contributionIds": [],
  "rightsVerified": false,
  "integrityVerified": false,
  "blindReviewA": null,
  "blindReviewB": null,
  "adjudication": null,
  "partitions": {
    "development": [],
    "validation": [],
    "test": []
  },
  "metrics": null,
  "thresholdVersion": null,
  "limitations": [],
  "updatedAt": "YYYY-MM-DD"
}
```

No guardar nombres, correos, firmas, documentos de consentimiento ni texto fuente en este expediente público. Los campos nulos/arrays vacíos no deben convertirse en aprobaciones implícitas.

## 9. Orden de ejecución para cerrar más rápido sin degradar calidad

**Carril A — cobertura:** preparar 97 expedientes y asignaciones; priorizar primero las variantes de mayor riesgo lingüístico, manteniendo visibles las restantes como pendientes.

**Carril B — instrumentos:** revisión independiente de los 30 prompts base y creación de prompts específicos donde una variante requiera elicitación distinta. No traducir mecánicamente ni inferir equivalencia regional.

**Carril C — recepción y derechos:** convocatoria y recepción privada de textos originales; verificación de permisos antes de cualquier procesamiento.

**Carril D — anotación:** preparar lotes ciegos, dos anotadores por variante y cola de adjudicación. No revelar predicciones del motor antes de cerrar anotación inicial.

**Carril E — ingeniería:** mantener CI, analizadores, importadores y reportes; probarlos exclusivamente con fixtures propios/sintéticos. Corregir fallos técnicos en paralelo sin cambiar el estado de aceptación humana.

**Carril F — auditoría y entrega:** consolidar métricas por variante, informe de limitaciones, matriz de aceptación y trazabilidad de cada gate.

## 10. Criterio honesto de entrega

La entrega técnica puede declararse integrada y reproducible con CI verde. La entrega lingüística final de 30 idiomas/97 variantes solo puede declararse cuando cada variante haya superado sus puertas. Si el plazo termina antes de recibir participación humana suficiente, entregar como **integración técnica completada; validación lingüística humana pendiente**, no como comprensión multilingüe finalizada.

## 11. Referencias internas

- `PROJECT_PERMISSIONS.md` — política vigente de consulta externa solo como referencia.
- `3/ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md` — límites de aceptación.
- `3/data/human-elicitation-prompts-30/README.md` — prompts originales y sus límites.
- `3/corpus/human/GUIA_ANOTACION_VALIDACION.md` — protocolo de anotación y gold.
- `3/scripts/multilingual-corpus-readiness-report.mjs` — auditoría de admisión estructural.
- `3/scripts/multilingual-human-response-audit.mjs` — auditoría de respuestas humanas.
