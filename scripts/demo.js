import { startTempMongo } from "./temp-mongo.js";
import Product from "../src/models/Product.js";

const stop = await startTempMongo();
const { createApp } = await import("../src/server.js");
const products = [
    ["Casco integral", "Cascos", 4290, 6, "Visor transparente y cierre micrométrico."],
    ["Guantes urbanos", "Indumentaria", 1290, 12, "Palma reforzada y ajuste de muñeca."],
    ["Baúl de 32 litros", "Equipaje", 3190, 5, "Incluye base de montaje y dos llaves."],
    ["Casco abierto", "Cascos", 2490, 3, "Interior desmontable y pantalla solar."],
    ["Campera de viaje", "Indumentaria", 5950, 4, "Forro desmontable y bolsillos interiores."],
    ["Alforjas laterales", "Equipaje", 3800, 0, "Dos bolsos de 15 litros cada uno."],
    ["Antirrobo de disco", "Accesorios", 890, 9, "Perno de 6 mm y cable recordatorio."],
    ["Casco modular", "Cascos", 5190, 5, "Mentonera abatible y ventilación superior."],
    ["Soporte para celular", "Accesorios", 750, 10, "Fijación regulable al manillar."],
    ["Traje de lluvia", "Indumentaria", 1890, 7, "Conjunto de dos piezas con costuras selladas."],
    ["Bolso de tanque", "Equipaje", 2350, 3, "Capacidad de 10 litros y funda para lluvia."],
    ["Pasamontañas", "Indumentaria", 490, 0, "Tejido liviano de secado rápido."]
];
await Product.insertMany(products.map(([title, category, price, stock, description], index) =>
    ({ title, category, price, stock, description, status: stock > 0, code: `DEMO-${index + 1}` })
));
const server = createApp().listen(Number(process.env.PORT || 8080), "127.0.0.1", () => {
    console.info(`Demo temporal con 12 productos en http://127.0.0.1:${server.address().port}/products`);
});
async function finish() {
    server.close();
    await stop();
}
process.once("SIGINT", finish);
process.once("SIGTERM", finish);
