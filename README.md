# Productos y carritos

Aplicación de Node.js, Express 5, Mongoose y Handlebars. MongoDB guarda el catálogo y los carritos. La API y el listado HTML comparten filtros, orden por precio y paginación con `mongoose-paginate-v2`.

## Probar la entrega desde cero

Usá **Node.js 24** con npm. Ejecutá estos comandos desde la carpeta que contiene `package.json`.

```sh
npm ci
npm test
npm run demo
```

Abrí [el catálogo](http://127.0.0.1:8080/products) con el servidor de demostración en ejecución. Hay 12 accesorios de moto de ejemplo. La primera página muestra 10 y la segunda 2.

- Probá [Cascos por precio ascendente](http://127.0.0.1:8080/products?query=Cascos&sort=asc&limit=2) y pasá a la página siguiente. Se conservan la categoría, el orden y el límite.
- Agregá un artículo desde el listado y después desde su detalle. En **Ver carrito** debe aparecer una sola línea con cantidad 2.
- Agregá otro artículo, modificá una cantidad, quitá un artículo y vaciá el carrito.
- Para ver la respuesta JSON, abrí [la misma consulta en la API](http://127.0.0.1:8080/api/products?query=Cascos&sort=asc&limit=2).

La demo y las pruebas levantan un proceso real de MongoDB en una base temporal aislada mediante `mongodb-memory-server-core`. No leen el archivo `.env` de la aplicación. En el primer uso se necesita Internet para descargar el binario de MongoDB. Si ya tenés un ejecutable compatible, podés indicar su ruta absoluta en `MONGOMS_SYSTEM_BINARY`. Detené la demo con Ctrl+C. Al finalizar, se descartan los datos de esa ejecución.

## Pruebas de integración

`npm test` usa el ejecutor de Node.js y Supertest. Las pruebas crean sus propios datos y verifican las respuestas, lo que se guarda en MongoDB y el HTML entregado.

| Archivo | Cobertura |
| --- | --- |
| `test/catalog.test.js` | Formato, valores por defecto, paginación, categorías, disponibilidad, orden, errores y vistas |
| `test/carts.test.js` | Alta, agregado acumulativo, referencias, populate, reemplazo, cantidades, borrado, aislamiento entre invitados y archivos estáticos |
| `test/sessions.test.js` | Sesiones, titularidad, permisos, CRUD de productos, compra, stock y ticket |

### Postman

Con `npm run demo` en ejecución, importá [la colección de Postman](postman/Productos-Carritos.postman_collection.json) y usá **Run collection** en el orden indicado. Elegí una sesión sin cookies de login previas y mantené habilitado el almacenamiento automático de cookies. La variable `baseUrl` apunta a `http://127.0.0.1:8080`.

La colección usa los productos de la demo, crea su propio carrito de invitado y termina con una consulta que comprueba que quedó vacío. Las 12 solicitudes incluyen 25 comprobaciones. Para ejecutarla desde una terminal con Newman instalado, usá `newman run postman/Productos-Carritos.postman_collection.json`.

## Ejecución con persistencia

Para conservar los datos entre reinicios, iniciá un MongoDB local o prepará una base en Atlas. Una vez instaladas las dependencias, ejecutá lo siguiente.

```sh
npm run setup:local
npm start
```

`setup:local` genera un archivo `.env` con dos claves aleatorias independientes y la dirección local `mongodb://127.0.0.1:27017/productos_carritos`. Si ya existe, lo deja intacto. Para Atlas, configurá `MONGO_URL` **antes** de ejecutar `npm start`. El servidor espera a que la base se conecte antes de escuchar peticiones. En el puerto predeterminado, abrí [el catálogo persistente](http://localhost:8080/products).

El modo persistente muestra los datos de la base elegida. Una base nueva empieza vacía. La creación, edición y baja de productos requieren una cuenta administradora. Para prepararla en una base propia de desarrollo, registrá la cuenta, asignale el rol `admin` directamente en la colección de usuarios y luego iniciá sesión. El registro público siempre crea cuentas de rol `user`.

| Variable | Uso |
| --- | --- |
| `MONGO_URL` | Conexión de MongoDB, incluido el nombre de la base |
| `JWT_SECRET` | Firma de la sesión y las cookies de invitado |
| `PORT`, `NODE_ENV` | Puerto y entorno. En producción se usan cookies seguras y se requiere HTTPS |
| `BASE_URL`, `RESET_PASSWORD_SECRET` | Generación de enlaces de recuperación de contraseña |
| `MAIL_USER`, `MAIL_PASSWORD` | Envío de correos de recuperación con Gmail. Son opcionales para el catálogo y el carrito |

El archivo `.env.example` es una plantilla sin claves. Guardá las credenciales reales solo en el entorno de ejecución. No subas `.env`, archivos de cookies ni `node_modules` a Git.

## API de productos

`GET /api/products` admite los siguientes parámetros opcionales.

| Parámetro | Valores | Si se omite |
| --- | --- | --- |
| `limit` | Entero positivo | 10 |
| `page` | Entero positivo | 1 |
| `query` | Categoría exacta, `true` o `false` para el campo `status` | Todos los productos |
| `sort` | `asc` o `desc` por precio | Sin orden explícito |

La respuesta incluye `status`, `payload`, `totalPages`, `prevPage`, `nextPage`, `page`, `hasPrevPage`, `hasNextPage`, `prevLink` y `nextLink`. Los enlaces son relativos al servidor y valen `null` en los extremos sin página adyacente.

| Método y ruta | Acción | Acceso |
| --- | --- | --- |
| `GET /api/products/:pid` | Ver un producto | Público |
| `POST /api/products` | Crear | Administrador |
| `PUT /api/products/:pid` | Actualizar | Administrador |
| `DELETE /api/products/:pid` | Eliminar | Administrador |

## API de carritos

Para probar como invitado, empezá con `POST /api/carts`. Usá el `_id` devuelto como `cid` y el `_id` de un producto como `pid`. Conservá las cookies y usá siempre el mismo host. `127.0.0.1` y `localhost` tienen cookies separadas. Con curl usá `-c cookies.txt` al crear y `-b cookies.txt` en las solicitudes posteriores.

| Método y ruta | Resultado |
| --- | --- |
| `POST /api/carts` | Crea un carrito de invitado vacío y entrega una cookie firmada. Si existe sesión de usuario, devuelve su carrito |
| `GET /api/carts/:cid` | Devuelve el carrito con los productos completos mediante `populate("products.product")` |
| `POST /api/carts/:cid/product/:pid` | Agrega una unidad o incrementa la línea existente. Admite el alias `/products/:pid` |
| `PUT /api/carts/:cid` | Reemplaza el arreglo completo después de validarlo |
| `PUT /api/carts/:cid/products/:pid` | Cambia únicamente la cantidad de esa línea |
| `DELETE /api/carts/:cid/products/:pid` | Quita la línea completa |
| `DELETE /api/carts/:cid` | Vacía el carrito y conserva su ID |
| `POST /api/carts/:cid/purchase` | Procesa la compra del titular autenticado |

### Reemplazo completo

Enviá JSON con `Content-Type: application/json`. Sustituí los dos identificadores por productos existentes de la misma base.

```json
{
  "products": [
    { "product": "ID_DEL_PRIMER_PRODUCTO", "quantity": 2 },
    { "product": "ID_DEL_SEGUNDO_PRODUCTO", "quantity": 1 }
  ]
}
```

Un arreglo vacío vacía el carrito. Se rechazan duplicados, IDs inválidos, productos inexistentes y cantidades que no sean enteros positivos. Si la validación falla se conserva el arreglo anterior.

### Cambio de cantidad

```json
{ "quantity": 4 }
```

Una cantidad de cuatro reemplaza la cantidad anterior. Para quitar la línea usá el método DELETE.

### Sesiones y vistas

El navegador identifica al invitado con una cookie firmada y usa su carrito más reciente. La opción JSON `{"reuse":true}` al crear permite recuperar ese carrito si ya se creó desde otra pestaña. Los carritos históricos que no tienen titular ni cookie asociada quedan fuera del flujo de invitados. Para probar, creá uno nuevo.

`POST /api/users` registra una cuenta con `first_name`, `last_name`, `email`, `age` y `password`. `POST /api/sessions/login` recibe `email` y `password`. Al iniciar sesión se usa el carrito de la cuenta, que se puede consultar en `GET /api/sessions/current`. Los carritos de invitado y de cuenta se mantienen separados.

| Vista | Función |
| --- | --- |
| `/products` | Listado paginado, filtros, orden y agregado directo |
| `/products/:pid` | Detalle y agregado de una unidad |
| `/carts/:cid` | Solo los productos del carrito indicado, cantidades, subtotales, total y controles para actualizar, quitar y vaciar |

Los códigos 400, 401, 403 y 404 indican, respectivamente, una petición inválida, una sesión requerida o vencida, falta de permiso y un recurso inexistente. Un 409 al guardar el carrito indica que otra petición lo modificó. Volvé a consultarlo antes de reintentar.
