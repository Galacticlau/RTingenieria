# Integración futura con RTPower (solo después de aprobar)

RTPower ya utiliza Express, EJS, MySQL (mysql2/promise), sesiones y middleware `requireAdmin`. El editor de Ingeniería se diseñó para montarse como una **sección adicional** de ese administrador, no como una aplicación de usuarios aparte.

Esta carpeta es documentación y un fragmento EJS para la fase futura. No modifica el repositorio RTPower. El adaptador MySQL todavía necesita prueba contra un MySQL de desarrollo antes de habilitar producción.

## 1. Copiar el módulo

Copiar el contenido de esta rama en una carpeta independiente, por ejemplo `modules/ingenieria/` en RTPower (sin `storage/`, sin contraseñas y sin el servidor de prueba). La plantilla de landing y sus assets se servirán bajo `/ingenieria/`, evitando colisiones con `/css`, `/js` y `/productos` del comercio.

Copiar `integration/ingenieria.ejs` a `views/pages/admin/ingenieria.ejs` del proyecto existente.

## 2. Montar las rutas

En el futuro archivo `server/app.js` de RTPower, **después** de configurar Express, sesión, `res.locals.csrfToken` y protección CSRF, antes de cualquier ruta 404, montar el módulo. Utilizar los objetos y variables que el servidor existente ya inicializa; no crear otra sesión ni otro pool:

```js
const requireAdmin = require("./middleware/requireAdmin");
const { raizPersistente } = require("./storage");
const { mountEngineering } = require("../modules/ingenieria/server/engineering");

const ingenieriaStore = mountEngineering(app, {
  pool,
  storageRoot: raizPersistente,
  requireAdmin,
  csrfProtection: doubleCsrfProtection,
  renderAdmin(req, res, ingenieriaMarkup) {
    return res.render("admin_layout", {
      active: "admin-ingenieria",
      bodyView: "pages/admin/ingenieria",
      ingenieriaMarkup
    });
  }
});
```

El middleware CSRF del anfitrión es obligatorio; el editor usa el encabezado `X-CSRF-Token`. Revisar límites de `express.json({ limit: "750kb" })` para esta API, manteniendo aislamiento y validación. El archivo de imagen se envía como cuerpo binario (JPG/PNG/WEBP, hasta 5 MB) y no debe pasar por un parser JSON.

Añadir dentro del menú de `views/admin_layout.ejs`:

```ejs
<a href="/admin/ingenieria" class="admin-menu-link <%= active === 'admin-ingenieria' ? 'is-active' : '' %>">Ingeniería</a>
```

Y enlazar la landing a `/ingenieria/` desde la navegación pública de RTPower, respetando los acuerdos con el cliente.

## 3. Persistencia

El adaptador crea, de modo idempotente, la tabla propia `rt_ingenieria_contenido` con un único documento JSON y revisión; no altera tablas de productos, ventas o usuarios. Las imágenes se ubican en `<raizPersistente>/ingenieria/media/`. Usar volumen persistente existente, realizar respaldo y comprobar permisos. No conectar este beta al MySQL real hasta hacer pruebas en una instancia separada.

Si se desea trasladar el contenido editado en el modo independiente, primero exportar de manera controlada el documento `storage/ingenieria/contenido.json` al entorno de prueba; el adaptador inicia con el contenido semilla y no migra archivos automáticamente. No copiar secretos ni datos de visitantes.

## 4. Validación antes de integración

Probar login y permisos con el admin existente, CSRF, rutas de publicación, imágenes persistentes tras reinicio, carga de la landing, tema y navegación, y regresión del e-commerce. El diseño final de Abastecimiento ya forma parte de la landing. La suite E9 de 50 calculadoras se sirve bajo /ingenieria/herramientas/; comprobar los cálculos de ejemplo, casos límite, PDF y referencias. El piloto ME-07 sigue accesible como referencia. Validar en el entorno de desarrollo antes de integrar en RTPower.
