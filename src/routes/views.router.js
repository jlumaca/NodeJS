import { Router } from "express";
import Product from "../models/Product.js";
import { getCatalog } from "../services/catalog.service.js";
import { currentCartId, loadCart, optionalSession, validId } from "../middlewares/cart.middleware.js";

const router = Router();

router.get("/", (req, res) => res.redirect("/products"));

// La vista utiliza el último carrito creado por este invitado o el de su cuenta.
async function catalogContext(req, res, next) {
    res.locals.cartId = await currentCartId(req);
    res.locals.isAdmin = req.user?.role === "admin";
    res.locals.catalog = true;
    res.set("Cache-Control", "private, no-store");
    next();
}

router.get("/products", optionalSession, catalogContext, async (req, res) => {
    try {
        const { pagination, filters } = await getCatalog(req.query, "/products");
        res.render("products", {
            title: "Productos", ...pagination, filters,
            categories: await Product.distinct("category"),
            products: pagination.payload,
            ascending: filters.sort === "asc",
            descending: filters.sort === "desc"
        });
    } catch (error) {
        if (error.status === 400) return res.status(400).type("text").send(error.message);
        throw error;
    }
});

router.get("/products/:pid", optionalSession, catalogContext, async (req, res) => {
    if (!validId(req.params.pid)) return res.status(400).send("ID inválido");
    const product = await Product.findById(req.params.pid).lean();
    if (!product) return res.status(404).send("Producto no encontrado");
    res.render("product", { title: product.title, product });
});

router.get("/carts/:cid", optionalSession, loadCart, async (req, res) => {
    // Conservar el ID para permitir quitar una referencia si el producto se dio de baja.
    const ids = req.cart.products.map(line => line.product.toString());
    await req.cart.populate("products.product");
    const products = req.cart.products.map((line, index) => ({
        productId: ids[index],
        product: line.product?.toObject(),
        quantity: line.quantity,
        subtotal: (line.product?.price ?? 0) * line.quantity
    }));
    const total = products.reduce((sum, line) => sum + line.subtotal, 0);
    res.set("Cache-Control", "private, no-store");
    res.render("cart", { title: "Mi carrito", cart: { _id: req.cart.id, products }, total });
});

router.get("/reset-password", (req, res) => {
    const { token } = req.query;
    if (!token) return res.status(400).send("Token de recuperación no proporcionado");
    res.render("resetPassword", { title: "Restablecer contraseña", token });
});

export default router;
