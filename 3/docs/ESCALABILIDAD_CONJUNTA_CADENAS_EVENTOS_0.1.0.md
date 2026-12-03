# Escalabilidad conjunta de cadenas de acontecimientos — COMPRENSIÓN-30

## Cobertura técnica

La auditoría mantiene índices de adyacencia independientes para relaciones temporales y causales. Esta regresión valida ambos grafos simultáneamente sobre 1.800 acontecimientos y 1.799 aristas por dimensión.

La prueba verifica las cuatro adyacencias del acontecimiento intermedio y que la construcción conserva todos los nodos y enlaces. También se comprueba que una evidencia temporal anclada a una revisión obsoleta de un extremo se rechaza.

## Límites semánticos

- Las relaciones temporales continúan siendo anotaciones candidatas o ambiguas; la topología no confirma cronología.
- Las relaciones causales se mantienen separadas de la correlación y conservan su estado de anotación.
- El orden de los documentos no demuestra orden temporal.
- La procedencia estructural no demuestra que la interpretación sea correcta.
- Los fixtures sintéticos verifican contratos y escalabilidad técnica, no sustituyen la evaluación lingüística humana en los 30 idiomas.
