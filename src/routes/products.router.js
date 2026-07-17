import { Router } from "express";
import Product from "../models/Product.js";

const router = Router();

/*
GET /api/products

Query Params:

?page=1
?limit=10
?sort=asc
?query=Tecnologia

*/

router.get("/", async (req, res) => {

    try {

        let {
            limit = 10,
            page = 1,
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

            options.sort = {
                price: 1
            };

        }

        if (sort === "desc") {

            options.sort = {
                price: -1
            };

        }

        const result = await Product.paginate(
            filter,
            options
        );

        res.json({

            status: "success",

            payload: result.docs,

            totalPages: result.totalPages,

            prevPage: result.prevPage,

            nextPage: result.nextPage,

            page: result.page,

            hasPrevPage: result.hasPrevPage,

            hasNextPage: result.hasNextPage,

            prevLink: result.hasPrevPage
                ? `/api/products?page=${result.prevPage}`
                : null,

            nextLink: result.hasNextPage
                ? `/api/products?page=${result.nextPage}`
                : null

        });

    } catch (error) {

        res.status(500).json({

            status: "error",

            error: error.message

        });

    }

});


router.get("/:pid", async (req, res) => {

    try {

        const product = await Product.findById(
            req.params.pid
        );

        if (!product) {

            return res.status(404).json({

                error: "Producto no encontrado"

            });

        }

        res.json(product);

    } catch {

        res.status(400).json({

            error: "ID inválido"

        });

    }

});

router.post("/", async (req, res) => {

    try {

        const product =
            await Product.create(req.body);

        res.status(201).json(product);

    } catch (error) {

        res.status(400).json({

            error: error.message

        });

    }

});


router.put("/:pid", async (req, res) => {

    try {

        const product =
            await Product.findByIdAndUpdate(

                req.params.pid,

                req.body,

                { new: true }

            );

        res.json(product);

    } catch (error) {

        res.status(400).json({

            error: error.message

        });

    }

});


router.delete("/:pid", async (req, res) => {

    try {

        await Product.findByIdAndDelete(
            req.params.pid
        );

        res.json({

            message: "Producto eliminado"

        });

    } catch {

        res.status(400).json({

            error: "ID inválido"

        });

    }

});

export default router;