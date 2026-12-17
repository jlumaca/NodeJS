import { Router } from "express";
import passport from "passport";

import ProductRepository from "../repositories/ProductRepository.js";
import { getCatalog } from "../services/catalog.service.js";
import { authorize } from "../middlewares/authorization.middleware.js";

const router = Router();

const productRepository = new ProductRepository();

router.get("/", async (req, res) => {
    try {
        const { pagination } = await getCatalog(req.query, "/api/products");
        res.json(pagination);
    } catch (error) {
        const invalidQuery = error.status === 400;
        res.status(invalidQuery ? 400 : 500).json({
            status: "error",
            error: invalidQuery ? error.message : "No se pudieron obtener los productos"
        });
    }
});

router.get("/:pid", async (req, res) => {

    try {

        const product = await productRepository.getProductById(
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

router.post(
    "/",
    passport.authenticate("current", { session: false }),
    authorize("admin"),
    async (req, res) => {

        try {

            const product =
                await productRepository.createProduct(req.body);

            res.status(201).json(product);

        } catch (error) {

            res.status(400).json({
                error: error.message
            });

        }

    }
);


router.put(
    "/:pid",
    passport.authenticate("current", { session: false }),
    authorize("admin"),
    async (req, res) => {

        try {

            const product =
                await productRepository.updateProduct(
                    req.params.pid,
                    req.body
                );

            if (!product) {
                return res.status(404).json({
                    error: "Producto no encontrado"
                });
            }

            res.json(product);

        } catch (error) {

            res.status(400).json({
                error: error.message
            });

        }

    }
);


router.delete(
    "/:pid",
    passport.authenticate("current", { session: false }),
    authorize("admin"),
    async (req, res) => {

        try {

            const product =
                await productRepository.deleteProduct(
                    req.params.pid
                );

            if (!product) {
                return res.status(404).json({
                    error: "Producto no encontrado"
                });
            }

            res.json({
                message: "Producto eliminado"
            });

        } catch (error) {

            res.status(400).json({
                error: error.message
            });

        }

    }
);

export default router;