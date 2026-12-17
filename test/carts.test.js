import { before, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "./setup.js";
import Cart from "../src/models/Cart.js";
import Product from "../src/models/Product.js";

let first, second, third;
const unknown = "000000000000000000000000";

before(async () => {
    [first, second, third] = await Product.insertMany(["Espejo", "Visera", "Candado"].map((title, index) => ({
        title, code: "ART" + index, description: "Para uso urbano",
        price: 10 + index, stock: 20, category: "Accesorios"
    })));
});

async function emptyCart(agent = request.agent(app)) {
    const { body, headers } = await agent.post("/api/carts").expect(201);
    assert.match(body._id, /^[a-f0-9]{24}$/);
    assert.deepEqual(body.products, []);
    assert.ok(!("guestId" in body));
    assert.match(headers["set-cookie"][0], /HttpOnly/);
    return { agent, id: body._id, path: `/api/carts/${body._id}` };
}

test("POST crea, agrega y acumula. GET usa populate y en Mongo solo se guarda la referencia", async () => {
    const { agent, path, id } = await emptyCart();
    await agent.post(`${path}/product/${first.id}`).expect(200);
    await agent.post(`${path}/products/${first.id}`).expect(200);
    const sameCart = await agent.post("/api/carts").send({ reuse: true }).expect(200);
    assert.equal(sameCart.body._id, id);
    const raw = await Cart.collection.findOne({ _id: Cart.schema.path("_id").cast(id) });
    assert.equal(raw.products[0].product._bsontype, "ObjectId");
    assert.equal(raw.products[0].product.toString(), first.id);
    const { body } = await agent.get(path).expect(200);
    assert.ok(!("guestId" in body));
    assert.equal(body.products.length, 1);
    const [item] = body.products;
    assert.equal(item.quantity, 2);
    assert.equal(item.product._id, first.id);
    assert.equal(item.product.title, first.title);
    assert.equal(item.product.category, first.category);
    assert.equal(item.product.price, first.price);
});

test("PUT reemplaza todo el arreglo y PUT por producto cambia solamente la cantidad", async () => {
    const { agent, path } = await emptyCart();
    await agent.post(`${path}/product/${first.id}`).expect(200);
    const products = [{ product: second.id, quantity: 2 }, { product: third.id, quantity: 4 }];
    const { body: replaced } = await agent.put(path).send({ products }).expect(200);
    assert.deepEqual(replaced.products.map(({ product, quantity }) => ({ product, quantity })), products);
    const { body: updated } = await agent.put(`${path}/products/${second.id}`)
        .send({ quantity: 11, product: first.id, price: 999 }).expect(200);
    assert.deepEqual(updated.products, [{ ...replaced.products[0], quantity: 11 }, replaced.products[1]]);
    const { body } = await agent.get(path).expect(200);
    assert.equal(body.products[0].quantity, 11);
    assert.equal(body.products[0].product.price, second.price);
    assert.equal(body.products[1].quantity, 4);
    const { body: empty } = await agent.put(path).send({ products: [] }).expect(200);
    assert.deepEqual(empty.products, []);
});

test("DELETE por producto conserva el resto y DELETE por carrito lo vacía sin borrarlo", async () => {
    const { agent, path, id } = await emptyCart();
    for (const p of [first, second]) await agent.post(`${path}/product/${p.id}`).expect(200);
    const { body } = await agent.delete(`${path}/products/${first.id}`).expect(200);
    assert.deepEqual(body.products.map(x => x.product), [second.id]);
    await agent.delete(`${path}/products/${first.id}`).expect(404);
    await agent.delete(path).expect(200);
    const { body: cart } = await agent.get(path).expect(200);
    assert.equal(cart._id, id);
    assert.deepEqual(cart.products, []);
    assert.ok(await Product.exists({ _id: first.id }));
});

test("IDs inválidos, documentos inexistentes y productos ausentes tienen respuestas distintas", async () => {
    const { agent, path } = await emptyCart();
    await agent.get("/api/carts/no-id").expect(400);
    await agent.get(`/api/carts/${unknown}`).expect(404);
    await agent.put(`/api/carts/${unknown}`).send({ products: [] }).expect(404);
    await agent.post(`${path}/product/mal`).expect(400);
    await agent.post(`${path}/product/${unknown}`).expect(404);
    await agent.put(`${path}/products/${first.id}`).send({ quantity: 2 }).expect(404);
    await agent.delete(`${path}/products/mal`).expect(400);
    await agent.get("/carts/no-id").expect(400);
    await agent.get(`/carts/${unknown}`).expect(404);
});

test("Un PUT inválido no borra ni cambia la compra anterior", async () => {
    const { agent, path } = await emptyCart();
    await agent.post(`${path}/product/${first.id}`).expect(200);
    const item = { product: second.id, quantity: 1 };
    for (const products of [null, "texto", {}, [null], [{}], [item, item], [{ ...item, product: "mal" }]]) {
        await agent.put(path).send({ products }).expect(400);
    }
    await agent.put(path).expect(400);
    await agent.put(path).send({ products: [item, { ...item, product: unknown }] }).expect(404);
    for (const quantity of [0, -3, 1.5, false, null, "7", Number.MAX_SAFE_INTEGER + 1]) {
        await agent.put(path).send({ products: [{ ...item, quantity }] }).expect(400);
        await agent.put(`${path}/products/${first.id}`).send({ quantity }).expect(400);
    }
    const { body } = await agent.get(path).expect(200);
    assert.equal(body.products.length, 1);
    assert.equal(body.products[0].product._id, first.id);
    assert.equal(body.products[0].quantity, 1);
});

test("La vista de un carrito solo muestra sus productos, una vez por línea", async () => {
    const { agent, id, path } = await emptyCart();
    const other = await emptyCart(agent);
    for (const p of [first, second]) await agent.post(`${path}/product/${p.id}`).expect(200);
    await agent.post(`${other.path}/product/${third.id}`).expect(200);
    const { text } = await agent.get(`/carts/${id}`).expect(200);
    for (const name of [first.title, second.title, 'id="clearCart"']) {
        assert.equal(text.split(name).length - 1, 1);
    }
    assert.ok(!text.includes(third.title));
    assert.equal(text.split('class="deleteProduct"').length - 1, 2);
    await agent.delete(path).expect(200);
    const { text: empty } = await agent.get(`/carts/${id}`).expect(200);
    assert.ok(empty.includes("El carrito está vacío"));
    assert.ok(!empty.includes('id="clearCart"'));
    assert.equal((await agent.get(other.path)).body.products.length, 1);
});

test("Dos invitados no pueden consultar ni modificar los carritos del otro", async () => {
    const { path, id } = await emptyCart();
    const { agent: stranger } = await emptyCart();
    await stranger.get(path).expect(403);
    await stranger.get(`/carts/${id}`).expect(403);
    await stranger.post(`${path}/product/${first.id}`).expect(403);
    await stranger.put(path).send({ products: [] }).expect(403);
    await stranger.delete(path).expect(403);
    await request(app).get(path).expect(403);
});

test("Se puede quitar una referencia si se eliminó el producto del catálogo", async () => {
    const { agent, path, id } = await emptyCart();
    const removed = await Product.create({
        title: "Temporal", code: "TEMP", category: "Prueba", price: 20, stock: 5, description: "Prueba"
    });
    await agent.post(`${path}/product/${removed.id}`).expect(200);
    await removed.deleteOne();
    const { text } = await agent.get(`/carts/${id}`).expect(200);
    assert.ok(text.includes("Producto retirado"));
    assert.ok(text.includes(`data-product="${removed.id}"`));
    await agent.delete(`${path}/products/${removed.id}`).expect(200);
});

test("Express sirve JavaScript y CSS y mantiene los archivos privados fuera del directorio público", async () => {
    for (const script of ["product", "cartButton", "cart"]) {
        await request(app).get(`/js/${script}.js`).expect("Content-Type", /javascript/).expect(200);
    }
    await request(app).get("/css/store.css").expect("Content-Type", /text\/css/).expect(200);
    await request(app).get("/.env").expect(404);
    await request(app).get("/src/app.js").expect(404);
});
