import { Router } from "express";
import UserDTO from "../dto/UserDTO.js";
import passport from "passport";
import jwt from "jsonwebtoken";
import { authorize } from "../middlewares/authorization.middleware.js";
import PasswordRecoveryService from "../services/passwordRecovery.service.js";

const router = Router();
const passwordRecoveryService =
    new PasswordRecoveryService();


router.post(
    "/forgot-password",
    async (req, res) => {

        try {

            const { email } = req.body;

            if (!email) {
                return res.status(400).json({
                    status: "error",
                    message: "El email es obligatorio"
                });
            }

            await passwordRecoveryService
                .sendRecoveryEmail(email);

            res.json({
                status: "success",
                message:
                    "Si el email está registrado, recibirás un enlace de recuperación"
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                status: "error",
                message:
                    "No se pudo procesar la solicitud de recuperación"
            });
        }
    }
);

router.post(
    "/reset-password",
    async (req, res) => {

        try {

            const {
                token,
                password
            } = req.body;

            if (!token || !password) {

                return res.status(400).json({
                    status: "error",
                    message:
                        "Token y contraseña son obligatorios"
                });

            }

            await passwordRecoveryService.resetPassword(
                token,
                password
            );

            res.json({
                status: "success",
                message:
                    "Contraseña actualizada correctamente"
            });

        } catch (error) {

            res.status(400).json({
                status: "error",
                message: error.message
            });

        }

    }
);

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

            const userDTO = new UserDTO(req.user);

            res.json({
                status: "success",
                payload: userDTO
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