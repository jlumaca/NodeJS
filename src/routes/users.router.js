import { Router } from "express";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import Cart from "../models/Cart.js";

const router = Router();

// GET /api/users
router.get("/", async (req, res) => {
    try {
        const users = await User.find().select("-password");

        res.json({
            status: "success",
            payload: users
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: "error",
            message: "Error al obtener los usuarios"
        });
    }
});


// GET /api/users/:uid
router.get("/:uid", async (req, res) => {
    try {
        const { uid } = req.params;

        const user = await User.findById(uid).select("-password");

        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "Usuario no encontrado"
            });
        }

        res.json({
            status: "success",
            payload: user
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: "error",
            message: "Error al obtener el usuario"
        });
    }
});


// POST /api/users
router.post("/", async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            age,
            password,
            role
        } = req.body;

        // Verificar si el email ya existe
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                status: "error",
                message: "El email ya está registrado"
            });
        }

        // Encriptar contraseña
        const hashedPassword = bcrypt.hashSync(
            password,
            bcrypt.genSaltSync(10)
        );

        // Crear carrito para el usuario
        const cart = await Cart.create({
            products: []
        });

        // Crear usuario
        const user = await User.create({
            first_name,
            last_name,
            email,
            age,
            password: hashedPassword,
            cart: cart._id,
            role: role || "user"
        });

        // No devolver la contraseña
        const userResponse = user.toObject();
        delete userResponse.password;

        res.status(201).json({
            status: "success",
            payload: userResponse
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: "error",
            message: "Error al crear el usuario"
        });
    }
});


// PUT /api/users/:uid
router.put("/:uid", async (req, res) => {
    try {
        const { uid } = req.params;

        const updateData = { ...req.body };

        // Si se modifica la contraseña,
        // debemos volver a encriptarla.
        if (updateData.password) {
            updateData.password = bcrypt.hashSync(
                updateData.password,
                bcrypt.genSaltSync(10)
            );
        }

        const user = await User.findByIdAndUpdate(
            uid,
            updateData,
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "Usuario no encontrado"
            });
        }

        res.json({
            status: "success",
            payload: user
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: "error",
            message: "Error al actualizar el usuario"
        });
    }
});


// DELETE /api/users/:uid
router.delete("/:uid", async (req, res) => {
    try {
        const { uid } = req.params;

        const user = await User.findByIdAndDelete(uid);

        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "Usuario no encontrado"
            });
        }

        res.json({
            status: "success",
            message: "Usuario eliminado correctamente"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: "error",
            message: "Error al eliminar el usuario"
        });
    }
});

export default router;