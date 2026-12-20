# AniNextUp: revisión final del sitio — 19 de diciembre de 2026

Cierre de publicación de enlaces: 20 de diciembre de 2026. Los resultados HTTP conservan la fecha real de su recorrido, 19 de diciembre.

## Alcance y evidencia

Revisión de publicación, navegación, inventario de medios y señales de duplicación interna. Complementa las 162 revisiones individuales ya registradas; no vuelve a fechar como revisadas todas las afirmaciones de los artículos. Políticas consultadas:

- https://support.google.com/adsense/answer/48182
- https://support.google.com/publisherpolicies/answer/11112688
- https://support.google.com/publisherpolicies/answer/11190248
- https://support.google.com/publisherpolicies/answer/10437795

## Correcciones de esta revisión

1. **Informes editoriales accesibles por URL.** `/editorial/ava-review-20261104.json` devolvía HTTP 200. Las exclusiones protegían los informes nuevos, pero no los antiguos situados en la raíz de la carpeta. Se excluye ahora `editorial/` completo del paquete de recursos públicos. El repositorio sigue siendo público: esto limita las rutas de la web y no convierte el historial de GitHub en privado.
2. **Protección de futuras publicaciones.** La comprobación previa al despliegue exige excluir informes, herramientas, borradores e imágenes archivadas. Rechaza excepciones nuevas que vuelvan a incluir esos recursos. Se conservan las portadas preparadas y el SVG propio de reserva.
3. **Accesos desactualizados de inicio.** Se sustituyen el reclamo de planificación de noviembre y las etiquetas estacionales de navegación por un calendario general y la guía de enero de 2027. Los archivos históricos permanecen identificables en sus artículos.
4. **Período engañoso de Popular News.** La captura GA4 guardada corresponde del 6 de octubre al 4 de noviembre de 2026, comprobada el 5 de noviembre. La sección mostraba “LAST 30 COMPLETE DAYS” sin estas fechas. Se muestran ahora las fechas reales de medición y comprobación. No se presenta esta captura como tráfico de diciembre.

5. **Dos fuentes con HTTP 404 confirmado.** Se corrigen las citas en tres artículos: el catálogo japonés de IruMafia y la noticia de Netflix sobre Cyberpunk: Edgerunners 2, utilizada por las guías de Netflix de octubre y el calendario de otoño. Se sustituyen por las páginas oficiales actuales, abiertas y comprobadas con HTTP 200. Se mantienen las fechas reales de revisión editorial y las portadas; la reparación de una cita no equivale a una nueva revisión de todos los datos.

## Validación local

- 162 artículos: preflight sin errores ni advertencias.
- Preparación del paquete completo: 178 páginas, auditoría de medios sin hallazgos; 162 portadas preparadas con variantes adaptables.
- Auditoría de preparación AdSense: cero errores y cero avisos automáticos. Esta cifra no es una resolución de Google.
- Pruebas: 12 del paquete de despliegue, 5 de preparación de políticas, 3 de procedencia de medios y 6 de medios de publicación; pasan.
- Comprobación de la portada inicial y pruebas JavaScript de políticas: pasan.
- La etiqueta de Popular News muestra el período de la captura y escapa los títulos correctamente.

## Navegación y utilidad

Se comprobó en navegador que el buscador encuentra “Tensei Elf” y abre el artículo adecuado, con su cuadro regional, fuentes, fecha de actualización y enlaces relacionados. Las páginas legales y de contacto responden y las comprobadas no cargan la etiqueta de anuncios. El diálogo de suscripción se abre por iniciativa del lector. No se enviaron formularios ni mensajes durante esta revisión.

No se efectuó una prueba visual independiente en un dispositivo móvil físico. Los estilos adaptables y el controlador del menú se inspeccionaron en el código; esto no sustituye una prueba de todas las pantallas.

## Límites que siguen aplicándose

- La revisión visual y los hashes de las 162 portadas documentan archivos y revisiones. De sus registros, 161 conservan procedencia por historial del proyecto y uno incluye un registro de generación. El historial y una imagen generada no constituyen por sí solos una licencia ni descartan derechos sobre personajes. No se certifica titularidad legal de todas las ilustraciones.
- La comparación interna de prosa sirve para localizar coincidencias; no detecta toda copia externa ni determina el valor editorial que asignará AdSense.
- No se accedió al aviso privado actual de AdSense, a la publicación del mensaje CMP en la cuenta ni a los datos actuales de calidad del tráfico. No se solicitó otra revisión a Google.
- La decisión de aprobar corresponde a Google. El recuento de palabras no se utiliza como garantía de aceptación.

## Resultado en producción

El despliegue `50515637666` terminó correctamente con el commit `5ac43a28ea5ae8148cbe4a23be1d41749d146756`. La comprobación posterior confirma:

- Inicio HTTP 200, con fechas reales de Popular News y enlace de enero de 2027.
- Los tres registros editoriales comprobados devuelven HTTP 404, incluido el informe antiguo que antes devolvía 200.
- Privacidad y contacto HTTP 200 sin etiqueta de anuncios; página de error HTTP 404 sin etiqueta de anuncios.
- Las respuestas 503 transitorias de la primera lectura se comprobaron otra vez; no se clasificaron como enlaces permanentemente rotos.

También se confirmó en el navegador la etiqueta del período GA4 y los accesos nuevos del inicio.

Evidencia de rutas: `final-site-post-deploy-2026-12-19.json`. El inventario general terminó: 178 páginas (incluida la página de error), 162 artículos y 324 archivos principales de portada comprobados, sin hallazgos técnicos de su ámbito. Cada artículo tiene una portada principal; no se detectaron imágenes externas cargadas ni reproductores incrustados ni enlaces de archivo señalados por el patrón de revisión. No aparecieron títulos repetidos ni candidatos de similitud interna de prosa al umbral del 20 % de Jaccard de secuencias de cinco palabras. Esta comparación no determina plagio ni valor editorial.

Se compararon además los hashes de los 162 WebP principales con el inventario del lote anterior: todos coinciden. No se perdió ni se sustituyó ninguna portada.

Las 583 citas externas dieron: 571 HTTP 200, dos HTTP 404 y diez respuestas no concluyentes (nueve 403 y una 412). Los dos 404 se repitieron antes de corregir las referencias; ambas páginas oficiales de reemplazo responden HTTP 200. Los diez bloqueos no se presentan como enlaces rotos. Sus URL y estados quedan en el inventario para revisión posterior, sin eliminar citas válidas por una limitación de acceso automatizado.

Evidencia completa: `final-site-live-2026-12-19.json` y `final-site-source-replacements-2026-12-19.json`. La comprobación posterior de las tres páginas corregidas concluyó el 20 de diciembre de 2026: todas responden HTTP 200, incluyen la cita oficial de reemplazo correspondiente y ya no contienen las dos URL retiradas. El despliegue `50625327718`, con el commit `d85bae6a81c4dcbf6dcd3421b8c9f1bbe75da45b`, terminó correctamente.

La lectura identificada de los 162 WebP principales también responde HTTP 200 y sus 162 hashes coinciden con el inventario del 19 de diciembre. No hay portadas perdidas ni sustituidas. Las consultas HEAD iniciales sin identificar recibían HTTP 403; se trataron como una limitación del método de comprobación y se repitieron con las consultas GET identificadas que ya usa la auditoría, sin cambiar la protección del sitio.

Evidencia del cierre: `final-site-closure-2026-12-20.json`. Quedan diez citas externas no verificadas por sus respuestas 403/412; no son errores confirmados de la web. La revisión pública queda cerrada con los límites indicados, sin presentar estos resultados como una certificación jurídica ni como aprobación de AdSense.
