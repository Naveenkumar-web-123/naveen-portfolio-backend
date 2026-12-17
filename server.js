require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json({ limit: "10kb" }));

const Message = mongoose.model(
  "Message",
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        maxlength: 120,
      },
      message: { type: String, required: true, trim: true, maxlength: 2000 },
    },
    { timestamps: true },
  ),
);

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.post("/api/contact", async (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name?.trim() || !message?.trim() || !emailOk(email || "")) {
    return res
      .status(400)
      .json({ error: "Please enter your name, a valid email and a message." });
  }
  try {
    await Message.create({ name, email, message });
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "Could not save your message. Please try again." });
  }
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`API running on :${PORT}`)))
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
