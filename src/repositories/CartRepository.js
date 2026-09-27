import CartDAO from "../dao/CartDAO.js";

class CartRepository {

    constructor() {
        this.dao = new CartDAO();
    }

    async createCart() {
        return await this.dao.create();
    }

    async getCartById(id) {
        return await this.dao.getById(id);
    }

    async getCartByIdPopulated(id) {
        return await this.dao.getByIdPopulated(id);
    }

    async saveCart(cart) {
        return await this.dao.save(cart);
    }

    async updateCartProducts(id, products) {
        return await this.dao.updateProducts(
            id,
            products
        );
    }

    async emptyCart(id) {
        return await this.dao.updateProducts(
            id,
            []
        );
    }
}

export default CartRepository;