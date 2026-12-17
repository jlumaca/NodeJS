import { before, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "./setup.js";
import Product from "../src/models/Product.js";

const category = "Audio & vídeo + TV";
let products;

before(async () => {
    const prices = [40, 20, 10, 30, 50, 5, 25, 60, 45, 35, 15, 55];
    products = await Product.insertMany(prices.map((price, index) => ({
        title: `Artículo de prueba ${price}`,
        description: `Descripción del artículo ${price}`,
        code: `SKU-${price}`,
        category: index < 5 ? category : "Accesorios",
        price,
        status: index < 8,
        stock: 7
    })));
});

test("GET /api/products devuelve diez productos, página 1 y el contrato completo", async () => {
    const { body } = await request(app).get("/api/products").expect(200);
    assert.deepEqual(Object.keys(body).sort(), [
        "status", "payload", "totalPages", "prevPage", "nextPage", "page",
        "hasPrevPage", "hasNextPage", "prevLink", "nextLink"
    ].sort());
    assert.equal(body.status, "success");
    assert.equal(body.payload.length, 10);
    assert.equal(body.page, 1);
    assert.equal(body.totalPages, 2);
    assert.equal(body.hasPrevPage, false);
    assert.equal(body.prevPage, null);
    assert.equal(body.prevLink, null);
    assert.equal(body.hasNextPage, true);
    assert.equal(body.nextPage, 2);

    const { body: last } = await request(app).get(body.nextLink).expect(200);
    assert.equal(last.page, 2);
    assert.equal(last.payload.length, 2);
    assert.equal(last.prevPage, 1);
    assert.equal(last.hasPrevPage, true);
    assert.equal(last.nextPage, null);
    assert.equal(last.nextLink, null);
    assert.equal(last.hasNextPage, false);
});

function checkLink(link, route, page) {
    const url = new URL(link, "http://localhost");
    assert.equal(url.pathname, route);
    assert.deepEqual(Object.fromEntries(url.searchParams), {
        page: String(page), limit: "2", query: category, sort: "desc"
    });
}

test("Los enlaces de la API conservan la categoría, el límite y el orden por precio", async () => {
    const { body } = await request(app).get("/api/products")
        .query({ query: category, sort: "desc", limit: 2, page: 2 }).expect(200);
    assert.equal(body.totalPages, 3);
    assert.deepEqual(body.payload.map(p => p.price), [30, 20]);
    checkLink(body.prevLink, "/api/products", 1);
    checkLink(body.nextLink, "/api/products", 3);

    const { body: first } = await request(app).get(body.prevLink).expect(200);
    const { body: last } = await request(app).get(body.nextLink).expect(200);
    assert.deepEqual(first.payload.map(p => p.price), [50, 40]);
    assert.deepEqual(last.payload.map(p => p.price), [10]);
    assert.ok([...first.payload, ...body.payload, ...last.payload].every(p => p.category === category));
});

test("query=true y query=false filtran por disponibilidad y admiten sort=asc", async () => {
    for (const status of [true, false]) {
        const { body } = await request(app).get("/api/products")
            .query({ query: String(status), sort: "asc" }).expect(200);
        const expected = products.filter(p => p.status === status).map(p => p.price).sort((a, b) => a - b);
        assert.deepEqual(body.payload.map(p => p.price), expected);
        assert.ok(body.payload.every(p => p.status === status));
    }
});

test("Una categoría inexistente devuelve una lista vacía sin enlaces", async () => {
    const { body } = await request(app).get("/api/products?query=Inexistente").expect(200);
    assert.equal(body.status, "success");
    assert.deepEqual(body.payload, []);
    assert.equal(body.prevLink, null);
    assert.equal(body.nextLink, null);
});

test("Los parámetros inválidos o repetidos se rechazan con 400", async () => {
    for (const query of [
        "page=0", "page=x", "limit=-1", "limit=2.5", "sort=abc",
        "page=1&page=2", "limit=3&limit=4", "sort=asc&sort=desc", "query=a&query=b"
    ]) {
        const { body } = await request(app).get(`/api/products?${query}`).expect(400);
        assert.equal(body.status, "error", query);
    }
});

test("GET /api/products/:pid distingue un producto, un ID inválido y uno inexistente", async () => {
    const item = products[0];
    const { body } = await request(app).get(`/api/products/${item.id}`).expect(200);
    assert.equal(body._id, item.id);
    assert.equal(body.description, item.description);
    await request(app).get("/api/products/invalido").expect(400);
    await request(app).get("/api/products/000000000000000000000000").expect(404);
});

test("La vista /products permite agregar al carrito y navegar sin perder filtros", async () => {
    await request(app).get("/products?page=0").expect(400);
    const { text } = await request(app).get("/products")
        .query({ query: category, sort: "desc", limit: 2, page: 2 }).expect(200);
    assert.match(text, /Agregar al carrito/i);
    assert.match(text, /Anterior/i);
    assert.match(text, /Siguiente/i);
    assert.match(text, /Artículo de prueba 30/);
    assert.match(text, /Artículo de prueba 20/);
    assert.doesNotMatch(text, /Artículo de prueba 50/);

    // Handlebars escapa los separadores de las URL en los atributos HTML.
    const links = [...text.matchAll(/href="(\/products\?[^"]+)"/g)]
        .map(match => match[1].replaceAll("&amp;", "&").replaceAll("&#x3D;", "="));
    for (const [page, price] of [[1, 50], [3, 10]]) {
        const link = links.find(href => new URL(href, "http://localhost").searchParams.get("page") === String(page));
        assert.ok(link, `Falta el enlace a la página ${page}`);
        checkLink(link, "/products", page);
        const target = await request(app).get(link).expect(200);
        assert.ok(target.text.includes(`Artículo de prueba ${price}`));
    }
});

test("La vista /products/:pid muestra los detalles y permite agregar al carrito", async () => {
    const item = products[0];
    const { text } = await request(app).get(`/products/${item.id}`).expect(200);
    assert.ok(text.includes(item.title));
    assert.ok(text.includes(item.description));
    assert.ok(text.includes("Audio &amp; vídeo + TV"));
    assert.match(text, /Agregar al carrito/i);
    await request(app).get("/products/000000000000000000000000").expect(404);
});
