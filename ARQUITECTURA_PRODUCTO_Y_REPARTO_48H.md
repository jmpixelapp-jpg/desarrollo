# Arquitectura integral del producto y reparto de las tres áreas

**Fecha de consolidación:** 1 de diciembre de 2026  
**Objetivo de entrega:** 3 de diciembre de 2026  
**Repositorio:** `jmpixelapp-jpg/desarrollo`

## 1. Producto que se debe entregar

El producto es un entorno integral, local y propio para crear y desarrollar obras y universos ficticios. No es únicamente un corrector literario ni un proyecto de corpus multilingüe. Debe permitir crear, relacionar, consultar, modificar con autorización y mantener coherentes:

- Idiomas ficticios completos: sonidos/fonología, escritura, reglas ortográficas, pronunciación, morfología, sintaxis, gramática, vocabulario, formación de palabras, semántica, pragmática, dialectos, registros, nombres y diccionarios por proyecto.
- Universos y mundos: reglas físicas/naturales/mágicas, historia, eras, culturas, sociedades, pueblos, especies, política, economía, religión, tecnología y ecología.
- Geografía y cartografía: planetas, continentes, regiones, países, ciudades, asentamientos, rutas, fronteras, relieve, hidrografía, biomas, coordenadas, escalas, capas, leyendas y mapas conectados con lugares y acontecimientos.
- Elementos del mundo: personajes, animales, especies, criaturas, objetos, artefactos, plantas, edificios, vehículos, organizaciones y cualquier entidad futura; atributos, variantes, estados, identidades, imágenes y relaciones.
- Creación visual: generación original de imágenes/referencias visuales para personajes, animales, criaturas, objetos, vestuario, arquitectura, lugares, mapas ilustrados y escenas; variantes, consistencia visual, versiones, metadatos y asociación al elemento correcto. No confundir el registro de metadatos con un generador de imágenes ya implementado.
- Narrativa: ideas, temas, premisas, tramas principales y secundarias, capítulos, escenas, objetivos, conflictos, decisiones, acciones, consecuencias, diálogos, voces, puntos de vista, secretos, pistas, promesas, revelaciones y resoluciones.
- Tiempo y continuidad: cronologías múltiples, fechas absolutas/relativas, calendarios ficticios, simultaneidad, saltos, bucles, paradojas, líneas paralelas, viajes temporales, ubicaciones, trayectorias, envejecimiento, estados y evolución.
- Conocimiento y relaciones: qué sabe, cree, recuerda, oculta o ignora cada personaje en cada momento; relaciones cambiantes, alianzas, enemistades, parentescos, posesión, transformaciones, identidades y causalidad.
- Escritura y análisis: lectura/importación de libros, estructura, corrección, estilo, voz, diálogo, análisis de trama, coherencia, continuidad, cabos abiertos, sugerencias y documentos derivados.
- Proyecto y operación: biblioteca personal de ideas, proyectos aislados, historial, versiones, sincronización incremental, persistencia, permisos, privacidad, importación/exportación, tareas, progreso, cancelación, recuperación y compatibilidad.

Esta lista define alcance de producto; no certifica que cada capacidad esté implementada.

## 2. Arquitectura de las carpetas

### Área 1 — Ingesta, recursos lingüísticos y construcción de lenguas

**Propietaria de:** entrada de archivos y datos, decodificación, Unicode, OCR propio cuando corresponda, estructura editorial, segmentación primaria, offsets, detección de escritura/idioma, perfiles lingüísticos y recursos versionados. En el alcance del producto también prepara el banco de trabajo de idiomas ficticios: inventario fonológico, escritura, ortografía, pronunciación, morfología, sintaxis, reglas gramaticales, vocabulario, derivación, semántica, dialectos y diccionarios por proyecto. Mantiene los 30 idiomas base como idiomas de interfaz/validación del sistema, separados de los conlangs que cree el usuario.

**Entrega:** documento canónico fiel + recursos lingüísticos y perfiles reutilizables + paquete de idioma ficticio validable + auditoría de ingesta.

**No debe:** resolver identidades o causalidad narrativa, auditar tramas, emitir diagnósticos editoriales ni duplicar el grafo de Área 2.

### Área 2 — Construcción del universo e inteligencia narrativa

**Propietaria de:** entidades y sus relaciones; personajes, criaturas, animales, objetos, lugares, especies, culturas, organizaciones, mundos y reglas; menciones, alias, identidades, coreferencia, acciones, eventos, diálogos, participantes, estados, tiempo, ubicaciones, conocimiento, causalidad y grafo narrativo. También modela los datos y contratos de cartografía: geometría, capas, topología, rutas, fronteras y relación entre lugares/eventos/personajes. Define las operaciones y el almacenamiento de activos visuales y sus vínculos con entidades; el render/generador visual debe declararse como componente independiente y no fingirse existente.

**Entrega:** grafo de mundo/narrativa versionado, cronologías y relaciones consultables, modelo espacial/cartográfico y catálogo de activos con procedencia.

**No debe:** volver a leer/decodificar archivos, implementar reglas editoriales de corrección ni decidir automáticamente el canon del escritor.

### Área 3 — Interpretación, creación asistida y control de calidad

**Propietaria de:** análisis lingüístico/literario, escritura asistida bajo solicitud, análisis de diálogos, estilo, estructura, trama, ritmo, causalidad narrativa, continuidad de personajes/objetos/lugares, cronologías, subtramas, cabos abiertos, coherencia global, diagnósticos y evaluación. Consume evidencia y grafo de Área 2; consume documentos y perfiles de Área 1. Evalúa paquetes de idiomas ficticios, reglas del mundo, mapas y relaciones buscando contradicciones, sin convertir incertidumbre o misterio intencional en error.

**Entrega:** informes explicables con evidencia, diagnósticos y propuestas/artefactos derivados; nunca altera automáticamente el manuscrito o canon.

**No debe:** duplicar extractores narrativos ni importar código privado de las otras áreas.

### Coordinación compartida

Contratos JSON versionados, identidad de proyecto/documento/revisión, procedencia, evidencia literal, offsets UTF-16, estados parciales, límites de recursos, cancelación, errores, integración y pruebas de extremo a extremo. No importar código entre `1/`, `2/` y `3/`: integrar por contratos, adaptadores y fixtures.

## 3. Flujo obligatorio entre las áreas

1. Área 1 lee/decodifica/estructura el contenido y publica snapshots y recursos lingüísticos.
2. Área 2 consume snapshots y obtiene/relaciona datos del mundo y la narrativa; conserva candidatos, evidencias, ambigüedades y temporalidad.
3. Área 3 ejecuta solo el análisis o creación asistida solicitado y produce diagnósticos/propuestas.
4. Los resultados aceptados por el usuario vuelven a Área 2 como cambios explícitos de entidades/canon; cambios de texto vuelven al anfitrión como artefactos derivados. Nunca escribir silenciosamente sobre el original.
5. Cada paso informa qué ejecutó, qué omitió, qué no pudo inferir y por qué.

## 4. Reglas de producto que prevalecen

- Desarrollo original propio; no incorporar código, bibliotecas, modelos, motores, diccionarios, gramáticas, APIs, servicios ni recursos funcionales de terceros.
- Funcionamiento local, privacidad y aislamiento entre proyectos.
- Cero servicios remotos obligatorios y coste de licencias/servicios de producto 0 USD, según especificación maestra.
- No modificar automáticamente manuscritos ni canon; el escritor decide.
- No fusionar identidades ni inventar evidencia, causalidad, procedencia o hechos.
- Distinguir IDEA de REGISTRADO EN LA OBRA; mantener historial.
- Distinguir datos sintéticos originales de corpus humanos/empíricos.
- Los 30 idiomas oficiales de infraestructura son exactamente: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta. No confundirlos con los idiomas ficticios creados por los usuarios.
- La aplicación anfitriona administra la interfaz, los botones, vistas y presentación; el motor expone capacidades y contratos. No afirmar que el motor genera imágenes solo porque pueda guardar referencias o metadatos.

## 5. Estado inicial auditado y brechas de alcance

El repositorio contiene tres paquetes TypeScript en `1/`, `2/` y `3/`, además de la implementación anfitriona `base de datos/Motor-Literario/typescript/`. El anfitrión ya tiene una base importante de persistencia, sincronización, conocimiento narrativo, cronologías, entidades, relaciones y análisis. Las tres áreas contienen ingesta lingüística, extracción narrativa y adaptadores/editoriales.

No se ha acreditado todavía que el producto final tenga una aplicación anfitriona completa e instalable con interfaz propia, un constructor completo de conlangs, un motor de cartografía con render visual, ni un generador de imágenes original. Esas capacidades deben auditarse y construirse, no marcarse como hechas por estar descritas.

La especificación maestra existente está en `base de datos/Motor-Literario/docs/specifications/Motor_Literario_Documento_Maestro_v0.2.md`; la dirección técnica vigente está en `base de datos/Motor-Literario/docs/ARQUITECTURA_Y_DIRECCION_DEL_DESARROLLO.md`; el inventario de capacidades compartido está en `2/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. Este documento centraliza el reparto entre áreas sin reemplazar sus contratos técnicos.

## 6. Prioridad de las próximas 48 horas

P0: construir una ruta demostrable de extremo a extremo del producto, no solo documentación:
- abrir/crear proyecto local;
- crear idioma ficticio y guardar reglas + vocabulario;
- crear mundo y entidades relacionadas;
- crear y visualizar un mapa vinculado a lugares;
- crear/adjuntar activos visuales o demostrar claramente la capacidad real de generación original disponible;
- crear personajes, relaciones, escenas, eventos y cronología;
- ejecutar auditoría de continuidad y mostrar resultados con evidencia;
- persistir, reabrir y exportar el proyecto.

P1: ampliar cobertura y robustez de importación, 30 idiomas de infraestructura, análisis lingüístico, generación de assets y pruebas por dominio.

P2: completar capacidades avanzadas de universo, simulación, traducción literaria propia, OCR, formatos adicionales, plataformas y optimización.

No declarar el programa completo si los flujos P0 no funcionan en una demostración reproducible. Cada tarea exige código, prueba ejecutada, integración y evidencia en el registro.

## 7. Orden de lectura para continuar

1. Este documento.
2. `1/PRODUCTO_Y_RESPONSABILIDAD_AREA_1.md`, `2/PRODUCTO_Y_RESPONSABILIDAD_AREA_2.md`, `3/PRODUCTO_Y_RESPONSABILIDAD_AREA_3.md`.
3. Inventario compartido: `2/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`.
4. Dirección y especificación del anfitrión en `base de datos/Motor-Literario/docs/`.
5. Contratos y README de cada área.
6. Código y tests de la capacidad concreta antes de mover, duplicar o reescribir módulos.


## Auditoría de estado

La [auditoría inicial de alcance](AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md) separa módulos existentes de capacidades todavía no demostradas, incluyendo constructor de conlangs, cartografía/render de mapas, generador de imágenes y anfitrión visual.
