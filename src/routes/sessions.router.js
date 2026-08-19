import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import { authorize } from "../middlewares/authorization.middleware.js";

const router = Router();

router.post(
    "/login",
    passport.authenticate("login", { session: false }),
    async (req, res) => {

        try {

            const user = req.user;

            const token = jwt.sign(
                {
                    id: user._id,
                    email: user.email,
                    role: user.role
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "1h"
                }
            );

            res.cookie("jwt", token, {
                httpOnly: true,
                maxAge: 60 * 60 * 1000,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict"
            });
            

            res.json({
                status: "success",
                message: "Login exitoso"
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                status: "error",
                message: "Error al realizar el login"
            });
        }
    }
);

router.get(
    "/current",
    passport.authenticate("current", { session: false }),
    async (req, res) => {

        try {

            const user = req.user.toObject();

            // Nunca devolver la contraseña
            delete user.password;

            res.json({
                status: "success",
                payload: user
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                status: "error",
                message: "Error al obtener el usuario actual"
            });
        }
    }
);

router.get(
    "/admin",
    passport.authenticate("current", { session: false }),
    authorize("admin"),
    (req, res) => {

        res.json({
            status: "success",
            message: "Tenés permisos de administrador",
            user: req.user
        });

    }
);

export default router;