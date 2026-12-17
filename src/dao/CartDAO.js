import Cart from "../models/Cart.js";

class CartDAO {

    async create() {
        return await Cart.create({
            products: []
        });
    }

    async getById(id) {
        return await Cart.findById(id);
    }

    async getByIdPopulated(id) {
        return await Cart.findById(id)
            .populate("products.product");
    }

    async save(cart) {
        return await cart.save();
    }

    async updateProducts(id, products) {
        return await Cart.findByIdAndUpdate(
            id,
            { products },
            {
                returnDocument: "after",
                runValidators: true
            }
        );
    }
}

export default CartDAO;