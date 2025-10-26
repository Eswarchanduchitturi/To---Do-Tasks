const express = require("express");
const router = express.Router();
const Todo = require("../models/Todo");

// GET all todos
router.get("/", async (req, res) => {
  const todos = await Todo.find().sort({ createdAt: -1 });
  res.json(todos);
});

// POST add todo
router.post("/", async (req, res) => {
  const { title, priority, dueDate } = req.body;
  const newTodo = new Todo({ title, priority, dueDate });
  const saved = await newTodo.save();
  res.json(saved);
});

// PUT toggle complete
router.put("/:id", async (req, res) => {
  const todo = await Todo.findById(req.params.id);
  if (!todo) return res.status(404).json({ message: "Not found" });
  todo.completed = !todo.completed;
  await todo.save();
  res.json(todo);
});

// DELETE todo
router.delete("/:id", async (req, res) => {
  await Todo.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

module.exports = router;
