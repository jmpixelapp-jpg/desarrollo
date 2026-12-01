# Regla de origen exclusivo y procedencia — corpus propio de 30 idiomas

Vigencia: 2026-12-01  
Ámbito: adquisición de corpus y recursos lingüísticos para Área 3, 30 idiomas / 97 variantes.  
Prioridad: obligatoria; prevalece sobre menciones históricas a fuentes externas.

## 1. Regla de admisión

Solo se admite material creado específicamente para este proyecto:
- obras escritas por integrantes del equipo para el proyecto; o
- obras nuevas producidas por creadores humanos bajo encargo expreso del proyecto.

En ambos casos, la persona autora debe escribir directamente en la lengua y variante asignadas, declarar autoría/originalidad y conceder los derechos necesarios al proyecto. El expediente de derechos y privacidad se custodia de forma privada. El original debe conservarse sin modificación para que Área 1 pueda verificar bytes, hashes, extracción y snapshots.

Un texto no se convierte en original del proyecto por haber sido descargado, comprado, licenciado, traducido, adaptado, reescrito o ingresado mediante el intake.

## 2. Exclusiones absolutas

No descargar, copiar, incorporar, transcribir, traducir, adaptar, parafrasear, resumir ni extraer contenido de:
- corpus, datasets, treebanks, colecciones, libros, artículos, noticias, sitios web, redes sociales o repositorios de terceros;
- materiales de dominio público, CC0, Creative Commons, open data o cualquier licencia abierta;
- diccionarios, gramáticas, léxicos, tablas, ejemplos o anotaciones publicados por terceros;
- contenido creado por un tercero antes del encargo, aunque posteriormente se obtenga una licencia;
- traducciones automáticas, traducciones humanas de obras ajenas o textos paralelos derivados;
- texto sintético o generado por IA que se presente como producción humana real.

La disponibilidad pública, el acceso gratuito, la licencia abierta o la capacidad de descarga no alteran estas exclusiones.

## 3. Distinción: creador encargado vs. contenido de terceros

Un creador humano externo al equipo puede producir una obra nueva específicamente para el proyecto bajo un encargo documentado. Esa obra solo se admite cuando:
1. el encargo identifica la variante, género y entregable;
2. la obra se redacta desde cero para el proyecto, sin copiar ni adaptar material preexistente;
3. el autor declara la originalidad y titularidad;
4. el instrumento de derechos concede expresamente al proyecto los usos requeridos;
5. privacidad y ausencia de material ajeno no autorizado quedan revisadas;
6. el original se recibe por la vía privada autorizada.

Una obra previa de ese mismo creador no cumple el criterio de creación específica y queda excluida. Esta política no contempla excepciones para incorporar obras preexistentes.

## 4. Tratamiento de las 157 semillas internas

Los 157 textos JSONL existentes fueron compuestos por el asistente para desarrollo. Son muestras internas no empíricas y no constituyen producción humana recibida, encargos ni documentos auténticos. Se mantienen fuera del corpus real, de los conteos de adquisición, de los paquetes READY_OFFLINE y de la evaluación gold. No se deben ampliar ni utilizar para aparentar cobertura.

## 5. Evidencia requerida por documento y variante

No cambiar estados sin evidencia real. Una licencia o permiso sobre una obra preexistente no satisface el requisito de creación específica para este proyecto:
- language y languageTag BCP 47 observados;
- script, dirección, género y descripción de variante;
- referencia seudonimizada de creador y encargo;
- modo de creación `team-created-for-project` o `commissioned-for-project`, con referencia privada verificable al encargo/tarea;
- referencia privada a la declaración expresa de originalidad;
- declaración de autoría/originalidad y referencia privada de derechos;
- fecha de creación y formato original;
- referencia privada de recepción/custodia;
- revisión de privacidad;
- dos revisiones lingüísticas independientes y adjudicación cuando aplique;
- SHA-256 del original y del texto canónico, calculados por Área 1;
- reporte de extracción, offsets, omisiones y snapshot;
- partición documental disjunta, sin fuga ni reutilización de obra entre variantes.

No escribir nombres, contactos, contratos, manuscritos ni hashes privados en el repositorio público. No inventar ningún campo ausente.

## 6. Umbral de cobertura

Se conserva el mínimo operativo vigente de Área 1 para cada una de las 97 variantes:
- 3 documentos originales completos e independientes;
- 3 fuentes independientes;
- 2 titulares/creadores como mínimo;
- 2 géneros o registros;
- development, validation y test separados por documento/fuente;
- derechos, privacidad, originalidad, integridad y revisión aprobados.

Piso agregado: 97 × 3 = 291 documentos originales nuevos. No reutilizar el mismo documento para varias variantes ni dividir una obra para inflar el conteo. Si un recurso cubre más de una variedad, exigir justificación explícita de dos revisores; nunca inferirla por país, escritura o código base.

## 7. Responsabilidades y siguiente acción

- Coordinación/Área 1: identificar y encargar creadores, custodiar expedientes, recibir originales en entorno privado, ejecutar intake y auditoría local.
- Revisores competentes: confirmar idioma, variante, script, género y anotaciones; resolver desacuerdos.
- Área 3: verificar DTO serializado, cobertura, integridad declarada, particiones y criterios de aceptación; no sustituir la ingesta.
- Propietario del proyecto: aprobar cualquier excepción por escrito. No hay excepciones implícitas.

La sesión de documentación no equivale a contactar autores ni a encargar obras. Mientras no exista recepción humana real, los estados permanecen pendientes y los contadores empíricos permanecen en cero.

## 8. Reconciliación de referencias históricas

Los informes que mencionan UD, Leipzig, OPUS, Common Voice, CLDR, Common Corpus u otras colecciones externas son registros históricos de investigación. No son autorización para adquirir ni utilizar esos materiales en este proyecto. Esta regla prevalece sobre cualquier instrucción histórica o propuesta anterior que contemple su descarga, uso como evaluación o incorporación.

Estado de corte: 30 idiomas / 97 variantes; 0/97 variantes aceptadas; 0/291 documentos humanos recibidos y verificados; Puerta A abierta; Fase B bloqueada.


## 9. Contrato obligatorio en el límite Área 1 → Área 3

El DTO JSONL por documento debe transportar, sin valores por defecto ni inferencias:
- `projectCreationMode`: únicamente `team-created-for-project` o `commissioned-for-project`;
- `projectCreationReference`: referencia privada trazable al encargo o tarea de creación específica;
- `originalityDeclarationReference`: referencia privada trazable a la declaración de originalidad.

El adaptador conserva esos valores exactamente. Si faltan, llegan vacíos o declaran otro modo de creación, la evidencia no puede avanzar a aceptación. Área 3 emite, entre otros, los motivos estables `work-not-created-specifically-for-this-project`, `project-specific-creation-reference-missing` y `originality-declaration-not-traceable`. La prueba de integración del adaptador debe cubrir expresamente la ausencia simultánea de los tres campos.

Este control verifica la presencia y trazabilidad declarada de referencias; no autentica por sí mismo el contenido de expedientes privados ni demuestra que una persona haya creado o entregado un documento. Esa comprobación sigue requiriendo revisión humana y custodia privada.
