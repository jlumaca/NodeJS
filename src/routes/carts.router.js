import { Router } from "express";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

const router = Router();

/*=========================================
=            Crear carrito                =
=========================================*/

router.post("/", async (req, res) => {

    try {

        const cart = await Cart.create({
            products: []
        });

        res.status(201).json(cart);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});

/*=========================================
=   Obtener carrito con populate          =
=========================================*/

router.get("/:cid", async (req, res) => {

    try {

        const cart = await Cart.findById(req.params.cid)
            .populate("products.product")
            .lean();

        if (!cart) {

            return res.status(404).json({
                error: "Carrito no encontrado"
            });

        }

        res.json(cart);

    } catch {

        res.status(400).json({
            error: "ID inválido"
        });

    }

});

/*=========================================
= Agregar producto al carrito             =
=========================================*/

router.post("/:cid/product/:pid", async (req, res) => {

    try {

        const cart = await Cart.findById(req.params.cid);

        if (!cart) {

            return res.status(404).json({
                error: "Carrito no encontrado"
            });

        }

        const product = await Product.findById(req.params.pid);

        if (!product) {

            return res.status(404).json({
                error: "Producto no encontrado"
            });

        }

        const existingProduct = cart.products.find(
            p => p.product.toString() === req.params.pid
        );

        if (existingProduct) {

            existingProduct.quantity++;

        } else {

            cart.products.push({
                product: req.params.pid,
                quantity: 1
            });

        }

        await cart.save();

        res.json(cart);

    } catch (error) {

        res.status(400).json({
            error: error.message
        });

    }

});

/*=========================================
= Eliminar un producto del carrito        =
=========================================*/

router.delete("/:cid/products/:pid", async (req, res) => {

    try {

        const cart = await Cart.findById(req.params.cid);

        if (!cart) {

            return res.status(404).json({
                error: "Carrito no encontrado"
            });

        }

        cart.products = cart.products.filter(

            p => p.product.toString() !== req.params.pid

        );

        await cart.save();

        res.json(cart);

    } catch (error) {

        res.status(400).json({
            error: error.message
        });

    }

});

/*=========================================
= Reemplazar todos los productos          =
=========================================*/

router.put("/:cid", async (req, res) => {

    try {

        const cart = await Cart.findById(req.params.cid);

        if (!cart) {

            return res.status(404).json({
                error: "Carrito no encontrado"
            });

        }

        cart.products = req.body.products;

        await cart.save();

        res.json(cart);

    } catch (error) {

        res.status(400).json({
            error: error.message
        });

    }

});

/*=========================================
= Actualizar cantidad                     =
=========================================*/

router.put("/:cid/products/:pid", async (req, res) => {

    try {

        const { quantity } = req.body;

        const cart = await Cart.findById(req.params.cid);

        if (!cart) {

            return res.status(404).json({
                error: "Carrito no encontrado"
            });

        }

        const product = cart.products.find(

            p => p.product.toString() === req.params.pid

        );

        if (!product) {

            return res.status(404).json({
                error: "Producto no encontrado"
            });

        }

        product.quantity = quantity;

        await cart.save();

        res.json(cart);

    } catch (error) {

        res.status(400).json({
            error: error.message
        });

    }

});

/*=========================================
= Vaciar carrito                          =
=========================================*/

router.delete("/:cid", async (req, res) => {

    try {

        const cart = await Cart.findById(req.params.cid);

        if (!cart) {

            return res.status(404).json({
                error: "Carrito no encontrado"
            });

        }

        cart.products = [];

        await cart.save();

        res.json(cart);

    } catch (error) {

        res.status(400).json({
            error: error.message
        });

    }

});

export default router;