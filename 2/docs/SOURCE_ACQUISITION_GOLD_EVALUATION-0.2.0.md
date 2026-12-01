# Evaluador propio de adquisición gold 0.2.0

La versión 0.2.0 mide la familia adicional numeric-sequence además de unicode-scalar, script-run, grapheme, line, paragraph, sentence-candidate, line-break, blank-line, whitespace-gap, text-unit, quote-span, quote-open y quote-delimiter: 14 familias en total.

La etiqueta exacta de numeric-sequence es la lista de digitSystems separada por +, en orden de aparición. Coincide solo si documento, familia, etiqueta, inicio y final UTF-16 son idénticos; excerpt debe ser el slice literal del snapshot.

Se conserva el contrato de corpus propio/encargado con derechos, procedencia, partición test, mínimos de corpus, tag BCP 47, hash/recurso auditado por Área 1, dos revisores por variante, adjudicación y matriz exhaustiva documento test × familia. Las métricas TP/FP/FN, precisión/recobrado/F1 se mantienen por variante y familia; no se promedian entre idiomas. maxNumericCandidates puede marcar parcial una familia.

DATA-09 no interpreta fechas, horas, importes, medidas, edades ni identificadores; solo cubre ocho bloques decimales explícitos. No hay corpus auténtico incorporado ni métricas reales ejecutadas. Los nuevos tests son sintéticos. G-DATA-30 y G-EXTRACT-30 permanecen 0/30; la fase de interpretación continúa BLOQUEADA.
