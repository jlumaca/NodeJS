let timer;
export function notify(message, failed = false) {
    const feedback = document.getElementById("feedback");
    feedback.textContent = message;
    feedback.classList.toggle("error", failed);
    clearTimeout(timer);
    timer = setTimeout(() => { feedback.textContent = ""; }, 4500);
}

export async function cartRequest(path, method, body) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
    }
    const response = await fetch(`/api/carts${path}`, options);
    const result = await response.json().catch(() => null);
    if (response.status === 401) throw new Error("Tu sesión venció. Iniciá sesión otra vez.");
    if (!response.ok || !result?._id) {
        throw new Error(result?.error || result?.message || "No se pudo actualizar el carrito.");
    }
    return result;
}
