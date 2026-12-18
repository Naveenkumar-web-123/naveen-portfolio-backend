require("dotenv").config();

const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();

// This is a public portfolio contact API. No cookie-based authentication is used.
// Allow local development and the deployed Netlify frontend.
app.use(cors());

app.use(express.json({ limit: "10kb" }));

const messageSchema = new mongoose.Schema(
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
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

const emailIsValid = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

app.get("/", (_req, res) => {
  res.json({ message: "Naveen Portfolio API is running." });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    message: "Naveen Portfolio API is running.",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.post("/api/contact", async (req, res) => {
  const { name, email, message } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof message !== "string" ||
    !name.trim() ||
    !emailIsValid(email.trim()) ||
    !message.trim()
  ) {
    return res.status(400).json({
      error: "Please enter your name, a valid email and a message.",
    });
  }

  try {
    await Message.create({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
    });

    return res.status(201).json({
      ok: true,
      message: "Your message was sent successfully.",
    });
  } catch (error) {
    console.error("Contact message save failed:", error.message);
    return res.status(500).json({
      error: "Could not save your message. Please try again later.",
    });
  }
});

app.use((error, _req, res, _next) => {
  console.error("API error:", error.message);
  res.status(500).json({ error: "Server error. Please try again later." });
});

const PORT = process.env.PORT || 5000;

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is missing. Add it to the server environment variables.");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
