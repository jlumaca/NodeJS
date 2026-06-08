import fs from "fs/promises";

export default class CartManager {
    constructor(path) {
        this.path = path;
    }

    async getCarts() {
        try {
            const data = await fs.readFile(this.path, "utf-8");
            return JSON.parse(data);
        } catch {
            return [];
        }
    }

    async createCart() {
        const carts = await this.getCarts();

        const newId =
            carts.length > 0
                ? Math.max(...carts.map(c => c.id)) + 1
                : 1;

        const cart = {
            id: newId,
            products: []
        };

        carts.push(cart);

        await fs.writeFile(
            this.path,
            JSON.stringify(carts, null, 2)
        );

        return cart;
    }

    async getCartById(id) {
        const carts = await this.getCarts();

        return carts.find(
            c => c.id === Number(id)
        );
    }

    async addProductToCart(cid, pid) {
        const carts = await this.getCarts();

        const cart = carts.find(
            c => c.id === Number(cid)
        );

        if (!cart) return null;

        const existingProduct =
            cart.products.find(
                p => p.product === Number(pid)
            );

        if (existingProduct) {
            existingProduct.quantity++;
        } else {
            cart.products.push({
                product: Number(pid),
                quantity: 1
            });
        }

        await fs.writeFile(
            this.path,
            JSON.stringify(carts, null, 2)
        );

        return cart;
    }
}