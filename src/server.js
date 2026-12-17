import express from "express";
import { engine } from "express-handlebars";
import { join } from "node:path";
import cookieParser from "cookie-parser";
import passport from "passport";
import passportConfig from "./config/passport.config.js";
import productsRouter from "./routes/products.router.js";
import cartsRouter from "./routes/carts.router.js";
import viewsRouter from "./routes/views.router.js";
import usersRouter from "./routes/users.router.js";
import sessionsRouter from "./routes/sessions.router.js";

// Crear Express por separado permite probar las rutas sin abrir un puerto fijo.
export function createApp() {
    const app = express();
    passportConfig();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser(process.env.JWT_SECRET));
    app.use(passport.initialize());
    app.use(express.static(join(import.meta.dirname, "public")));

    app.engine("handlebars", engine({
        helpers: { money: amount => Number(amount).toLocaleString("es-UY", { maximumFractionDigits: 2 }) }
    }));
    app.set("view engine", "handlebars");
    app.set("views", join(import.meta.dirname, "views"));

    app.use("/", viewsRouter);
    app.use("/api/products", productsRouter);
    app.use("/api/carts", cartsRouter);
    app.use("/api/users", usersRouter);
    app.use("/api/sessions", sessionsRouter);

    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        const status = err.type === "entity.parse.failed" ? 400 : 500;
        const error = status === 400 ? "JSON inválido" : "Error interno del servidor";
        if (req.path.startsWith("/api/")) return res.status(status).json({ status: "error", error });
        res.status(status).type("text").send(error);
    });
    return app;
}
