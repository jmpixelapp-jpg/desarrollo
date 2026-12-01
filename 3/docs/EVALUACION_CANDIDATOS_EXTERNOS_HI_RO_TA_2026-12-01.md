# Evaluación documental de candidatos externos — hindi, rumano y tamil

**Fecha de consulta:** 2026-12-01  
**Área:** 3 — evaluación y aceptación de evidencia  
**Estado:** candidatos para evaluación aislada; no descargados, no incorporados, no aprobados jurídicamente.  
**Regla de separación:** los recursos externos no se convierten en recursos propios por descargarlos. Los paquetes funcionales de Área 1 requieren datos creados por el equipo o encargados con derechos expresos a favor del proyecto. Los corpus externos solo pueden considerarse para evaluación aislada cuando la licencia y los derechos de los textos subyacentes permitan la finalidad concreta.

## 1. Resultado ejecutivo

| Idioma | Recurso | Evidencia publicada | Decisión actual |
|---|---|---|---|
| hi | IIT Bombay English-Hindi Corpus v2.0 — corpus monolingüe hindi | La ficha institucional declara 45.075.242 oraciones de varias fuentes (BBC, HindMonoCorp, salud, turismo, Wikipedia y judicial) y licencia CC BY-NC 4.0 para el trabajo compilado; las fuentes compiladas conservan licencias propias | Candidato solo para evaluación no comercial, sujeto a auditoría por fuente. No apto como paquete propio ni para uso comercial con la licencia general actual |
| ro | ELRC_1144 — Monolingual Romanian corpus in the culture domain (Processed) | Catálogo europeo: corpus monolingüe rumano de webs públicas de cultura, archivo ZIP de texto plano, acceso público; el registro no expone una licencia explícita del contenido | Candidato prioritario a solicitar/metadatos; bloqueado hasta localizar licencia, condiciones y derechos de las webs de origen |
| ta | Thamizhmalai | Tarjeta Hugging Face declara Apache-2.0, 73,9 M filas; describe páginas públicas, prosa contemporánea y mezcla de inglés; ejemplos visibles incluyen ruido, marcadores NUM y datos parcialmente anonimizados | No admitir por ahora: la licencia de la compilación no prueba derechos de cada texto web; pedir procedencia, autorización de fuentes, release fijado y política de retirada |
| ta | Tamil Literature Corpus — Mozilla Data Collective | CC BY-NC-SA 4.0; 4.839.830 palabras; textos/artículos/blogs 2012–2026; declara autor/titular para una colección y múltiples colaboradores en otra | Candidato de evaluación no comercial únicamente; requiere verificar autoría, alcance de titularidad, permisos de colaboradores y obligaciones ShareAlike |

## 2. Fichas y análisis

### 2.1 Hindi — IIT Bombay English-Hindi Corpus v2.0

- Fuente primaria: https://www.cfilt.iitb.ac.in/~parallelcorp/iitb_en_hi_parallel_v2/
- La página del equipo CFILT/IIT Bombay describe una colección paralela y una colección monolingüe hindi en el archivo monolingual.hi.tgz.
- El desglose monolingüe publicado es: BBC-new 18.098; BBC-old 135.171; HindMonoCorp 44.486.496; salud 8.001; turismo 15.395; Wikipedia 259.305; judicial 152.776; total 45.075.242 oraciones.
- La página declara CC BY-NC 4.0 para el trabajo compilado, y advierte expresamente que los corpora recopilados de otras fuentes tienen sus respectivas licencias.
- Implicación: no trasladar la licencia global a BBC, Wikipedia, HindMonoCorp u otros componentes sin examinar sus avisos y condiciones. La naturaleza monolingüe de un subconjunto no prueba que cada documento sea originalmente redactado en hindi ni que sea una obra completa.
- Uso admisible provisional: investigación documental y eventual evaluación no comercial solo tras descomponer el paquete por fuente, comprobar derechos subyacentes y registrar versión/archivos/digests.
- Rechazos: no incorporarlo a 1/data/own-language-packs/; no usarlo como recurso funcional propio; no incluirlo en producto comercial bajo CC BY-NC 4.0.

### 2.2 Rumano — ELRC_1144

- Catálogo: https://data.europa.eu/data/datasets/elrc_1144
- Título: Monolingual Romanian corpus in the culture domain (Processed).
- Editor indicado: Directorate-General for Communications Networks and Content Technology (Comisión Europea).
- Descripción: corpus monolingüe rumano con contenido de sitios web públicos relacionados con cultura; el catálogo indica distribuciones ZIP de texto plano y acceso público.
- La ficha identifica el conjunto como creado en el contexto de ELRC/CEF.AT y muestra una fecha de actualización del registro de 21-01-2019.
- Incertidumbre crítica: Access Rights: public describe acceso al registro/recurso, no equivale a licencia abierta, dominio público ni permiso comercial. La ficha consultada no muestra un identificador/licencia explícito para los textos web.
- Próximo control: recuperar la página de aterrizaje/distribución original, documentación ELRC, licencia por archivo o fuente y condiciones de uso; identificar URLs/titulares originales y descartar contenido meramente traducido.
- Decisión: mantener como candidate-blocked-rights; no descargar ni admitir hasta que la licencia y derechos de las fuentes subyacentes estén documentados.

### 2.3 Tamil — Thamizhmalai

- Fuente: https://huggingface.co/datasets/tamiltheorist/Thamizhmalai
- La tarjeta muestra idioma Tamil, formato texto, licencia Apache-2.0, un split train con 73,9 millones de filas y una descripción de prosa contemporánea recopilada de páginas accesibles públicamente.
- La tarjeta declara mezcla ocasional de inglés. Las muestras visibles contienen marcadores NUM, entidades/símbolos sustituidos y fragmentos con apariencia de texto de noticias o web.
- Riesgos: no se ofrece en la ficha consultada una cadena documental suficientemente detallada para todos los sitios/autores originales; “públicamente accesible” no concede derechos de reproducción. La licencia Apache-2.0 de la compilación no sanea automáticamente los derechos de las obras incluidas.
- Próximo control: exigir lista de fuentes y URLs, titular/autor, base jurídica de recopilación, condiciones de retirada, reglas de anonimización/reemplazo, release/commit fijado y aclaración de la licencia que cubre los textos, no solo el paquete.
- Decisión: candidate-blocked-provenance; no incorporar a paquetes propios ni usar para evaluación hasta resolver los derechos de contenido.

### 2.4 Tamil — Tamil Literature Corpus (Mozilla Data Collective)

- Fuente: https://mozilladatacollective.com/datasets/cmq822h8z011mmk075b4mxi6t
- La ficha declara CC BY-NC-SA 4.0, archivo TXT de 41,85 MB y 4.839.830 palabras. Describe material histórico-cultural, artículos y blogs organizados por año entre 2012 y 2026.
- La ficha identifica una persona como titular legal de una parte y señala que la colección por años incluye múltiples colaboradores. Debe comprobarse que el titular identificado tiene derechos suficientes sobre todos los textos incluidos y que las contribuciones adicionales cuentan con autorización compatible.
- La cláusula NC impide tratarlo como recurso comercial por defecto; SA puede imponer condiciones a adaptaciones/redistribución. No se considera aprobado para el Motor Literario sin análisis de compatibilidad del uso.
- Decisión: candidate-noncommercial-review; posible recurso de evaluación aislada únicamente si el proyecto confirma finalidad no comercial y verifica la cadena de derechos de cada subcolección.

## 3. Reglas de admisión aplicadas

1. La licencia del contenedor, repositorio o compilación no sustituye los derechos de las obras subyacentes.
2. “Público”, “gratuito”, “descargable” y “monolingüe” no significan dominio público ni texto original.
3. Ninguno de estos recursos puede poblar los paquetes funcionales propios de Área 1: su intake exige autoría del equipo o encargo con cesión/licencia expresa de derechos al proyecto.
4. La eventual evaluación externa debe quedar separada de los recursos funcionales y de los manuscritos de usuarios.
5. No se descargó ningún recurso en esta tarea; por tanto no existen hashes locales, tamaños locales, snapshots, revisiones gold ni documentos contabilizables.
6. No se alteran los umbrales de 3 documentos independientes, 2 fuentes, 2 géneros, particiones disjuntas, doble revisión y adjudicación.

## 4. Verificación cruzada con Área 1

Se inspeccionaron 1/data/own-language-packs/README.md, registry.json, los manifiestos hi, ro y ta, 1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md y el estado de Área 1.

- El registro enumera los 30 idiomas con estado tracking-only.
- Los manifiestos consultados de hindi, rumano y tamil mantienen resources: [].
- El intake de Área 1 solo acepta archivos locales creados por el equipo o recibidos mediante encargo con derechos documentados a favor del proyecto; no descarga ni genera datasets.
- El pipeline conserva bytes y calcula SHA-256, pero no aprueba derechos ni calidad lingüística.
- El snapshot CLDR 49 de 30 idiomas es una referencia aislada y no es corpus, gold ni paquete lingüístico completo.

**Conclusión verificada en el árbol público:** recursos propios incorporados 0; paquetes READY_OFFLINE 0/30; G-DATA-30 bloqueada. No se encontró paquete de datos reales de Área 1 que Área 3 pueda evaluar en esta consulta.

## 5. Próximas acciones concretas

1. Rumano: obtener licencia y distribución exactas de ELRC_1144; si no se publican, solicitar confirmación escrita al proveedor.
2. Hindi: desglosar IITB por fuente y conservar solo subconjuntos cuyos derechos permitan evaluación no comercial; no mezclar sus fuentes en un único estado legal.
3. Tamil: solicitar cadena de derechos y procedencia de Thamizhmalai; para Tamil Literature Corpus, verificar permisos de colaboradores y compatibilidad NC/SA.
4. Para cubrir los paquetes propios, solicitar corpus originales creados/encargados con cesión al proyecto, usando el intake de Área 1. No sustituir esa adquisición por datasets externos.
5. Cuando Área 1 entregue snapshots/manifiestos reales, Área 3 aplicará el puente de evidencia y la evaluación gold; hasta entonces no ejecutar ni declarar interpretación lingüística real.

## 6. Estado de esta tarea

- Fuentes adicionales documentadas: 4 fichas en 3 idiomas.
- Descargas realizadas: 0.
- Recursos externos admitidos: 0.
- Recursos propios de Área 1 en hi/ro/ta: 0.
- Corpus reales acreditados por Área 3: 0/30.
- Puerta A: abierta; interpretación profunda: bloqueada.
- Código/tests: no modificados ni ejecutados; el cambio es documental.
