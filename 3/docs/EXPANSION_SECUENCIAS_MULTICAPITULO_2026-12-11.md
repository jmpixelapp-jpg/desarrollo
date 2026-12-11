# COMPRENSIÓN-30 — expansión de secuencias narrativas multicapítulo

**Fecha:** 2026-12-11  
**Dataset:** 2026-12-11-multilingual-wikisource-41-pages-30-languages-33-works  
**Partición:** train-only  
**Estado:** metadatos y pins exactos incorporados en la rama; adquisición, gate de derechos, entrenamiento y evaluación pendientes.

## Hallazgo

El paquete anterior tenía 35 páginas en 33 obras. Solo dos obras aportaban más de un capítulo, por lo que la señal real de continuidad era muy escasa para entrenar memoria y coherencia entre capítulos.

## Ampliación

Se añadieron seis capítulos, todos con pageId y revisionId fijados:

| Obra | Capítulos añadidos | Páginas y revisiones |
|---|---|---|
| Babička, edición de Praga 1924 | III, IV | 3133/284290; 3134/284291 |
| Микола Джеря, edición Kyiv 1926 | III, IV | 425555/793349; 425844/793677 |
| Η Φόνισσα, 1903 | Β, Γ | 1570/164922; 1571/164920 |

El paquete queda en 41 páginas y 33 obras. Las secuencias de esas tres obras pasan a 4, 4 y 3 capítulos respectivamente. No se añaden obras nuevas ni idiomas, para aumentar profundidad temporal sin alterar la cobertura lingüística.

## Procedencia y derechos

- Las tres obras subyacentes son de dominio público en Brasil según la revisión por autor/fecha de fallecimiento y el artículo 41 de la Ley 9.610/1998.
- Las seis páginas añadidas declaran transcripción CC BY-SA 4.0. Se conserva la capa de licencia separada, la atribución y share-alike.
- El manifiesto fija página, revisión, edición, autor, idioma, licencia y evidencia por obra.
- Las seis páginas se asignan exclusivamente a entrenamiento. No se incorporan a calibración ni prueba.
- No se almacena texto externo en el repositorio; el workflow lo adquiere en el runner privado y debe eliminarlo al finalizar.

## Workflow actualizado

- Nuevo manifiesto: data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-11.json.
- Release: 41 páginas, 30 idiomas base, 33 obras.
- Licencias esperadas: 40 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0 ya existente.
- El workflow verifica 41 asignaciones train-only y 33 obras antes de construir el paquete neuronal.

## Límite de la evidencia

Añadir capítulos crea más oportunidades de aprender continuidad, pero no prueba que el modelo lo haya aprendido. La aceptación requiere que el gate de derechos pase, que el entrenamiento real termine, que el informe asocie el run/checkpoint al SHA y al release, y que la evaluación independiente mejore memoria, personajes y coherencia sin degradar las demás tareas. Las etiquetas externas siguen siendo señales débiles, no gold humano.
