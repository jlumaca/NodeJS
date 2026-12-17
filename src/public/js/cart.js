import { cartRequest, notify } from "./cartButton.js";

const cartId = document.getElementById("cart").dataset.cart;
const buttons = document.querySelectorAll("button");

async function updateCart(method, productId, body) {
    buttons.forEach(button => { button.disabled = true; });
    try {
        const path = productId ? `/${cartId}/products/${productId}` : `/${cartId}`;
        await cartRequest(path, method, body);
        window.location.reload();
    } catch (error) {
        notify(error.message, true);
        buttons.forEach(button => { button.disabled = false; });
    }
}

document.getElementById("clearCart")?.addEventListener("click", () => {
    if (window.confirm("¿Vaciar todo el carrito?")) updateCart("DELETE");
});
document.querySelectorAll(".deleteProduct").forEach(button => {
    button.addEventListener("click", () => updateCart("DELETE", button.dataset.product));
});
document.querySelectorAll(".quantity").forEach(form => {
    form.addEventListener("submit", event => {
        event.preventDefault();
        const product = form.closest("[data-product]").dataset.product;
        updateCart("PUT", product, { quantity: form.elements.quantity.valueAsNumber });
    });
});
