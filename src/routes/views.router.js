console.log(">>> views.router cargado <<<");
import { Router } from "express";

import Product from "../models/Product.js";
import Cart from "../models/Cart.js";

const router = Router();
console.log("Views Router cargado");
/*=====================================
=            LISTA PRODUCTOS          =
=====================================*/

router.get("/products", async (req, res) => {

    try {
        console.log("Entró a /products");
        let {

            page = 1,

            limit = 10,

            sort,

            query

        } = req.query;

        const filter = {};

        if (query) {

            if (query === "true" || query === "false") {

                filter.status = query === "true";

            } else {

                filter.category = query;

            }

        }

        const options = {

            page,

            limit,

            lean: true

        };

        if (sort === "asc") {

            options.sort = { price: 1 };

        }

        if (sort === "desc") {

            options.sort = { price: -1 };

        }

        const result = await Product.paginate(

            filter,

            options

        );

        res.render("products", {

            title: "Productos",

            products: result.docs,

            hasPrevPage: result.hasPrevPage,

            hasNextPage: result.hasNextPage,

            prevPage: result.prevPage,

            nextPage: result.nextPage,

            page: result.page

        });

    } catch (error) {

        res.status(500).send(error.message);

    }

});

/*=====================================
=          PRODUCTO INDIVIDUAL        =
=====================================*/

router.get("/products/:pid", async (req, res) => {

    try {

        const product = await Product.findById(

            req.params.pid

        ).lean();

        if (!product) {

            return res.status(404).send("Producto no encontrado");

        }

        res.render("product", {

            product

        });

    } catch (error) {

        res.status(400).send(error.message);

    }

});

/*=====================================
=             VER CARRITO             =
=====================================*/

router.get("/carts/:cid", async (req, res) => {

    try {

        const cart = await Cart.findById(

            req.params.cid

        )

        .populate("products.product")

        .lean();

        if (!cart) {

            return res.status(404).send("Carrito no encontrado");

        }

        res.render("cart", {

            cart

        });

    } catch (error) {

        res.status(400).send(error.message);

    }

});

router.get("/test", (req, res) => {
    res.send("Funciona");
});

router.get("/reset-password", (req, res) => {

    const { token } = req.query;

    if (!token) {
        return res.status(400).send(
            "Token de recuperación no proporcionado"
        );
    }

    res.render("resetPassword", {
        token
    });
});

export default router;