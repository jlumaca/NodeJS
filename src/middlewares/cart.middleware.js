import passport from "passport";
import mongoose from "mongoose";
import Cart from "../models/Cart.js";

export function validId(id) {
    return typeof id === "string" && mongoose.isObjectIdOrHexString(id);
}

// Una sesión inválida no se convierte silenciosamente en una sesión de invitado.
export function optionalSession(req, res, next) {
    if (!req.cookies.jwt) return next();
    passport.authenticate("current", { session: false })(req, res, next);
}

// La API y la vista verifican al mismo propietario, incluso al consultar por ID.
export async function loadCart(req, res, next) {
    const { cid, pid } = req.params;
    if (!validId(cid) || (pid !== undefined && !validId(pid))) {
        return res.status(400).json({ error: "ID inválido" });
    }

    const cart = await Cart.findById(cid).select("+guestId");
    if (!cart) return res.status(404).json({ error: "Carrito no encontrado" });

    const owner = req.user
        ? req.user.role === "user" && cart._id.equals(req.user.cart)
        : cart.guestId && cart.guestId === req.signedCookies.guestId;
    if (!owner) return res.status(403).json({ error: "Este carrito pertenece a otra sesión" });

    req.cart = cart;
    next();
}

export async function currentCartId(req) {
    if (req.user) return req.user.role === "user" ? req.user.cart : null;
    const { guestId } = req.signedCookies;
    if (!guestId) return null;
    const latest = await Cart.findOne({ guestId }).sort({ _id: -1 }).select("_id").lean();
    return latest?._id;
}
