# Arquitectura de desarrollo integral — Área 1

**Objetivo rector:** las carpetas 1/, 2/ y 3/ constituyen juntas el espacio completo de desarrollo del programa. Ninguna capacidad esencial queda asignada informalmente al anfitrión. Cada área implementa su responsabilidad, expone adaptadores versionados y aporta fixtures/pruebas de integración.

## Flujo completo
1. Solicitud explícita del usuario: operación, proyecto/libro, revisión, alcance, idioma/variante y autorización. No hay análisis autónomo; la carga solo prepara la adquisición.
2. **1 Adquisición:** bytes → formato/codificación → extracción/OCR → reconstrucción editorial → segmentación/detección lingüística → libro canónico, offsets y auditoría.
3. **2 Inteligencia narrativa:** segmentos/evidencia → plan de extractores por dependencias → menciones/referencias → entidades/eventos/relaciones/estados/tiempo/conocimiento → grafo y auditoría.
4. **3 Análisis y operaciones literarias:** libro + grafo → análisis solicitado, escritura asistida, corrección, continuidad o traducción → QA/informe. Traducciones/revisiones son artefactos derivados.
5. Informe: entradas, revisiones, módulos ejecutados/no ejecutados, dependencias, presupuesto, cobertura, evidencias, incertidumbres, conflictos, omisiones y razones.

## Propiedad de esta área
Propietaria de bytes, formatos, decodificación, OCR, reconstrucción editorial, segmentación, detección de idioma/script por bloque y evidencia fuente. Produce el libro canónico; no decide entidades ni significado narrativo.
No interpreta canon. 2 no vuelve a extraer archivos ni redacta traducciones. 3 no duplica lectores ni extractores narrativos. Los módulos anfitriones se auditan y reutilizan mediante adaptadores/fixtures; no se duplican a ciegas. No modificar archivos fuera de la carpeta autorizada.

## Orquestación que debe integrarse
El orquestador es un planificador/ejecutor de capacidades registradas, no otro extractor. Cada módulo declara ID/versión, operación, idiomas/variantes/escrituras, entradas/salidas, dependencias, coste estimado/real, presupuesto, límites, cache key, determinismo, cancelación, errores, evidencia y cobertura.
- Construir DAG y validar dependencias antes de ejecutar.
- Ejecutar solo etapas necesarias para la solicitud autorizada.
- Reutilizar resultados solo si proyecto, documento, revisión, perfil lingüístico, versión de extractor/recursos y parámetros coinciden; invalidar descendientes afectados.
- Gestionar presupuestos globales de tiempo, memoria, texto, tokens/modelo, OCR, hallazgos y concurrencia; explicar truncamientos.
- Cada etapa devuelve estado completed/partial/skipped/failed/cancelled, evidencia y motivo.
- Mantener trazabilidad: offsets UTF-16 absolutos, revisión, bloque, página/coordenadas, fragmento literal, transformación y procedencia.
- Distinguir no buscado, no compatible, omitido por presupuesto, fallido, ambiguo y ausencia respaldada. No inferir inexistencia por falta de hallazgo.
- Consolidar informe sin borrar salidas especializadas, candidatos, conflictos ni decisiones humanas.

## Requisito multilingüe obligatorio
30 idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta. **870 pares direccionales**. Admitir variantes BCP 47 (pt-BR/PT, en-US/GB, zh-Hans/Hant), idioma mixto y desconocido. Medir cobertura por idioma, variante, escritura, operación, formato y dirección; no declarar soporte por aceptar un código. Considerar Unicode/grafemas/marcas, normalización reversible, offsets UTF-16, CJK, tailandés, RTL, texto mixto, morfología, sintaxis, pragmática y dialectos. 1 valida adquisición; 2 comprensión narrativa; 3 análisis/escritura/traducción. Traducción requiere motor generativo real evaluado; el original nunca se modifica y QA debe detectar omisiones/adiciones, alteración de sentido, terminología, voz, tono y formato.

## Puertas de calidad
G0 inventario sin duplicación; G1 contrato de entrada/salida/evidencia/idioma/límites; G2 código funcional; G3 pruebas positivas, negativas, ambiguas, adversariales, regresión, límites, aislamiento y fixtures; G4 typecheck/build/tests ejecutados en mismo snapshot; G5 integración por adaptadores con las otras áreas, caché, invalidación, presupuesto y fallos parciales; G6 matriz de cobertura verificable. Si no se ejecuta, queda pendiente.

## Secuencia de esta área
1. [ ] Estabilizar el paquete: ejecutar typecheck/build y 45 pruebas definidas en un único snapshot.
2. [ ] Completar/adaptar TXT, Markdown, EPUB, PDF digital, PDF escaneado/OCR y DOCX sin duplicar lectores anfitriones.
3. [ ] Implementar streaming, cancelación, límites y mapas reversibles byte↔UTF-16; conservar offsets UTF-16 absolutos.
4. [ ] Construir modelo canónico editorial: libro/parte/capítulo/página/bloque/párrafo/nota/tabla/imagen/segmento, orden y procedencia.
5. [ ] Desarrollar perfiles y segmentación para los 30 idiomas, CJK, tailandés, RTL, texto mixto y variantes BCP 47.
6. [ ] Emitir auditoría de cobertura: bytes/páginas/bloques leídos, omitidos, duplicados, dudosos, OCR confidence, fallos y razones.

Orden global coordinado: A inventario/estabilización; B adquisición canónica; C perfiles lingüísticos; D extracción narrativa/grafo; E planificador/orquestador/presupuestos; F análisis y asistencia; G motor generativo/traducción; H QA y cobertura de los 30 idiomas/870 pares. Paralelismo solo con contratos claros.

## Estado honesto
Etiquetar cada capacidad como implementada y validada, implementada sin validar, parcial, propuesta, pendiente, no compatible o bloqueada. Esta arquitectura no implementa por sí sola el orquestador ni los 30 idiomas. No modificar manuscrito ni canon sin petición/confirmación.
