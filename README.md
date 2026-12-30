# RT POWER · Ingeniería y Servicios

Beta de landing page y módulo de contenidos de Ingeniería. Este repositorio es **independiente de RTPower** durante la revisión con el cliente.

## Alcance de esta versión

- Soluciones eléctricas: reverso interactivo con el contenido técnico del beta anterior; se conserva el frente fotográfico. Giro por hover, toque o teclado, con soporte de movimiento reducido.
- Soluciones industriales: el resplandor celeste y los detalles se activan por hover o foco de teclado, sin selección fija al hacer clic; en pantallas táctiles se puede tocar para revelar los datos.
- Aparición escalonada al bajar por la página. Abastecimiento utiliza la propuesta visual aprobada: fondo azul texturizado, marco dorado, trazado de circuitos y pulsos luminosos; cinco fotos iniciales, detalles visibles al pasar el ratón (toque o teclado en otros dispositivos) y distribución responsiva según las tarjetas visibles.
- Se respetan las decisiones previas: las secciones Ventajas y Contacto estaban ocultas por CSS; ahora se mantienen ocultas por defecto y se pueden activar desde el editor. La portada y experiencia ya habían sido eliminadas y no se reincorporan.
- Cotizador de cuatro datos (Área, nombre, teléfono, correo) en una columna de campos a la izquierda y un segundo panel a la derecha con mensaje siempre visible y acciones de envío. En móvil se apilan los dos paneles. Se corrigen los tres nombres de área, las referencias a campos ya eliminados y una etiqueta HTML incompleta. Se preparan WhatsApp, Gmail y Outlook; la persona visitante confirma el envío en el servicio correspondiente.
- El formulario rápido, si se activa la sección Contacto, abre WhatsApp con un borrador: el beta simulaba un envío que no ocurría. No se almacenan datos de visitantes.
- El editor permite cambiar textos, enlaces, metadatos, visibilidad, destinos operativos, imágenes, y crear, editar, reordenar, ocultar o eliminar elementos de ocho colecciones (eléctricas, industriales, abastecimiento, ventajas, áreas, contactos y dos listas de enlaces del pie).
- Se conserva el piloto ME-07 de Engineering Tools (interfaz aprobada); la migración de las demás herramientas queda en pausa.

## Probar en local (modo independiente)

Requiere Node.js 20 o superior. Este modo no necesita MySQL ni instalar dependencias externas. En PowerShell:

```powershell
git clone https://github.com/Galacticlau/RTingenieria.git
cd RTingenieria
$env:ADMIN_USER = "admin"
$env:ADMIN_PASSWORD = Read-Host "Elige una contraseña de prueba de al menos 12 caracteres"
npm start
```

En Bash:

```bash
export ADMIN_USER=admin
read -rs -p "Contraseña de prueba (12 caracteres o más): " ADMIN_PASSWORD
export ADMIN_PASSWORD
npm start
```

- Landing: http://localhost:3000/ingenieria/
- Gestión: http://localhost:3000/admin/ingenieria
- Pruebas: `npm test`

Sin contraseña configurada, el editor no permite iniciar sesión. No guardar contraseñas en Git. El HTML estático (por ejemplo, GitHub Pages) mantiene el contenido inicial, pero **no proporciona el administrador persistente**; el editor necesita ejecutar el servidor Node.

Las imágenes y el documento de contenido se guardan en `storage/ingenieria/` (ignorado por Git) o bajo `STORAGE_ROOT`. El modo independiente utiliza sesiones en memoria; reiniciar el proceso obliga a iniciar sesión nuevamente, pero los contenidos persisten. En Railway se requiere volumen persistente y HTTPS; no se ha desplegado nada. Para producción final, usar el admin y las sesiones de RTPower, no este login de pruebas.

## Cómo funciona el editor

1. Elegir una sección (por ejemplo, Soluciones eléctricas).
2. Abrir una tarjeta, modificar frente/reverso, imagen o detalles, y cambiar su visibilidad u orden.
3. Guardar borrador. Los visitantes mantienen el contenido publicado previamente.
4. Abrir Vista previa para revisar el borrador en una pestaña privada.
5. Publicar cambios para actualizar la landing. Las modificaciones del navegador sin guardar no son visibles en la vista previa.

El editor no cambia clases CSS ni acepta HTML arbitrario. La plantilla controla el diseño; los datos se validan en el servidor. Se usan revisiones para evitar sobrescribir cambios de otra sesión. Los enlaces del menú y pie se pueden editar; los contactos que aparecen en distintas ubicaciones se editan por separado (el destino de envío del cotizador tiene campos propios).

## Estructura

- `index.html`, `css/`, `js/`: landing existente con mejoras y enlaces declarativos con el contenido.
- `content/defaults.json`: contenido inicial extraído del beta.
- `content/schema.json`: campos, agrupaciones y plantillas de tarjetas para el admin.
- `js/contenido.js`: carga y aplica los datos utilizando texto y atributos seguros.
- `admin/admin.js`, `admin/admin.css`: editor como sección modular.
- `server/store.js`: validación y repositorios (archivo de prueba y adaptador MySQL).
- `server/engineering.js`: rutas públicas/admin y montaje Express para la futura integración.
- `server/app.js`: servidor independiente de prueba.
- `tests/`: pruebas de datos, HTTP, autenticación, CSRF, publicación, imágenes y estructura.

## Antes de pasar a producción

- Aprobar visualmente la landing y abastecimiento con el cliente, y revisar el aspecto en escritorio y móvil en un navegador real.
- Confirmar el número correcto del primer contacto oculto: el beta muestra +56 9 6814 15257 pero el enlace telefónico apunta a otro número. Se conservaron ambos tal como estaban en el origen, como campos editables; no se supone cuál es el correcto.
- Confirmar el contenido técnico del reverso (se reutilizaron las descripciones del explorador anterior, no se redactaron nuevas afirmaciones).
- Revisar las fotos de Unsplash existentes, sus permisos y disponibilidad; las fuentes, Tailwind CDN e iconos también dependen de servicios externos como en el beta.
- Completar la integración con RTPower siguiendo [integration/README.md](integration/README.md). No se han realizado cambios en ese proyecto.

## Piloto Engineering Tools (ME-07)

Durante la pausa de la calculadora, el piloto sigue disponible en `calculadora.html` (o `/ingenieria/calculadora.html` en la integración). Su enlace en la navegación se puede reactivar en el CMS con «Mostrar enlace a calculadoras en el menú de Ingeniería», sin tocar el diseño de la landing. Los paneles de experiencia técnica e industrial se retiraron de la landing y del editor, conservando su contenido histórico. El modo guiado explica datos, sustitución, operación, lectura del resultado y comparación gráfica; el profesional conserva los datos, el resultado, el alcance y la trazabilidad. El usuario puede alternar modos y tema, y generar un informe mediante la impresión del navegador (Guardar como PDF). El enlace «Ver todas las herramientas E8» mantiene el acceso a la calculadora original del cliente.

El núcleo independiente `js/calculo-sincrono.js` conserva el modelo ME-07 de la revisión E8 (nₛ = 120 f/p; frecuencia mínima 0,000001 Hz, polos enteros pares de 2 a 100). No se modifican el motor ni el sitio original. El contenido editorial, las ayudas, la interpretación y la visibilidad se editan en el módulo existente de Ingeniería, grupo «Calculadoras · Velocidad síncrona (piloto)». Los documentos anteriores reciben únicamente las claves nuevas faltantes, sin perder cambios ni revisar automáticamente otras secciones. La fórmula y validaciones están en código, no en el CMS.

Este piloto no es la migración de las demás calculadoras. La interfaz del piloto fue aprobada. Antes de trasladarlas, revisar los textos con el especialista y obtener el código autorizado original. La integración en RTPower sigue pendiente.

## Abastecimiento: red de continuidad operacional

Las cinco fotos y la textura inicial son imágenes ilustrativas generadas para el diseño aprobado; se guardan localmente como WebP en `assets/suministros/`. El cliente puede sustituir las fotos por las suyas desde el editor. También puede editar títulos, texto ampliado, descripción alternativa, destino del botón, orden y visibilidad. Las tarjetas abren su descripción al pasar el ratón y la cierran al retirarlo; en teclado o toque conservan el control mediante `details` nativo; el circuito decorativo (`js/suministros.js`) calcula la posición real de las tarjetas visibles y conecta filas adicionales por un canal lateral. Los pulsos se detienen fuera de pantalla y con preferencia de movimiento reducido. Las migraciones completan imágenes y textos alternativos faltantes en los documentos guardados sin cambiar sus revisiones, descripciones, orden o visibilidad.

La landing está preparada para revisión mediante GitHub Pages del repositorio RTingenieria (rama main). El CMS requiere el servidor Node. No se realiza la integración ni el despliegue en producción de RTPower.

## Entorno de prueba en Railway

La prueba independiente usa `npm start`, Node 20+, `NODE_ENV=production`, `ADMIN_USER` y una `ADMIN_PASSWORD` exclusiva de al menos 12 caracteres. Montar un volumen en `/data` y definir `STORAGE_ROOT=/data` conserva el contenido y las imágenes al desplegar. No reutilizar credenciales ni variables de la tienda. El enlace Tienda abre el catálogo existente de RT Power, sin integrarse a su base de datos. El acceso a gestión es `/admin/ingenieria`, la landing está en `/ingenieria/` y la salud del servicio en `/health`.
