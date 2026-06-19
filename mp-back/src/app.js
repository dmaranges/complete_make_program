import express from "express";
import bookRoutes from "./routes/bookRoutes.js";
import cycleRoutes from "./routes/cycleRoutes.js";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import hpp from "hpp";

const app = express();

// app.disable("x-powered-by");
// Un middleware que configura cabeceras HTTP de seguridad (oculta que usas Express, evita clickjacking, etc.).
app.use(helmet());
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
// Para evitar que un bot te haga 10,000 peticiones por segundo.
app.use(limiter);

app.use(express.json()); // Middleware para entender JSON application/json
// Se usa cuando el cliente envía datos desde un formulario HTML común (<form>). Los datos llegan en formato nombre=Leo&edad=25.
app.use(express.urlencoded({ extended: true, limit: "100kb" })); // application/x-www-form-urlencoded
// Si necesitas recibir un string puro, sin formato JSON.
app.use(express.text()); // text/plain
// Útil si estás recibiendo archivos directamente como un chorro de bytes (por ejemplo, una imagen o un PDF sin usar multipart).
app.use(express.raw({ type: "application/octet-stream", limit: "2mb" })); // application/octet-stream

// Evita que te envíen parámetros duplicados que puedan confundir a tu lógica (ej: ?user=admin&user=guest).
// El middleware HPP debe ir después de los body-parsers
app.use(hpp());

// Rutas
app.use("/api/books", bookRoutes);
app.use("/cycles", cycleRoutes);
app.use("/forum", bookRoutes);
app.use("/schedules", bookRoutes);
app.use("/users", bookRoutes);

// Middleware de manejo de errores global
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send("Something broke!");
});

export default app;
