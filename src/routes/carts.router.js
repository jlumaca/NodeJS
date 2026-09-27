import { Router } from "express";
import passport from "passport";
import { authorize } from "../middlewares/authorization.middleware.js";
import CartRepository from "../repositories/CartRepository.js";
import ProductRepository from "../repositories/ProductRepository.js";
import PurchaseService from "../services/purchase.service.js";
const purchaseService = new PurchaseService();
const cartRepository = new CartRepository();
const productRepository = new ProductRepository();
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

router.post(
    "/:cid/product/:pid",
    passport.authenticate("current", { session: false }),
    authorize("user"),
    async (req, res) => {

        try {

            const { cid, pid } = req.params;

            if (req.user.cart.toString() !== cid) {
                return res.status(403).json({
                    status: "error",
                    message: "No podés modificar el carrito de otro usuario"
                });
            }

            const cart =
                await cartRepository.getCartById(cid);

            if (!cart) {
                return res.status(404).json({
                    error: "Carrito no encontrado"
                });
            }

            const product =
                await productRepository.getProductById(pid);

            if (!product) {
                return res.status(404).json({
                    error: "Producto no encontrado"
                });
            }

            const existingProduct = cart.products.find(
                p => p.product.toString() === pid
            );

            if (existingProduct) {

                existingProduct.quantity++;

            } else {

                cart.products.push({
                    product: pid,
                    quantity: 1
                });

            }

            await cartRepository.saveCart(cart);

            res.json(cart);

        } catch (error) {

            res.status(400).json({
                error: error.message
            });

        }

    }
);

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

        const cart =
            await cartRepository.updateCartProducts(
                cid,
                products
            );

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


router.post(
    "/:cid/purchase",
    passport.authenticate("current", { session: false }),
    authorize("user"),
    async (req, res) => {

        try {

            const { cid } = req.params;

            /*
             * El usuario solamente puede comprar
             * su propio carrito.
             */
            if (req.user.cart.toString() !== cid) {

                return res.status(403).json({
                    status: "error",
                    message: "No podés comprar el carrito de otro usuario"
                });

            }

            const result =
                await purchaseService.purchase(
                    cid,
                    req.user
                );

            res.json({
                status: "success",
                message: result.unavailableProducts.length > 0
                    ? "Compra realizada parcialmente"
                    : "Compra realizada correctamente",
                payload: result
            });

        } catch (error) {

            res.status(400).json({
                status: "error",
                message: error.message
            });

        }

    }
);

export default router;