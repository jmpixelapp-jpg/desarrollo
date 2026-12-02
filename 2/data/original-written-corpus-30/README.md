# DATA-30 — escritos originales en 30 idiomas

## Contenido actual: 120 escritos

Cada uno de los 30 idiomas base tiene cuatro textos originales, compuestos directamente en ese idioma:

| Tipo | Documentos |
|---|---:|
| Prosa narrativa | 30 |
| Diálogo | 30 |
| Descripción de entorno | 30 |
| Carta / correspondencia | 30 |
| **Total** | **120** |

Los 120 cuerpos tienen identificadores y fuentes únicos. No se tradujo una semilla común ni se reutilizó el mismo escrito entre idiomas. Cada texto se asigna a su idioma y familia, y se procesa individualmente.

## Procedencia

Contenido original del proyecto creado con asistencia de IA. No es escritura humana ni gold y no se presenta como tal. No se incorporó contenido de terceros. No se requiere certificación humana para crear, almacenar, procesar y utilizar estos datos propios en el desarrollo del motor.

## Preparación

Desde la raíz del repositorio:

`npm --prefix 2 run prepare:written-corpus-30`

El comando verifica:
- 30/30 idiomas base;
- cuatro géneros por idioma, uno de cada tipo;
- 120 IDs de documento y fuente únicos;
- 120 cuerpos de texto distintos;
- procedencia declarada, JSONL y UTF-8;
- procesamiento de cada texto por `acquireSourceText`.

El informe de adquisición guarda hashes y señales por documento/idioma, sin exportar manuscritos ni spans literales. La suite `npm --prefix 2 test` incluye el recorrido integrado.

## Alcance

Este lote amplía la cobertura de géneros en los 30 códigos base. Todavía no representa los 97 tags regionales del catálogo: la cobertura de variantes necesita escritos propios e independientes, no textos base etiquetados de nuevo ni traducciones. Tampoco equivale a extracción semántica integral; se trata de adquisición de superficie y estructura.
