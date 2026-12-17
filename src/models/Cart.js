import mongoose from "mongoose";

const cartSchema = new mongoose.Schema(
    {
        // Solo se asigna a carritos de invitado. No forma parte de la respuesta pública.
        guestId: { type: String, index: true, sparse: true, select: false },
        products: [{
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
                required: true
            },
            quantity: {
                type: Number,
                default: 1,
                required: true,
                min: 1,
                validate: Number.isSafeInteger
            }
        }]
    },
    {
        timestamps: true,
        optimisticConcurrency: true,
        toJSON: { transform: (_doc, result) => { delete result.guestId; } }
    }
);

export default mongoose.model("Cart", cartSchema);
