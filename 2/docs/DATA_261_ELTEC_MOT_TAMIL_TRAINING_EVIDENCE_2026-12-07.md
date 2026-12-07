# DATA-261 — evidencia de adquisición y entrenamiento ELTeC-rom + MOT v1.11 + Tamil CC0

**Fecha:** 2026-12-07  
**Área:** DATA-30, carpeta 2  
**Workflow:** [#47790425926](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47790425926)  
**Job de adquisición/entrenamiento:** `Acquire Romanian, eight MOT languages and Tamil CC0; train a multilingual generation-only pilot` — success  
**Artefacto:** ID `16050523215`, SHA-256 ZIP `4fc1a9b9677d4b13f8a09c79dc6a9d3f3dbebde8abf1c480017ba89a14257e7d`

## Adquisición verificada

- **ELTeC-rom:** release/revisión fijada al commit `418e9a9e92ade7656e191e71ccd99abf44e4763d`; 100 entradas de metadatos, 88 elegibles por año, 88 descargadas y aceptadas, 0 en cuarentena. Selección: 2.000 train, 500 dev, 500 test.
- **MOT v1.11:** ocho idiomas `el, fa, id, ko, th, tr, ur, vi`; 1.172.295 documentos leídos, 815.866 usados; selección por idioma de 2.000 train, 500 dev, 500 test.
- **Tamil / Mozhi / IndicCorpV2:** revisión fijada a `a800e57`; 63 shards encontrados, 546.966 filas leídas, 33.201 rechazadas por derechos y 294.651 documentos elegibles; selección de 2.000 train, 500 dev, 500 test. El filtro de procedencia se restringe a `hf:ai4bharat/IndicCorpV2` con licencia upstream CC0; la licencia CC BY-SA del wrapper no se toma como autorización del texto.
- Total de etiquetas base observadas en el checkpoint: 10 (ro + 8 MOT + ta), 0 etiquetas regionales observadas.
- Se seleccionaron 20.000 ejemplos de entrenamiento, 5.000 dev y 5.000 test.

## Entrenamiento real

- Motor `DATA30-SHARED-MULTITASK-NEURAL-ENGINE` versión `0.3.0-dual-classification-heads-experimental`.
- Tarea activa única: `generation`; supervisión: continuación débil derivada automáticamente de los textos.
- 8 épocas, 20.000 actualizaciones por época: 160.000 actualizaciones en total.
- Loss de entrenamiento: 3,570424 en época 1 → 3,217297 en época 8.
- Dev: loss 5,256679, token accuracy 43,2777%, exact match 0%.
- Test: loss 5,214788, token accuracy 43,5932%, exact match 0%.
- Evaluación teacher-forced, no generación libre; etiquetas débiles no equivalen a gold humano. No acredita comprensión narrativa ni competencia lingüística.

## Corrección de diagnóstico

El resumen de la ejecución mostró `motSource.status = acquisition-not-completed` pese a que el manifiesto registra 1.172.295 documentos leídos, 815.866 usados y datos MOT en el checkpoint. La causa era que el resumen consultaba `mot.status`, campo ausente del manifiesto. Se corrige para derivar el estado de `documentsUsed` y los errores explícitos. La corrección no cambia el corpus ni la selección; evita un falso estado negativo en ejecuciones futuras.

Nota: el workflow general #47790425926 seguía ejecutando su job separado de clásicos multilingües cuando se inspeccionó este artefacto; el job de ELTeC/MOT/Tamil terminó success y publicó el artefacto citado.

## Próximos pasos

1. Verificar en la siguiente ejecución que MOT informa `acquired` y que el resumen coincide con el manifiesto.
2. Investigar la baja token accuracy y exact match cero; mejorar objetivo/decodificación antes de aumentar épocas.
3. Mantener la cobertura limitada a 10 idiomas base y 0 variantes regionales observadas; no extrapolar al objetivo 30/97.
4. Incorporar datos supervisados reales por tarea; la continuación débil no sustituye morfología, sintaxis, semántica ni comprensión experta.
