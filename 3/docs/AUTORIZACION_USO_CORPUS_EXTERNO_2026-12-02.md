# Área 3 — autorización del propietario para corpus externos

**ESTADO: VIGENTE — REAFIRMADA EL 2026-12-06**

El propietario confirma que la autorización expresa registrada el 2 de diciembre de 2026 sigue vigente para COMPRENSIÓN-30 y la reafirmó el 6 de diciembre de 2026. **No es una autorización limitada a consulta bibliográfica.** Permite utilizar datos textuales externos para desarrollar y entrenar componentes propios, además de calibración, regresión y evaluación, cuando los derechos y términos de cada fuente permitan el uso concreto.

## Alcance y documento normativo

La política operativa completa es [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md). Esta ficha registra la autorización del propietario; no sustituye la revisión individual de licencias ni la evidencia de derechos.

La autorización incluye, de forma condicionada a la licencia:
- adquirir, descargar y procesar corpus como datos;
- entrenamiento estadístico o ajuste de algoritmos/modelos propios;
- calibración y extracción de estadísticas;
- pruebas, regresión y evaluación de componentes propios;
- uso de anotaciones externas cuando su licencia cubra ese uso.

No autoriza software, código, bibliotecas, APIs, servicios, motores, modelos preentrenados ni pesos de terceros. No permite copiar implementaciones.

## Límites y controles

- Verificar por obra/release los derechos del texto fuente y por separado los de anotaciones y metadatos.
- Comprobar que licencia, jurisdicción, privacidad, condiciones de acceso y finalidad cubran la operación prevista.
- Mantener manifiesto de procedencia, versión, checksum, idioma/variante, finalidad y restricciones.
- Separar datos externos, originales encargados al proyecto y fixtures sintéticos.
- No publicar corpus bruto, extractos protegidos ni datos personales.
- No convertir automáticamente un corpus externo en gold o en evidencia de representatividad.
- DATA-30 (Área 2) conserva la adquisición primaria, preparación y custodia de paquetes compartidos. Área 3 puede investigar, seleccionar y utilizar fuentes externas admitidas; adquiere directamente solo cuando el contrato/ficha de la fuente y la política aplicable se lo asignen expresamente. Si corresponde al circuito compartido, coordina la solicitud y recepción con DATA-30 sin duplicar el intake ni modificar la carpeta de Área 2.
- Los 29 archivos históricos en cuarentena no se liberan por esta autorización general.

## Estado real

Esta autorización no acredita que una fuente concreta haya sido descargada, aprobada, procesada, entrenada o evaluada. Los estados deben registrarse con evidencia por separado.

Las frases de documentos posteriores que declaraban esta autorización “suplantada” o reducían el uso a “reference-only” quedan corregidas por la reafirmación del propietario del 2026-12-06 y por la política operativa enlazada arriba.
