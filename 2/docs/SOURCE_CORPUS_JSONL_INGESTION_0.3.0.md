# DATA-42 — ingesta JSONL con conteo eojeol 0.3.0

**Módulo:** `src/source-corpus-jsonl-ingestion.ts`

La ingesta de recursos propios incluye `eojeol-candidate` en cada recibo de documento y en los totales por variante. La familia se calcula sobre el resultado del observador de superficie; no se copia de un manifiesto ni se deriva de un campo declarado por el archivo.

El agotamiento del presupuesto de unidades propaga la parcialidad a `eojeol-candidate` además de `text-unit`. Los recibos no devuelven cuerpos de documentos ni alteran el JSONL de origen.

La incorporación de un contador no autentica atestaciones, no aprueba recursos pendientes y no transforma fixtures en corpus humano. La revisión de origen y la adjudicación independiente siguen siendo obligatorias.
