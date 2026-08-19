import express from "express";
import { engine } from "express-handlebars";
import { Server } from "socket.io";

import dotenv from "dotenv";
dotenv.config();

import cookieParser from "cookie-parser";
import passport from "passport";

import { connectDB } from "./config/database.js";

import passportConfig from "./config/passport.config.js";

import productsRouter from "./routes/products.router.js";
import cartsRouter from "./routes/carts.router.js";
import viewsRouter from "./routes/views.router.js";
import usersRouter from "./routes/users.router.js";
import sessionsRouter from "./routes/sessions.router.js";

const app = express();

passportConfig();

const PORT = process.env.PORT || 8080;

connectDB();


app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// app.use(express.static("./src/public"));

app.engine("handlebars", engine());
app.set("view engine", "handlebars");
app.set("views", "./src/views");

app.use("/", viewsRouter);
app.use("/api/products", productsRouter);
app.use("/api/carts", cartsRouter);
app.use("/api/users", usersRouter);
app.use("/api/sessions", sessionsRouter);

const httpServer = app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
});

export const io = new Server(httpServer);

io.on("connection", (socket) => {
    console.log("Cliente conectado");
});