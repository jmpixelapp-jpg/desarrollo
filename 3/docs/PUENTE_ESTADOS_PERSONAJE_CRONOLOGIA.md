# Puente de estados de personajes y cronologia

El modulo `narrative-character-state-chronology-bridge` incorpora a cada faceta de estado el contexto temporal de su evento explicito. Toma como entradas la sintesis cronologica global y la sintesis de estados de personajes.

Valida proyecto, documento, revision, metadatos del checkpoint y unicidad de relaciones. Devuelve relaciones entrantes/salientes y marca las facetas cuyos eventos participan en ciclos de precedencia. No deduce eventos por proximidad textual ni interpreta relaciones temporales como causas de cambios psicologicos.

Las pruebas cubren enlaces, ciclos, proyecto incompatible, evento/documento incorrecto, evidencia malformada y relaciones duplicadas.