import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const template = await readFile(new URL("../.env.example", import.meta.url), "utf8");
const contents = template.replace(/^(JWT_SECRET|RESET_PASSWORD_SECRET)=$/gm,
    (_, key) => `${key}=${randomBytes(48).toString("hex")}`);
try {
    await writeFile(new URL("../.env", import.meta.url), contents, { flag: "wx", mode: 0o600 });
    console.info("Se creó .env para MongoDB local. Podés cambiar MONGO_URL si usás Atlas.");
} catch (error) {
    if (error.code !== "EEXIST") throw error;
    console.info("Ya existe .env. Se conservó su contenido.");
}
