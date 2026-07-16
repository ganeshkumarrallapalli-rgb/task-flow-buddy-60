// Express entry point.
// Run: `npm start`  (http://localhost:5000)

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const routes = require("./routes");

const app = express();

// CORS — allow the frontend origin(s) from .env
const origins = (process.env.CORS_ORIGIN || "*").split(",").map((s) => s.trim());
app.use(cors({ origin: origins.length === 1 && origins[0] === "*" ? true : origins }));

app.use(express.json({ limit: "5mb" }));

app.get("/", (_req, res) =>
  res.json({ ok: true, name: "Task Management API", version: "1.0.0" })
);

app.use("/", routes);

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));