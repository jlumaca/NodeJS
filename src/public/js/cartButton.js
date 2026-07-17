const button = document.getElementById("viewCart");

if (button) {

    button.addEventListener("click", () => {

        const cartId = localStorage.getItem("cartId");

        if (!cartId) {

            alert("Todavía no has creado un carrito.");

            return;

        }

        window.location.href = `/carts/${cartId}`;

    });

}