# Precisión de referencias pronominales de participantes

## Cambio 2026-12-05

El módulo `pronoun-antecedents` construye candidatos para referencias de participantes (`speaker` / `addressee`). Su inventario admitía anteriormente pronombres personales de sujeto junto con clíticos y formas de objeto: por ejemplo `lo/le`, `lhe`, `him/her/them`.

Esa mezcla permitía que una referencia de objeto fuera procesada como si identificara a un participante. El inventario explícito se restringió a formas personales de sujeto:

- Español: `él`, `ella`, `ellos`, `ellas`.
- Portugués: `ele`, `ela`, `eles`, `elas`.
- Inglés: `he`, `she`, `they`.

Las formas de objeto y los clíticos quedan fuera de este extractor. Su interpretación exige análisis de función sintáctica y contexto; no se deben promover por proximidad nominal. La regresión nueva verifica el rechazo en los tres idiomas.

La correferencia continúa sin confirmarse: los resultados son candidatos sujetos a revisión. Este cambio no eleva ningún gate de comprensión ni sustituye la evaluación lingüística completa.
