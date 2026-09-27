import crypto from "crypto";

import CartRepository from "../repositories/CartRepository.js";
import ProductRepository from "../repositories/ProductRepository.js";
import TicketRepository from "../repositories/TicketRepository.js";

class PurchaseService {

    constructor() {
        this.cartRepository = new CartRepository();
        this.productRepository = new ProductRepository();
        this.ticketRepository = new TicketRepository();
    }

    async purchase(cartId, user) {

        const cart =
            await this.cartRepository.getCartByIdPopulated(cartId);

        if (!cart) {
            throw new Error("Carrito no encontrado");
        }

        if (cart.products.length === 0) {
            throw new Error("El carrito está vacío");
        }

        const purchasedProducts = [];
        const unavailableProducts = [];

        let total = 0;

        for (const item of cart.products) {

            const product = item.product;
            const quantity = item.quantity;

            if (!product) {
                unavailableProducts.push({
                    product: null,
                    quantity,
                    reason: "Producto inexistente"
                });

                continue;
            }

            if (product.stock >= quantity) {

                product.stock -= quantity;

                await this.productRepository.updateProduct(
                    product._id,
                    {
                        stock: product.stock
                    }
                );

                total += product.price * quantity;

                purchasedProducts.push({
                    product: product._id,
                    title: product.title,
                    quantity,
                    unitPrice: product.price,
                    subtotal: product.price * quantity
                });

            } else {

                unavailableProducts.push({
                    product: product._id,
                    title: product.title,
                    requested: quantity,
                    available: product.stock,
                    reason: "Stock insuficiente"
                });
            }
        }

        let ticket = null;

        if (purchasedProducts.length > 0) {

            ticket = await this.ticketRepository.createTicket({
                code: crypto.randomUUID(),
                amount: total,
                purchaser: user.email
            });

        }

        /*
         * Solo permanecen en el carrito aquellos productos
         * que no pudieron comprarse.
         */
        const unavailableIds = unavailableProducts
            .filter(item => item.product)
            .map(item => item.product.toString());

        cart.products = cart.products.filter(item => {

            if (!item.product) {
                return false;
            }

            return unavailableIds.includes(
                item.product._id.toString()
            );
        });

        await this.cartRepository.saveCart(cart);

        return {
            ticket,
            purchasedProducts,
            unavailableProducts
        };
    }
}

export default PurchaseService;