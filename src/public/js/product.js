import { cartRequest, notify } from "./cartButton.js";

const viewCart = document.getElementById("viewCart");
const addButtons = document.querySelectorAll(".add-product:not(:disabled)");
const controls = [viewCart, ...addButtons].filter(Boolean);

async function useCart(productId) {
    controls.forEach(button => { button.disabled = true; });
    try {
        if (!viewCart.dataset.cart) {
            const cart = await cartRequest("", "POST", { reuse: true });
            viewCart.dataset.cart = cart._id;
        }
        const id = viewCart.dataset.cart;
        if (!productId) {
            window.location.assign(`/carts/${id}`);
            return;
        }
        const cart = await cartRequest(`/${id}/product/${productId}`, "POST");
        const units = cart.products.reduce((total, line) => total + line.quantity, 0);
        notify(`Producto agregado al carrito. Unidades en total: ${units}.`);
    } catch (error) {
        notify(error.message, true);
    } finally {
        controls.forEach(button => { button.disabled = false; });
    }
}

viewCart?.addEventListener("click", () => useCart());
addButtons.forEach(button => button.addEventListener("click", () => useCart(button.dataset.id)));
