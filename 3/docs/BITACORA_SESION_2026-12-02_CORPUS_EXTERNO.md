# Bitácora de sesión — 2026-12-02 — autorización de corpus externo

> **BITÁCORA HISTÓRICA — NO ES ESTADO OPERATIVO ACTUAL:** esta sesión registró la autorización original del propietario para corpus externos en COMPRENSIÓN-30. La restricción reference-only que se añadió después fue corregida y el propietario reafirmó la autorización el 2026-12-06. Consultar [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md).


> **REGISTRO DE DECISIONES HISTÓRICAS:** describe la autorización y el plan de adquisición de 2026-12-02. No acredita que se hayan recibido o admitido datos. La política operativa actual está en [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md).


## Objetivo
Registrar y operacionalizar la autorización expresa del propietario para usar corpus externos como datos en COMPRENSIÓN-30, sin introducir código ni capacidades funcionales de terceros.

## Decisiones
- Se mantiene el ámbito exclusivo de trabajo en 3/.
- Los corpus externos se admiten como datos de referencia, investigación, entrenamiento propio cuando exista un protocolo viable y evaluación, siempre con licencia y procedencia por documento.
- Se mantienen prohibidos el código, las bibliotecas, los modelos preentrenados, los pesos, las APIs, los servicios y las dependencias de terceros.
- DATA-30 conserva la adquisición primaria de paquetes compartidos. Área 3 puede investigar, seleccionar y utilizar corpus externos admitidos; realiza adquisición directa solo si el contrato/ficha de la fuente y la política aplicable se lo asignan expresamente. La solicitud a Área 2 registrada en esta sesión fue una ruta concreta de coordinación, no una prohibición universal de adquisición directa.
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
