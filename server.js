const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const publicPath = path.join(__dirname, "public");

app.disable("x-powered-by");
app.use(express.static(publicPath));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "music-service" });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Музыкальный сервис запущен: http://localhost:${PORT}`);
});
