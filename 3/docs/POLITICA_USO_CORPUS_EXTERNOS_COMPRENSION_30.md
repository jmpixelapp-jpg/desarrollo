> **ADENDA OPERATIVA VIGENTE — 2026-12-12**
>
> Esta adenda posterior limita el uso operativo de fuentes externas en COMPRENSIÓN-30 y prevalece sobre la autorización general más amplia documentada el 2026-12-06. Se permite consultar referencias externas lícitas para diseñar e implementar componentes originales e independientes. Esa consulta **no autoriza** descargar, importar, copiar, almacenar, procesar como corpus, adaptar, ni reutilizar contenido externo en corpus, fixtures, datasets, calibración, evaluación o entrenamiento. No usar extractos ni derivados textuales externos como datos del proyecto.
>
> El desarrollo neuronal continúa con código propio, datos originales del proyecto que estén admitidos y fixtures sintéticos claramente identificados, sin presentarlos como corpus humano. Los workflows de adquisición/entrenamiento con corpus externos permanecen deshabilitados. Para cambiar esta restricción se requiere una revisión explícita y documentada de la política vigente; una autorización anterior o una licencia pública por sí sola no la revoca.
>
> El resto de controles de derechos, privacidad, cuarentena histórica, separación de particiones y desarrollo propio sigue vigente.
>
> **Exclusión específica — Callas:** la licencia sigue pendiente de verificación. Callas queda fuera de cualquier adquisición, importación, almacenamiento, procesamiento, fixture, calibración, evaluación y entrenamiento. No debe desbloquearse por una autorización general del propietario ni por la licencia de un contenedor; requiere evidencia propia de derechos y una revisión explícita de esta política. El desarrollo continúa con fuentes originales admitidas y pruebas sintéticas claramente identificadas.

# Política de uso de corpus externos — COMPRENSIÓN-30

**Identificador:** OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06  
**Fecha de reafirmación del propietario:** 2026-12-06  
**Ámbito de aplicación:** Área 3 / carpeta 3 — COMPRENSIÓN-30; desarrolla en esta área la autorización transversal de PROJECT_PERMISSIONS.  
**Estado:** autorización expresa vigente, condicionada a los derechos y términos de cada fuente.

## 1. Declaración de autorización

El propietario confirma que autorizó a todo el proyecto —incluidas las áreas 1, 2 y 3— a utilizar corpus y datos textuales externos. Esta política concreta el uso en COMPRENSIÓN-30 y no es la fuente exclusiva ni el límite del permiso. Esta autorización no se limita a consultar bibliografía: incluye, cuando los derechos de la fuente lo permitan, adquirir, descargar, almacenar bajo controles adecuados, procesar y utilizar contenido como datos de desarrollo, entrenamiento, calibración, regresión y evaluación de analizadores y modelos desarrollados por el proyecto.

Esta política aclara y corrige las notas internas que habían reducido el permiso a uso exclusivamente bibliográfico. La autorización del propietario es transversal a las áreas 1, 2 y 3; **no convierte automáticamente cualquier corpus en utilizable** ni reemplaza las licencias, permisos, condiciones de acceso o derechos de terceros.

## 2. Usos de datos permitidos

Una fuente concreta puede utilizarse para uno o varios de estos fines cuando su licencia, permiso y términos cubran expresamente la operación:

- investigación y análisis de patrones lingüísticos, discursivos y narrativos;
- entrenamiento estadístico o ajuste de algoritmos/modelos desarrollados por el proyecto;
- calibración de reglas, perfiles y parámetros propios;
- pruebas funcionales, regresión y evaluación de analizadores propios;
- extracción de estadísticas, vocabularios y señales por idioma, variante, género o fenómeno;
- uso de anotaciones o etiquetas externas como datos auxiliares, si sus derechos y licencia también cubren ese uso.

El permiso cubre datos, no la adopción de la implementación de sus productores.

## 3. Límites de desarrollo propio

La autorización **no** permite incorporar ni depender de código, software, bibliotecas, frameworks, paquetes, SDK, APIs, servicios, motores, modelos preentrenados, pesos o herramientas funcionales de terceros. Los algoritmos, el runtime y los componentes entregados por el Motor Literario deben seguir siendo desarrollados por el proyecto.

No copiar implementaciones ni tratar un corpus como si aportara una capacidad ejecutable. No afirmar que se entrenó un modelo si solo se consultó, descargó o evaluó un conjunto de datos. El entrenamiento debe ejecutarse con código propio y registrar protocolo, versión, recursos, métricas y resultado reproducible.

## 4. Revisión obligatoria por fuente, release y finalidad

Antes de descargar o procesar una fuente, registrar y verificar:

1. proveedor, título, autor/titular cuando conste y URL o identificador estable;
2. release/versión, fecha de consulta/obtención y checksum;
3. licencia del texto fuente y, por separado, licencia de anotaciones, metadatos y empaquetado;
4. jurisdicción y evidencia de dominio público cuando se invoque;
5. si la licencia cubre descarga, almacenamiento, procesamiento, entrenamiento, evaluación, uso comercial y redistribución, según corresponda;
6. condiciones de acceso, atribución, share-alike, no comercial, no derivadas, cuotas y restricciones técnicas;
7. idioma, variante, escritura, género, procedencia, originalidad, calidad y posibles traducciones;
8. privacidad, datos personales, consentimiento y restricciones sobre personas identificables;
9. finalidad autorizada, particiones, retención, controles de acceso y responsable del paquete.

Bloquear la fuente para la operación prevista si hay derechos inciertos, licencia incompatible, restricciones no satisfechas, privacidad no resuelta o procedencia insuficiente. Una licencia del repositorio o de las anotaciones no demuestra por sí sola los derechos sobre las obras subyacentes. No eludir autenticación, paywalls, cuotas ni controles de acceso.

## 5. Custodia, separación y publicación

- Mantener separados corpus externos, originales encargados al proyecto y fixtures sintéticos.
- Conservar manifiesto de procedencia, licencias, checksums, finalidad y restricciones.
- Almacenar los datos en ubicaciones privadas y con acceso limitado, de acuerdo con la licencia y el plan de retención.
- No subir corpus bruto, extractos protegidos, datos personales ni anotaciones restringidas al repositorio público.
- No redistribuir ni publicar derivados cuando la licencia no lo permita.
- Los informes públicos pueden exponer métricas agregadas, hashes y metadatos permitidos, no contenido fuente protegido.
- Eliminar o conservar los datos según los términos aplicables y la política de retención documentada.

## 6. Calidad de datos y evaluación

Un corpus externo no es automáticamente representativo ni gold. Verificar idioma/variante, texto original frente a traducción, género, duplicados, calidad, contaminación entre particiones, sesgos, procedencia y validez de anotaciones. Separar entrenamiento, calibración y test para evitar fuga. Las etiquetas externas no se describen como adjudicación humana independiente del proyecto sin evidencia. Los datos sintéticos siguen identificados como sintéticos y no se cuentan como corpus externo auténtico.

La evaluación debe informar resultados por idioma, variante, fenómeno y fuente. La ausencia de datos o licencias para una variante se registra como brecha, no se rellena por inferencia.

## 7. Responsabilidad entre áreas

Área 2 / DATA-30 conserva la responsabilidad de adquisición primaria y preparación de paquetes conforme a sus contratos. La autorización DATA-159 de 2026-12-04 para Área 2 también contempla el uso de materiales externos licenciados en componentes lingüísticos del proyecto cuando corresponda; Área 3 debe coordinar la entrega mediante los contratos y manifiestos existentes. Área 3 puede definir requisitos y consumir paquetes externos con evidencia de derechos, pero no debe invadir ni modificar la carpeta de otra área. Esta política no cambia la responsabilidad de adquisición ni los controles propios de Área 2. Mientras llega un paquete, Área 3 continúa con código propio y fixtures sintéticos.

## 8. Material histórico en cuarentena

La autorización general reafirmada no levanta por sí sola la cuarentena de archivos históricos ni valida retrospectivamente sus derechos. Los 29 archivos históricos identificados en 3/corpus/human/ permanecen **NO USAR NI PROCESAR** hasta que exista una revisión individual de procedencia, derechos, privacidad y una decisión documentada de liberación. No leerlos ni reutilizar informes derivados de ellos antes de esa liberación.

## 9. Relación con otras políticas y precedencia

Para el uso de corpus en COMPRENSIÓN-30, esta política específica y la autorización del propietario aquí registrada prevalecen sobre las notas históricas de Área 3 que decían “reference-only”, “solo referencia” o prohibían de forma general el uso de datos externos. Esas notas deben conservarse solo como historial, marcadas como sustituidas.

La política de desarrollo propio sin software de terceros sigue vigente. La autorización de datos de Área 3 no amplía la allowlist cerrada ni los permisos específicos de RUNTIME-30 (1/), ni cambia las reglas de otras áreas. Las condiciones legales y contractuales de cada fuente siempre prevalecen sobre el alcance de uso que el proyecto desea.

## 10. Regla de honestidad operativa

Esta autorización no significa que ya se haya descargado, aprobado, entrenado o evaluado ningún corpus. Cada fuente y operación debe tener evidencia propia. Registrar por separado: autorizado por el propietario, derechos verificados, adquisición realizada, procesamiento realizado, entrenamiento ejecutado y evaluación ejecutada.
