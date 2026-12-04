# Bitácora de sesión — 2026-12-02 — autorización de corpus externo

> **HISTÓRICO / REFERENCIA-ONLY — NO EJECUTAR:** este documento conserva una búsqueda o solicitud anterior sobre recursos lingüísticos externos. Bajo `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` solo se permite consulta lícita como referencia para desarrollo independiente; no autoriza descargar, importar, copiar, analizar corpus/obras, preparar datasets, entrenar, evaluar, redistribuir ni integrar material de terceros. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política vigente permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza descarga/copia, importación, entrenamiento, redistribución ni incorporación al producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


## Objetivo
Registrar y operacionalizar la autorización expresa del propietario para usar corpus externos como datos en COMPRENSIÓN-30, sin introducir código ni capacidades funcionales de terceros.

## Decisiones
- Se mantiene el ámbito exclusivo de trabajo en 3/.
- Los corpus externos se admiten como datos de referencia, investigación, entrenamiento propio cuando exista un protocolo viable y evaluación, siempre con licencia y procedencia por documento.
- Se mantienen prohibidos el código, las bibliotecas, los modelos preentrenados, los pesos, las APIs, los servicios y las dependencias de terceros.
- Área 3 consume paquetes de datos entregados por Área 2; no asume adquisición primaria.
- Los candidatos UD y Common Corpus siguen siendo candidatos; no se consideran descargados, admitidos ni gold.

## Archivos
- Actualizado docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md con la enmienda 11.
- Actualizado INSTRUCCIONES_IA.md para reconocer la excepción de datos autorizados sin alterar la responsabilidad de adquisición de Área 2.
- Enlaces incorporados en INDICE_OPERATIVO.md.
- Creado docs/AUTORIZACION_USO_CORPUS_EXTERNO_2026-12-02.md.
- Creado docs/SOLICITUD_CORPUS_EXTERNO_A_AREA2_2026-12-02.md.
- Actualizado ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md e INDICE_OPERATIVO.md.

## Pruebas y resultados
- Revisión documental del mandato de Área 3, la política de desarrollo propio, el contrato de integración y los inventarios de candidatos UD/Common Corpus: completada.
- Typecheck/build/tests: no ejecutados en esta tanda porque no se modificó código ejecutable.
- Descarga/admisión de corpus: 0 documentos.
- Entrenamiento de modelo: no ejecutado ni acreditado.

## Límites
La autorización de datos no crea por sí sola un pipeline de entrenamiento. Se requiere paquete licenciado de Área 2, particiones, protocolo, implementación propia y evaluación reproducible. Los corpus de treebanks pueden ser gramaticales y no necesariamente narrativos; se deben complementar con prosa narrativa admisible.

## Próximo paso
Recibir el paquete de Área 2 y construir la matriz de cobertura real; en paralelo, continuar la siguiente capacidad P0 de Área 3 sin declarar comprensión multilingüe validada por fixtures sintéticos.
