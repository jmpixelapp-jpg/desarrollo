# Candidatos multilingües de formas referenciales

**Módulo:** \`multilingual-pronoun-reference-candidates.ts\`  
**Versión:** 0.1.0

Escanea un inventario inicial de formas personales, demostrativas, relativas, posesivas, reflexivas, interrogativas e indefinidas para los 30 códigos base. Cada coincidencia conserva el tramo exacto y la unidad ortográfica del snapshot.

No resuelve antecedentes, identidad de personajes, número, género, deixis ni perspectiva. Las formas pueden ser homógrafas o desempeñar funciones distintas. En chino, japonés y tailandés se permiten subcadenas y se declara que sus límites léxicos requieren contexto.

Las pruebas incluyen una muestra por idioma, offsets UTF-16, contexto exacto, abstención sobre identidad y validación de snapshot/revisión. Los fixtures son sintéticos; no acreditan precisión nativa ni cobertura regional.
