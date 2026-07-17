const buttons = document.querySelectorAll(".deleteProduct");

const cartId = window.location.pathname.split("/")[2];

const clearButton = document.getElementById("clearCart");

if (clearButton) {

    clearButton.addEventListener("click", async () => {

        if (!confirm("¿Deseas vaciar el carrito?")) {
            return;
        }

        const response = await fetch(
            `/api/carts/${cartId}`,
            {
                method: "DELETE"
            }
        );

        if (response.ok) {
            location.reload();
        } else {
            alert("No se pudo vaciar el carrito.");
        }

    });

}

buttons.forEach(button => {

    button.addEventListener("click", async () => {

        const productId = button.dataset.product;

        const response = await fetch(

            `/api/carts/${cartId}/products/${productId}`,

            {

                method: "DELETE"

            }

        );

        if (response.ok) {

            location.reload();

        } else {

            alert("No se pudo eliminar el producto.");

        }

    });

});