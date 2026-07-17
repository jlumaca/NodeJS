const button = document.getElementById("addCart");

button.addEventListener("click", async () => {

    try {

        let cartId = localStorage.getItem("cartId");
        if (!cartId) {

            const cartResponse = await fetch("/api/carts", {
                method: "POST"
            });

            const cart = await cartResponse.json();

            cartId = cart._id;

            localStorage.setItem("cartId", cartId);

            console.log("Carrito creado:", cartId);

        }

        const productId = button.dataset.id;

        const response = await fetch(

            `/api/carts/${cartId}/product/${productId}`,

            {
                method: "POST"
            }

        );

        const data = await response.json();

        if (response.ok) {

            alert("Producto agregado al carrito.");

            console.log(data);

        } else {

            alert(data.error);

        }

    } catch (error) {

        console.error(error);

        alert("Ocurrió un error.");

    }

});