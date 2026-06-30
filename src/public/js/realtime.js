const socket = io();

const form = document.getElementById("productForm");

const list = document.getElementById("productsList");


form.addEventListener("submit", (e) => {

    e.preventDefault();

    const product = {

        title: document.getElementById("title").value,

        description: document.getElementById("description").value,

        code: document.getElementById("code").value,

        price: Number(document.getElementById("price").value),

        status: true,

        stock: Number(document.getElementById("stock").value),

        category: document.getElementById("category").value,

        thumbnails: []

    };

    socket.emit("newProduct", product);

    form.reset();

});

list.addEventListener("click", (e) => {

    if (e.target.classList.contains("deleteBtn")) {

        socket.emit(
            "deleteProduct",
            e.target.dataset.id
        );

    }

});


socket.on("updateProducts", (products) => {

    list.innerHTML = "";

    products.forEach(product => {

        list.innerHTML += `

<li>

<b>${product.title}</b>

-

$${product.price}

<button
class="deleteBtn"
data-id="${product.id}">

Eliminar

</button>

</li>

`;

    });

});