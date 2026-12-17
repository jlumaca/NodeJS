import { Router } from "express";
import { randomUUID } from "node:crypto";
import passport from "passport";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { authorize } from "../middlewares/authorization.middleware.js";
import { loadCart, optionalSession, validId } from "../middlewares/cart.middleware.js";
import PurchaseService from "../services/purchase.service.js";

const router = Router();
const purchaseService = new PurchaseService();
const validQuantity = value => Number.isSafeInteger(value) && value > 0;

router.post("/", optionalSession, async (req, res) => {
    // El alta de usuario ya crea un carrito. Nunca se reemplaza por uno de invitado.
    if (req.user) {
        if (req.user.role !== "user") return res.status(403).json({ error: "Se requiere rol de usuario" });
        const cart = await Cart.findById(req.user.cart);
        if (!cart) return res.status(404).json({ error: "Carrito no encontrado" });
        return res.json(cart);
    }

    // Una pestaña abierta antes de crear el carrito puede seguir sin data-cart.
    if (req.body?.reuse === true && req.signedCookies.guestId) {
        const current = await Cart.findOne({ guestId: req.signedCookies.guestId }).sort({ _id: -1 });
        if (current) return res.json(current);
    }
    const guestId = req.signedCookies.guestId || randomUUID();
    const cart = await Cart.create({ guestId, products: [] });
    res.cookie("guestId", guestId, {
        signed: true, httpOnly: true, sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
    res.status(201).json(cart);
});

router.get("/:cid", optionalSession, loadCart, async (req, res) => {
    await req.cart.populate("products.product");
    res.json(req.cart);
});

// Se conserva la ruta singular de la preentrega. El plural es un alias.
router.post(["/:cid/product/:pid", "/:cid/products/:pid"], optionalSession, loadCart, async (req, res) => {
    const { pid } = req.params;
    if (!await Product.exists({ _id: pid })) {
        return res.status(404).json({ error: "Producto no encontrado" });
    }
    const item = req.cart.products.find(line => line.product.equals(pid));
    if (item) item.quantity += 1;
    else req.cart.products.push({ product: pid, quantity: 1 });
    res.json(await req.cart.save());
});

router.delete("/:cid/products/:pid", optionalSession, loadCart, async (req, res) => {
    const index = req.cart.products.findIndex(line => line.product.equals(req.params.pid));
    if (index === -1) return res.status(404).json({ error: "Producto ausente del carrito" });
    req.cart.products.splice(index, 1);
    res.json(await req.cart.save());
});

router.put("/:cid", optionalSession, loadCart, async (req, res) => {
    // loadCart ya obtuvo el carrito de req.params.cid. Validar todo antes de guardar.
    const products = req.body?.products;
    if (!Array.isArray(products)) {
        return res.status(400).json({ error: "Se requiere un arreglo products" });
    }
    const ids = new Set();
    const replacement = [];
    for (const item of products) {
        if (!validId(item?.product) || !validQuantity(item.quantity)) {
            return res.status(400).json({ error: "Cada producto requiere un ID y una cantidad entera positiva" });
        }
        const product = item.product.toLowerCase();
        if (ids.has(product)) return res.status(400).json({ error: "Hay productos repetidos" });
        ids.add(product);
        replacement.push({ product, quantity: item.quantity });
    }
    if (ids.size && await Product.countDocuments({ _id: { $in: [...ids] } }) !== ids.size) {
        return res.status(404).json({ error: "Uno o más productos no existen" });
    }
    req.cart.products = replacement;
    res.json(await req.cart.save());
});

router.put("/:cid/products/:pid", optionalSession, loadCart, async (req, res) => {
    const quantity = req.body?.quantity;
    if (!validQuantity(quantity)) {
        return res.status(400).json({ error: "quantity debe ser un entero positivo" });
    }
    const item = req.cart.products.find(line => line.product.equals(req.params.pid));
    if (!item) return res.status(404).json({ error: "Producto ausente del carrito" });
    item.quantity = quantity;
    res.json(await req.cart.save());
});

router.delete("/:cid", optionalSession, loadCart, async (req, res) => {
    req.cart.products = [];
    res.json(await req.cart.save());
});

// La compra con ticket sigue reservada al titular autenticado.
router.post("/:cid/purchase", passport.authenticate("current", { session: false }),
    authorize("user"), loadCart, async (req, res) => {
        try {
            const result = await purchaseService.purchase(req.params.cid, req.user);
            res.json({
                status: "success",
                message: result.unavailableProducts.length
                    ? "Compra realizada parcialmente" : "Compra realizada correctamente",
                payload: result
            });
        } catch (error) {
            if (error.message === "El carrito está vacío") {
                return res.status(400).json({ status: "error", message: error.message });
            }
            throw error;
        }
    }
);

router.use((error, req, res, next) => {
    if (error.name === "VersionError") {
        return res.status(409).json({ error: "El carrito cambió. Actualizá la página e intentá de nuevo." });
    }
    if (error.name === "ValidationError") {
        return res.status(400).json({ error: "Revisá los productos y sus cantidades" });
    }
    next(error);
});

export default router;
