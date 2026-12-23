require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const Reading = require("./models/Reading");
const fetchWeather = require("./utils/fetchWeather");
const readingRoutes = require("./routes/readingRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
// On Render / Atlas: set MONGODB_URI as an environment variable (never in the code)
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/WeatherDB";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", readingRoutes);

// Fetch a reading and store it (used by the hourly task)
async function fetchAndStore() {
  try {
    const data = await fetchWeather();
    const reading = await Reading.create(data);
    console.log(`Reading stored: ${reading.temperature}°C, ${reading.humidity}%`);
  } catch (err) {
    console.error("Periodic fetch failed:", err.message);
  }
}

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log("Connected to MongoDB (WeatherDB)");

    // First reading right away if the database is empty
    if ((await Reading.countDocuments()) === 0) await fetchAndStore();

    // IoT simulation: new reading every hour
    setInterval(fetchAndStore, 60 * 60 * 1000);

    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
