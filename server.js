const express = require("express");
const path = require("path");
const topics = require("./data/topics.json");
const questions = require("./data/questions.json");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));
app.get("/api/topics", (_request, response) => response.json(topics));
app.get("/api/questions", (_request, response) => response.json(questions));
app.get("/api/health", (_request, response) => response.json({ ok: true }));

app.listen(port, () => {
  console.log(`Finding Christ through a Convert's Eyes is running at http://localhost:${port}`);
});
