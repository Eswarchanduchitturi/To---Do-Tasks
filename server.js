// server.js (CommonJS)
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const path = require("path");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/todoApp")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

const todoSchema = new mongoose.Schema({
  title: String,
  dueDate: Date,
  priority: { type: String, default: "Medium" },
  completed: { type: Boolean, default: false },
});
const Todo = mongoose.model("Todo", todoSchema);

// CRUD routes
app.get("/api/todos", async (req, res) => {
  try {
    const todos = await Todo.find().sort({ dueDate: 1 });
    res.json(todos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/todos", async (req, res) => {
  try {
    const todo = new Todo(req.body);
    await todo.save();
    res.json(todo);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/todos/:id", async (req, res) => {
  try {
    const updated = await Todo.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/todos/:id", async (req, res) => {
  try {
    await Todo.findByIdAndDelete(req.params.id);
    res.json({ message: "Todo deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI route
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post("/api/ai", async (req, res) => {
  try {
    const { mode, todos } = req.body;
    if (!todos || todos.length === 0) {
      return res.status(400).json({ result: "No tasks provided." });
    }

    const taskList = todos.map(t => `${t.title} (${t.priority})`).join(", ");
    const prompt =
      mode === "prioritize"
        ? `Analyze these tasks and suggest a smart priority order: ${taskList}`
        : `Summarize these tasks in a concise motivational message: ${taskList}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    res.json({ result: completion.choices[0].message.content });
  } catch (err) {
    console.error("AI Error:", err.message);
    res.status(500).json({ result: "AI processing failed" });
  }
});

// Serve frontend
app.use(express.static(path.join(__dirname, "public")));
app.get(/.*/, (req, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html"))
);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
