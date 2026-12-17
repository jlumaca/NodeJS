import { Router } from "express";
import passport from "passport";
import { authorize } from "../middlewares/authorization.middleware.js";
import UserRepository from "../repositories/UserRepository.js";
import bcrypt from "bcrypt";
import Cart from "../models/Cart.js";

const router = Router();
const userRepository = new UserRepository();

const authenticated = passport.authenticate("current", { session: false });

// La cuenta da acceso al carrito asignado y a la compra.
function ownerOrAdmin(req, res, next) {
    if (req.user.role === "admin" || req.user._id.equals(req.params.uid)) return next();
    return res.status(403).json({ status: "error", message: "Acceso denegado" });
}

// GET /api/users
router.get("/", authenticated, authorize("admin"), async (req, res) => {
    try {
        const users = await userRepository.getUsers();

        const safeUsers = users.map(user => {
            const userObject = user.toObject();
            delete userObject.password;
            return userObject;
        });

        res.json({
            status: "success",
            payload: safeUsers
        });
    } catch (error) {

        res.status(500).json({
            status: "error",
            message: "Error al obtener los usuarios"
        });
    }
});


// GET /api/users/:uid
router.get("/:uid", authenticated, ownerOrAdmin, async (req, res) => {
    try {
        const { uid } = req.params;

        const user = await userRepository.getUserById(uid);

        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "Usuario no encontrado"
            });
        }

        const userResponse = user.toObject();
        delete userResponse.password;

        res.json({
            status: "success",
            payload: userResponse
        });
    } catch (error) {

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
            password
        } = req.body;

        // Verificar si el email ya existe
        const existingUser = await userRepository.getUserByEmail(email);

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
        const user = await userRepository.createUser({
            first_name,
            last_name,
            email,
            age,
            password: hashedPassword,
            cart: cart._id,
            role: "user"
        });

        // No devolver la contraseña
        const userResponse = user.toObject();
        delete userResponse.password;

        res.status(201).json({
            status: "success",
            payload: userResponse
        });

    } catch (error) {

        res.status(500).json({
            status: "error",
            message: "Error al crear el usuario"
        });
    }
});


// PUT /api/users/:uid
router.put("/:uid", authenticated, ownerOrAdmin, async (req, res) => {
    try {
        const { uid } = req.params;

        const {
            first_name,
            last_name,
            email,
            age,
            password
        } = req.body;

        const updateData = {};

        if (first_name !== undefined) {
            updateData.first_name = first_name;
        }

        if (last_name !== undefined) {
            updateData.last_name = last_name;
        }

        if (email !== undefined) {
            updateData.email = email;
        }

        if (age !== undefined) {
            updateData.age = age;
        }

        if (password !== undefined) {
            updateData.password = bcrypt.hashSync(
                password,
                bcrypt.genSaltSync(10)
            );
        }

        const user = await userRepository.updateUser(
            uid,
            updateData
        );

        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "Usuario no encontrado"
            });
        }

        const userResponse = user.toObject();
        delete userResponse.password;

        res.json({
            status: "success",
            payload: userResponse
        });

    } catch (error) {

        res.status(500).json({
            status: "error",
            message: "Error al actualizar el usuario"
        });
    }
});


// DELETE /api/users/:uid
router.delete("/:uid", authenticated, ownerOrAdmin, async (req, res) => {
    try {
        const { uid } = req.params;

        const user = await userRepository.deleteUser(uid);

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

        res.status(500).json({
            status: "error",
            message: "Error al eliminar el usuario"
        });
    }
});

export default router;