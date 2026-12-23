const axios = require("axios");

// Algiers coordinates (given in the assignment)
const LAT = 36.75;
const LON = 3.06;

const OPEN_METEO_URL =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${LAT}&longitude=${LON}` +
  "&current_weather=true&hourly=relativehumidity_2m&timezone=auto";

// Backup source (MET Norway), used only if Open-Meteo refuses the request
// (e.g. HTTP 429 "too many requests" on shared hosting IPs)
const MET_NO_URL =
  `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${LAT}&lon=${LON}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Main source: Open-Meteo
async function fromOpenMeteo() {
  const { data } = await axios.get(OPEN_METEO_URL, {
    timeout: 10000,
    headers: { "User-Agent": "iot-weather-student-project" },
  });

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

// Backup source: MET Norway
async function fromMetNo() {
  const { data } = await axios.get(MET_NO_URL, {
    timeout: 10000,
    headers: { "User-Agent": "iot-weather-student-project (student@usthb.dz)" },
  });

  const details = data?.properties?.timeseries?.[0]?.data?.instant?.details;
  const temperature = details?.air_temperature;
  const humidity = details?.relative_humidity;

  if (typeof temperature !== "number" || typeof humidity !== "number") {
    throw new Error("Unexpected response from MET Norway");
  }
  return { temperature, humidity, timestamp: new Date() };
}

// Returns { temperature, humidity, timestamp }
async function fetchWeather() {
  // 1) Open-Meteo, with 2 attempts
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await fromOpenMeteo();
    } catch (err) {
      console.error(`Open-Meteo attempt ${attempt} failed:`, err.message);
      if (attempt < 2) await sleep(2000);
    }
  }
  // 2) Backup source
  console.log("Using backup weather source (MET Norway)");
  return await fromMetNo();
}

module.exports = fetchWeather;
