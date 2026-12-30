# RT POWER · Ingeniería y Servicios

Beta de landing page y módulo de contenidos de Ingeniería. Este repositorio es **independiente de RTPower** durante la revisión con el cliente.

## Alcance de esta versión

- Soluciones eléctricas: reverso interactivo con el contenido técnico del beta anterior; se conserva el frente fotográfico. Giro por hover, toque o teclado, con soporte de movimiento reducido.
- Soluciones industriales: el resplandor celeste y los detalles se activan por hover o foco de teclado, sin selección fija al hacer clic; en pantallas táctiles se puede tocar para revelar los datos.
- Aparición escalonada al bajar por la página. Abastecimiento utiliza la propuesta visual aprobada: fondo azul texturizado, marco dorado, trazado de circuitos y pulsos luminosos; cinco fotos iniciales, detalles visibles al pasar el ratón (toque o teclado en otros dispositivos) y distribución responsiva según las tarjetas visibles.
- La landing aprobada contiene Nosotros, Soluciones eléctricas, Soluciones industriales, Suministros, Cotizador y pie compacto con crédito Austra. Ventajas, Contacto y los paneles de experiencia se retiraron del HTML, CSS y JavaScript públicos; sus datos históricos permanecen en el esquema de persistencia.
- Cotizador de cuatro datos (Área, nombre, teléfono, correo) en una columna de campos a la izquierda y un segundo panel a la derecha con mensaje siempre visible y acciones de envío. En móvil se apilan los dos paneles. Se corrigen los tres nombres de área, las referencias a campos ya eliminados y una etiqueta HTML incompleta. Se preparan WhatsApp, Gmail y Outlook; la persona visitante confirma el envío en el servicio correspondiente.
- El editor permite cambiar textos, enlaces, metadatos, visibilidad, destinos operativos, imágenes, y crear, editar, reordenar, ocultar o eliminar elementos de seis colecciones activas (eléctricas, industriales, abastecimiento, áreas y dos listas de enlaces del pie). Las colecciones antiguas se conservan únicamente por compatibilidad de almacenamiento.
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

Las imágenes y el documento de contenido se guardan en `storage/ingenieria/` (ignorado por Git) o bajo `STORAGE_ROOT`. El modo independiente utiliza sesiones en memoria; reiniciar el proceso obliga a iniciar sesión nuevamente, pero los contenidos persisten. En Railway se utiliza un entorno de pruebas con volumen persistente y HTTPS. Para producción final, usar el admin y las sesiones de RTPower, no este login de pruebas.

## Cómo funciona el editor

1. Elegir una sección (por ejemplo, Soluciones eléctricas).
2. Abrir una tarjeta, modificar frente/reverso, imagen o detalles, y cambiar su visibilidad u orden.
3. Guardar borrador. Los visitantes mantienen el contenido publicado previamente.
4. Abrir Vista previa para revisar el borrador en una pestaña privada.
5. Publicar cambios para actualizar la landing. Las modificaciones del navegador sin guardar no son visibles en la vista previa.

El editor no cambia clases CSS ni acepta HTML arbitrario. La plantilla controla el diseño; los datos se validan en el servidor. Se usan revisiones para evitar sobrescribir cambios de otra sesión. Los enlaces del menú y pie se pueden editar; los contactos que aparecen en distintas ubicaciones se editan por separado (el destino de envío del cotizador tiene campos propios).

## Estructura

- `index.html`: estructura semántica y plantillas HTML de las seis tarjetas eléctricas, cinco industriales, suministros y pie; conserva los atributos `data-cms-*`.
- `css/style-soluciones.css`: estilos base, tarjetas y navegación. `css/ingenieria.css`: diseño específico de la landing y pie. `css/temas.css`: modos claro y oscuro. `css/suministros.css`: circuito y tarjetas de abastecimiento. El orden de carga es importante: las reglas de acabado y los temas completan los estilos base.
- `js/main.js`: tema, navegación, tarjetas, cotizador y WhatsApp. `js/suministros.js`: interacción y circuito de abastecimiento.
- `calculadora.html`, `css/calculadora*.css`, `js/calculadora*.js`: piloto independiente. `js/calculo-sincrono.js`: fórmula y validaciones puras.
- `content/defaults.json`: contenido inicial extraído del beta.
- `content/schema.json`: esquema completo, incluidos datos históricos. `server/engineering.js` filtra el esquema que recibe el editor para mostrar solo las secciones activas. No borrar claves históricas sin una migración de datos.
- `js/contenido.js`: carga y aplica los datos utilizando texto y atributos seguros.
- `admin/admin.js`, `admin/admin.css`: editor como sección modular.
- `server/store.js`: validación y repositorios (archivo de prueba y adaptador MySQL).
- `server/engineering.js`: rutas públicas/admin y montaje Express para la futura integración.
- `server/app.js`: servidor independiente de prueba.
- `tests/`: pruebas de datos, HTTP, autenticación, CSRF, publicación, imágenes y estructura.

## Antes de pasar a producción

- Aprobar visualmente la landing y abastecimiento con el cliente, y revisar el aspecto en escritorio y móvil en un navegador real.
- Confirmar el contenido técnico del reverso (se reutilizaron las descripciones del explorador anterior, no se redactaron nuevas afirmaciones).
- Revisar las fotos de Unsplash existentes, sus permisos y disponibilidad; las fuentes, Tailwind CDN e iconos también dependen de servicios externos como en el beta.
- Completar la integración con RTPower siguiendo [integration/README.md](integration/README.md). No se han realizado cambios en ese proyecto.

## Piloto Engineering Tools (ME-07)

Durante la pausa de la calculadora, el piloto sigue disponible en `calculadora.html` (o `/ingenieria/calculadora.html` en la integración). Su enlace en la navegación sigue desactivado por defecto; está disponible mediante la URL directa mientras se revisa el piloto. Los paneles de experiencia técnica e industrial se retiraron de la landing y del editor, conservando su contenido histórico. La vista inicial muestra los datos, las ayudas breves plegadas, el resultado, la fórmula y el alcance. La barra «Quiero aprender más sobre esto» despliega la interpretación, los pasos, la comparación gráfica y las referencias, sin modificar los datos ingresados. El usuario puede alternar el tema y generar un informe mediante la impresión del navegador (Guardar como PDF). El enlace «Ver todas las herramientas E8» mantiene el acceso a la calculadora original del cliente.

El núcleo independiente `js/calculo-sincrono.js` conserva el modelo ME-07 de la revisión E8 (nₛ = 120 f/p; frecuencia mínima 0,000001 Hz, polos enteros pares de 2 a 100). No se modifican el motor ni el sitio original. El contenido editorial, las ayudas, la interpretación y la visibilidad se conservan en el esquema del CMS; por decisión del cliente, el grupo de calculadora no aparece en el editor actual. Los documentos anteriores reciben únicamente las claves nuevas faltantes, sin perder cambios ni revisar automáticamente otras secciones. La fórmula y validaciones están en código, no en el CMS.

### Calculadora completa E9
La versión completa está en `herramientas/` (ruta `/ingenieria/herramientas/`); mantiene las 50 herramientas del ZIP E9 facilitado por el cliente. Los archivos de cálculo, didáctica, referencias, PDF y diagramas se conservan del original. `app.js` adapta la interfaz; `rt-circuit.css` aporta el diseño RT y `rt-math.js` presenta fórmulas LaTeX mediante MathML. Las notas técnicas permanecen visibles y «Quiero aprender más sobre esto» abre el desarrollo original. Las revisiones históricas se enlazan en el sitio original en vez de duplicar sus archivos. El piloto se conserva como referencia y enlaza a la suite completa. Pendiente revisión técnica y visual del cliente antes de integrar RTPower.

## Abastecimiento: red de continuidad operacional

Las cinco fotos y la textura inicial son imágenes ilustrativas generadas para el diseño aprobado; se guardan localmente como WebP en `assets/suministros/`. El cliente puede sustituir las fotos por las suyas desde el editor. También puede editar títulos, texto ampliado, descripción alternativa, destino del botón, orden y visibilidad. Las tarjetas abren su descripción al pasar el ratón y la cierran al retirarlo; en teclado o toque conservan el control mediante `details` nativo; el circuito decorativo (`js/suministros.js`) calcula la posición real de las tarjetas visibles y conecta filas adicionales por un canal lateral. Los pulsos se detienen fuera de pantalla y con preferencia de movimiento reducido. Las migraciones completan imágenes y textos alternativos faltantes en los documentos guardados sin cambiar sus revisiones, descripciones, orden o visibilidad.

La landing está desplegada para revisión en https://rt-ingenieria-staging.up.railway.app/ingenieria/ y su código está en la rama main del repositorio RTingenieria. El CMS requiere el servidor Node. No se realiza la integración ni el despliegue en producción de RTPower.

## Entorno de prueba en Railway

La prueba independiente usa `npm start`, Node 20+, `NODE_ENV=production`, `ADMIN_USER` y una `ADMIN_PASSWORD` exclusiva de al menos 12 caracteres. Montar un volumen en `/data` y definir `STORAGE_ROOT=/data` conserva el contenido y las imágenes al desplegar. No reutilizar credenciales ni variables de la tienda. El enlace Tienda abre el catálogo existente de RT Power, sin integrarse a su base de datos. El acceso a gestión es `/admin/ingenieria`, la landing está en `/ingenieria/` y la salud del servicio en `/health`.
