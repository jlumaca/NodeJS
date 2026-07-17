import express from "express";
import { engine } from "express-handlebars";
import { Server } from "socket.io";

import dotenv from "dotenv";
dotenv.config();

import { connectDB } from "./config/database.js";

import productsRouter from "./routes/products.router.js";
import cartsRouter from "./routes/carts.router.js";
import viewsRouter from "./routes/views.router.js";

const app = express();

const PORT = process.env.PORT || 8080;

connectDB();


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

io.on("connection", (socket) => {
    console.log("Cliente conectado");
});