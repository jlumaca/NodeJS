import express from "express";
import { engine } from "express-handlebars";
import { Server } from "socket.io";

import productsRouter from "./routes/products.router.js";
import cartsRouter from "./routes/carts.router.js";
import viewsRouter from "./routes/views.router.js";

const app = express();

const PORT = 8080;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static("./src/public"));


app.engine("handlebars", engine());
app.set("view engine", "handlebars");
app.set("views", "./src/views");


app.use("/", viewsRouter);
app.use("/api/products", productsRouter);
app.use("/api/carts", cartsRouter);


const httpServer = app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
});


export const io = new Server(httpServer);

import ProductManager from "./managers/ProductManager.js";

const manager = new ProductManager("./src/data/products.json");

io.on("connection", async (socket) => {

    console.log("Cliente conectado");

    socket.emit(
        "updateProducts",
        await manager.getProducts()
    );

    socket.on("newProduct", async (product) => {

        await manager.addProduct(product);

        io.emit(
            "updateProducts",
            await manager.getProducts()
        );

    });

    socket.on("deleteProduct", async (id) => {

        await manager.deleteProduct(id);

        io.emit(
            "updateProducts",
            await manager.getProducts()
        );

    });

});