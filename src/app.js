import dotenv from "dotenv";
import { Server } from "socket.io";
import { connectDB } from "./config/database.js";

dotenv.config({ quiet: true });
if (!process.env.JWT_SECRET || !process.env.MONGO_URL) {
    console.error("Falta MONGO_URL o JWT_SECRET. Revisá .env o usá npm run demo.");
    process.exit(1);
}

// Los módulos de correo y autenticación leen el entorno al inicializarse.
const { createApp } = await import("./server.js");
try {
    await connectDB();
} catch {
    console.error("No se pudo conectar a MongoDB. Revisá MONGO_URL y el acceso al servidor.");
    process.exit(1);
}
const app = createApp();
const httpServer = app.listen(process.env.PORT || 8080, () => {
    console.info(`Catálogo en http://localhost:${httpServer.address().port}/products`);
});
export const io = new Server(httpServer);
