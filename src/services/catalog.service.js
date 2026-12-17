import ProductRepository from "../repositories/ProductRepository.js";

const productRepository = new ProductRepository();

function badRequest(message) {
    return Object.assign(new Error(message), { status: 400 });
}

function positiveInteger(value, name, fallback) {
    if (value === undefined) return fallback;

    const number = Number(value);
    if (typeof value !== "string" || !/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1) {
        throw badRequest(`El parámetro ${name} debe ser un único entero positivo`);
    }
    return number;
}

// La API y la vista usan los mismos filtros, pero enlazan a rutas distintas.
export async function getCatalog(params, basePath) {
    const page = positiveInteger(params.page, "page", 1);
    const limit = positiveInteger(params.limit, "limit", 10);
    const { query = "", sort = "" } = params;

    if (!Number.isSafeInteger((page - 1) * limit)) {
        throw badRequest("La combinación de page y limit es demasiado grande");
    }
    if (typeof query !== "string") {
        throw badRequest("El parámetro query debe tener un único valor");
    }
    if (!["", "asc", "desc"].includes(sort)) {
        throw badRequest("Usá un único valor asc o desc para sort");
    }

    const filter = {};
    if (query === "true" || query === "false") {
        filter.status = query === "true";
    } else if (query) {
        filter.category = query;
    }

    const options = { page, limit, lean: true };
    if (sort) {
        // Desempatar por ID mantiene el orden entre páginas con precios iguales.
        options.sort = { price: sort === "asc" ? 1 : -1, _id: 1 };
    }

    const result = await productRepository.getProducts(filter, options);

    function pageLink(target) {
        const search = new URLSearchParams({ page: target, limit });
        if (query) search.set("query", query);
        if (sort) search.set("sort", sort);
        return `${basePath}?${search}`;
    }

    return {
        filters: { query, sort, limit },
        pagination: {
            status: "success",
            payload: result.docs,
            totalPages: result.totalPages,
            prevPage: result.prevPage,
            nextPage: result.nextPage,
            page: result.page,
            hasPrevPage: result.hasPrevPage,
            hasNextPage: result.hasNextPage,
            prevLink: result.hasPrevPage ? pageLink(result.prevPage) : null,
            nextLink: result.hasNextPage ? pageLink(result.nextPage) : null
        }
    };
}
