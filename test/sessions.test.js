import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import { app } from "./setup.js";
import User from "../src/models/User.js";
import Product from "../src/models/Product.js";
import Ticket from "../src/models/Ticket.js";

const product = {
    title: "Guantes", description: "Guantes para moto", price: 650,
    stock: 5, category: "Accesorios", code: "GU-1"
};

async function signIn(agent, name, role = "user") {
    const credentials = { email: `${name}@example.test`, password: randomUUID() };
    const { body: { payload: user } } = await agent.post("/api/users").send({
        ...credentials, first_name: name, last_name: "Prueba", age: 25
    }).expect(201);
    assert.equal(user.role, "user");
    assert.ok(user.cart);
    assert.ok(!("password" in user));

    // El rol de administrador se asigna únicamente en la base temporal.
    if (role === "admin") await User.updateOne({ _id: user._id }, { role });
    await agent.post("/api/sessions/login").send(credentials).expect(200);
    const { body: { payload: current } } = await agent.get("/api/sessions/current").expect(200);
    assert.equal(current.id, user._id);
    assert.equal(current.cart, user.cart);
    assert.equal(current.role, role);
    assert.ok(!("password" in current));
    return current;
}

test("Al iniciar sesión, la vista y la API usan el carrito de la cuenta", async () => {
    const agent = request.agent(app);
    const item = await Product.create({ ...product, code: "GU-2" });
    const { body: guest } = await agent.post("/api/carts").expect(201);
    const beforeLogin = await agent.get("/products").expect(200);
    assert.ok(beforeLogin.text.includes(`data-cart="${guest._id}"`));
    await agent.get("/api/sessions/current").expect(401);
    await agent.post(`/api/carts/${guest._id}/purchase`).expect(401);

    const { cart } = await signIn(agent, "cliente");
    assert.notEqual(cart, guest._id);
    const { body } = await agent.post("/api/carts").expect(200);
    assert.equal(body._id, cart);
    for (const route of ["/products", `/products/${item.id}`]) {
        const { text } = await agent.get(route).expect(200);
        assert.ok(text.includes(`data-cart="${cart}"`));
        assert.ok(!text.includes(guest._id));
    }
    await agent.post(`/api/carts/${guest._id}/product/${item.id}`).expect(403);
    await agent.post(`/api/carts/${cart}/product/${item.id}`).expect(200);
});

test("Otra cuenta no puede consultar, modificar ni comprar el carrito del titular", async () => {
    const owner = request.agent(app);
    const other = request.agent(app);
    const { cart } = await signIn(owner, "titular");
    await signIn(other, "otro");
    const item = await Product.create({ ...product, code: "GU-3" });
    const path = `/api/carts/${cart}`;
    await owner.post(`${path}/product/${item.id}`).expect(200);

    await other.get(path).expect(403);
    await other.get(`/carts/${cart}`).expect(403);
    await other.post(`${path}/product/${item.id}`).expect(403);
    await other.put(path).send({ products: [] }).expect(403);
    await other.put(`${path}/products/${item.id}`).send({ quantity: 3 }).expect(403);
    await other.delete(`${path}/products/${item.id}`).expect(403);
    await other.delete(path).expect(403);
    await other.post(`${path}/purchase`).expect(403);

    const { body } = await owner.get(path).expect(200);
    assert.equal(body.products.length, 1);
    assert.equal(body.products[0].quantity, 1);
    assert.equal(body.products[0].product.stock, item.stock);
});

test("La compra del titular persiste el ticket, descuenta stock y vacía el carrito", async () => {
    const agent = request.agent(app);
    const { cart, email } = await signIn(agent, "comprador");
    const item = await Product.create({ ...product, code: "GU-4" });
    const path = `/api/carts/${cart}`;
    await agent.put(path).send({ products: [{ product: item.id, quantity: 2 }] }).expect(200);

    const { body } = await agent.post(`${path}/purchase`).expect(200);
    assert.equal(body.status, "success");
    const { ticket, purchasedProducts, unavailableProducts } = body.payload;
    assert.equal(ticket.purchaser, email);
    assert.equal(ticket.amount, item.price * 2);
    assert.ok(ticket.code);
    assert.equal((await Ticket.findById(ticket._id)).code, ticket.code);
    assert.equal(purchasedProducts[0].product, item.id);
    assert.equal(purchasedProducts[0].quantity, 2);
    assert.deepEqual(unavailableProducts, []);
    assert.equal((await Product.findById(item.id)).stock, item.stock - 2);
    assert.deepEqual((await agent.get(path).expect(200)).body.products, []);
});

test("Solo un administrador puede crear, modificar y eliminar productos", async () => {
    const user = request.agent(app);
    const admin = request.agent(app);
    await signIn(user, "usuario");
    await signIn(admin, "administrador", "admin");
    const details = await admin.get("/api/sessions/admin").expect(200);
    assert.ok(!("password" in details.body.user));
    await request(app).post("/api/products").send(product).expect(401);
    await user.post("/api/products").send(product).expect(403);

    const { body: created } = await admin.post("/api/products").send(product).expect(201);
    const path = `/api/products/${created._id}`;
    const { body } = await admin.get(path).expect(200);
    assert.equal(body.code, product.code);
    await user.put(path).send({ price: 20 }).expect(403);
    await user.delete(path).expect(403);
    await admin.put(path).send({ price: 700 }).expect(200);
    assert.equal((await admin.get(path).expect(200)).body.price, 700);
    await admin.delete(path).expect(200);
    await admin.get(path).expect(404);
});

test("El acceso a la cuenta dueña del carrito requiere sesión y el cambio de contraseña permite volver a entrar", async () => {
    const owner = request.agent(app);
    const other = request.agent(app);
    const account = await signIn(owner, "socio");
    await signIn(other, "vecino");
    const path = `/api/users/${account.id}`;
    await request(app).get("/api/users").expect(401);
    await request(app).get(path).expect(401);
    await other.get("/api/users").expect(403);
    await other.get(path).expect(403);
    await other.put(path).send({ first_name: "Ajeno" }).expect(403);
    await other.delete(path).expect(403);
    const password = randomUUID();
    await owner.put(path).send({ password }).expect(200);
    const fresh = request.agent(app);
    await fresh.post("/api/sessions/login").send({ email: account.email, password }).expect(200);
    const { body } = await fresh.get("/api/sessions/current").expect(200);
    assert.equal(body.payload.cart, account.cart);
});
