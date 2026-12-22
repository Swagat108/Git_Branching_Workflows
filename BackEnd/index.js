import express from "express"
import dotenv from "dotenv"
import cors from "cors"
import mongoose from "mongoose"

const app = express();
dotenv.config();
app.use(cors());
app.use(express.json());

const port = process.env.PORT || 5000;
const historyFallback = [];

const calculationSchema = new mongoose.Schema({
  a: { type: Number, required: true },
  b: { type: Number, required: true },
  operator: { type: String, required: true },
  result: { type: Number, required: true },
}, { timestamps: true });

const Calculation = mongoose.model("Calculation", calculationSchema);

const calculate = (a, b, operator) => {
  switch (operator) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": return a / b;
    default: return null;
  }
};

app.post("/api/calculate", async (req, res) => {
  const { a, b, operator } = req.body ?? {};
  if (typeof a !== "number" || !Number.isFinite(a) ||
      typeof b !== "number" || !Number.isFinite(b) ||
      !["+", "-", "*", "/"].includes(operator)) {
    return res.status(400).json({ error: "Enter two valid numbers and an operator." });
  }
  if (operator === "/" && b === 0) {
    return res.status(400).json({ error: "Cannot divide by zero." });
  }

  const result = calculate(a, b, operator);
  if (!Number.isFinite(result)) {
    return res.status(400).json({ error: "The result is outside the supported range." });
  }

  const entry = { a, b, operator, result, createdAt: new Date() };
  if (mongoose.connection.readyState === 1) {
    try {
      await Calculation.create(entry);
    } catch (error) {
      console.error("Could not save calculation:", error.message);
      historyFallback.unshift(entry);
      historyFallback.length = Math.min(historyFallback.length, 20);
    }
  } else {
    historyFallback.unshift(entry);
    historyFallback.length = Math.min(historyFallback.length, 20);
  }

  return res.json({ result });
});

app.get("/api/history", async (_req, res) => {
  if (mongoose.connection.readyState === 1) {
    try {
      const history = await Calculation.find().sort({ createdAt: -1 }).limit(20).lean();
      return res.json(history);
    } catch (error) {
      console.error("Could not load calculation history:", error.message);
    }
  }
  return res.json(historyFallback.slice(0, 20));
});

app.delete("/api/history", async (_req, res) => {
  historyFallback.length = 0;
  if (mongoose.connection.readyState === 1) {
    try {
      await Calculation.deleteMany({});
    } catch (error) {
      console.error("Could not clear calculation history:", error.message);
      return res.status(500).json({ error: "Could not clear saved history." });
    }
  }
  return res.json({ message: "History cleared." });
});

app.listen(port, () => {
  console.log(`Calculator API listening on port ${port}`);
});

if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
    .then(() => console.log("Connected to MongoDB"))
    .catch((error) => console.error("MongoDB unavailable; using in-memory history:", error.message));
} else {
  console.warn("MONGO_URI is not set; using in-memory history.");
}
