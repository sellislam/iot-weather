const axios = require("axios");

// Algiers coordinates (given in the assignment)
const URL =
  "https://api.open-meteo.com/v1/forecast" +
  "?latitude=36.75&longitude=3.06" +
  "&current_weather=true&hourly=relativehumidity_2m&timezone=auto";

// Calls Open-Meteo and returns { temperature, humidity, timestamp }
async function fetchWeather() {
  const { data } = await axios.get(URL, { timeout: 10000 });

  const temperature = data?.current_weather?.temperature;
  const currentTime = data?.current_weather?.time; // ex: "2026-12-23T15:00"
  const times = data?.hourly?.time || [];
  const hums = data?.hourly?.relativehumidity_2m || [];

  // Humidity of the hour matching the current weather, otherwise the first value
  let idx = times.indexOf(currentTime);
  if (idx === -1) idx = 0;
  const humidity = hums[idx];

  if (typeof temperature !== "number" || typeof humidity !== "number") {
    throw new Error("Unexpected response from Open-Meteo");
  }

  return { temperature, humidity, timestamp: new Date() };
}

module.exports = fetchWeather;
