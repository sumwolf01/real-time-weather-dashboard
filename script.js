"use strict";

/**
 * Real-Time Weather Dashboard
 * -----------------------------------------------------------------------
 * Uses the free Open-Meteo Geocoding + Forecast REST APIs (no API key
 * required). Flow for every search:
 *
 *   1. getCoordinates(city)  -> looks up latitude/longitude for a city
 *   2. getWeather(lat, lon)  -> fetches current weather for those coords
 *   3. displayWeather(...)   -> renders the parsed JSON into the DOM
 *
 * All three network calls use fetch() + async/await with try/catch/finally
 * so loading and error states are always handled predictably.
 * -----------------------------------------------------------------------
 */

// ---------------------------------------------------------------------
// DOM references (queried once, reused everywhere)
// ---------------------------------------------------------------------
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const quickChips = document.querySelectorAll(".quick-chip");

const statusMessage = document.getElementById("statusMessage");
const loadingIndicator = document.getElementById("loadingIndicator");
const weatherCard = document.getElementById("weatherCard");
const skyBar = document.getElementById("skyBar");

const cityNameEl = document.getElementById("cityName");
const countryNameEl = document.getElementById("countryName");
const weatherIconEl = document.getElementById("weatherIcon");
const temperatureEl = document.getElementById("temperature");
const conditionEl = document.getElementById("condition");
const feelsLikeEl = document.getElementById("feelsLike");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("windSpeed");
const windDirectionEl = document.getElementById("windDirection");
const precipitationEl = document.getElementById("precipitation");
const weatherCodeEl = document.getElementById("weatherCode");
const lastUpdatedEl = document.getElementById("lastUpdated");

// ---------------------------------------------------------------------
// Static lookup tables
// ---------------------------------------------------------------------

// WMO weather codes -> { label, emoji }. Open-Meteo returns a numeric
// "weather_code" following the WMO standard; this converts it into
// something a person can actually read.
const WEATHER_CODE_MAP = {
  0: { label: "Clear sky", emoji: "☀️" },
  1: { label: "Mainly clear", emoji: "🌤️" },
  2: { label: "Partly cloudy", emoji: "⛅" },
  3: { label: "Overcast", emoji: "☁️" },
  45: { label: "Fog", emoji: "🌫️" },
  48: { label: "Depositing rime fog", emoji: "🌫️" },
  51: { label: "Light drizzle", emoji: "🌦️" },
  53: { label: "Moderate drizzle", emoji: "🌦️" },
  55: { label: "Dense drizzle", emoji: "🌧️" },
  56: { label: "Light freezing drizzle", emoji: "🌧️" },
  57: { label: "Dense freezing drizzle", emoji: "🌧️" },
  61: { label: "Slight rain", emoji: "🌧️" },
  63: { label: "Moderate rain", emoji: "🌧️" },
  65: { label: "Heavy rain", emoji: "🌧️" },
  66: { label: "Light freezing rain", emoji: "🌧️" },
  67: { label: "Heavy freezing rain", emoji: "🌧️" },
  71: { label: "Slight snow fall", emoji: "🌨️" },
  73: { label: "Moderate snow fall", emoji: "🌨️" },
  75: { label: "Heavy snow fall", emoji: "❄️" },
  77: { label: "Snow grains", emoji: "❄️" },
  80: { label: "Slight rain showers", emoji: "🌦️" },
  81: { label: "Moderate rain showers", emoji: "🌧️" },
  82: { label: "Violent rain showers", emoji: "⛈️" },
  85: { label: "Slight snow showers", emoji: "🌨️" },
  86: { label: "Heavy snow showers", emoji: "❄️" },
  95: { label: "Thunderstorm", emoji: "⛈️" },
  96: { label: "Thunderstorm, slight hail", emoji: "⛈️" },
  99: { label: "Thunderstorm, heavy hail", emoji: "⛈️" },
};

// Friendly, user-facing copy for known failure cases. Raw error objects
// are never shown to the user — everything is mapped to one of these.
const MESSAGES = {
  EMPTY_INPUT: "Please enter a city name.",
  CITY_NOT_FOUND: "City not found. Please check the spelling.",
  NETWORK_ERROR: "Unable to fetch weather data. Please check your internet connection.",
  GENERIC_ERROR: "Something went wrong. Please try again.",
};

const DEFAULT_CITY = "Kolkata";

// ---------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------

/**
 * Converts a WMO weather code into a human-readable description object.
 * Falls back to a generic "Unknown" entry for any code not in the map,
 * so the UI never breaks on unexpected API values.
 */
function getWeatherDescription(weatherCode) {
  return WEATHER_CODE_MAP[weatherCode] || { label: "Unknown conditions", emoji: "❔" };
}

/** Converts a wind direction in degrees into a compass label (N, NE, ...). */
function getCompassDirection(degrees) {
  if (typeof degrees !== "number" || Number.isNaN(degrees)) return "—";
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}

/** Shows the loading indicator and disables the search button. */
function showLoading() {
  loadingIndicator.hidden = false;
  searchButton.disabled = true;
}

/** Hides the loading indicator and re-enables the search button. */
function hideLoading() {
  loadingIndicator.hidden = true;
  searchButton.disabled = false;
}

/** Displays a friendly error message in the status region. */
function showError(message) {
  statusMessage.textContent = message;
  statusMessage.classList.add("status-message--visible");
}

/** Clears any visible error/status message. */
function clearError() {
  statusMessage.textContent = "";
  statusMessage.classList.remove("status-message--visible");
}

/**
 * Updates the signature "sky bar" gradient based on whether it is
 * currently day or night at the searched location, and how clear the
 * sky is. Purely decorative — never blocks rendering if it fails.
 */
function updateSkyBar(isDay, weatherCode) {
  const cloudy = weatherCode >= 2;
  let start = "#f2a53e"; // amber (day / sun)
  let end = "#5ad1c9"; // cyan (clear sky)

  if (!isDay) {
    start = "#3a4a7a";
    end = "#0f1626";
  } else if (cloudy) {
    start = "#8a95b3";
    end = "#5ad1c9";
  }

  skyBar.style.setProperty("--sky-start", start);
  skyBar.style.setProperty("--sky-end", end);
}

// ---------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------

/**
 * Looks up a city name via the Open-Meteo Geocoding API and returns its
 * coordinates and display name. Throws a descriptive Error on failure,
 * which the caller is responsible for catching.
 */
async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city
  )}&count=1&language=en&format=json`;

  let response;
  try {
    response = await fetch(url);
  } catch (networkError) {
    throw new Error(MESSAGES.NETWORK_ERROR);
  }

  if (!response.ok) {
    throw new Error(MESSAGES.NETWORK_ERROR);
  }

  const data = await response.json();

  if (!data || !Array.isArray(data.results) || data.results.length === 0) {
    throw new Error(MESSAGES.CITY_NOT_FOUND);
  }

  const place = data.results[0];

  return {
    latitude: place.latitude,
    longitude: place.longitude,
    name: place.name,
    country: place.country || "",
  };
}

/**
 * Fetches current weather for a given latitude/longitude from the
 * Open-Meteo Forecast API. Throws a descriptive Error on failure.
 */
async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "precipitation",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "is_day",
    ].join(","),
    timezone: "auto",
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;

  let response;
  try {
    response = await fetch(url);
  } catch (networkError) {
    throw new Error(MESSAGES.NETWORK_ERROR);
  }

  if (!response.ok) {
    throw new Error(MESSAGES.NETWORK_ERROR);
  }

  const data = await response.json();

  if (!data || !data.current) {
    throw new Error(MESSAGES.GENERIC_ERROR);
  }

  return data.current;
}

// ---------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------

/**
 * Renders parsed weather JSON into the DOM. Only the specific fields the
 * dashboard needs are extracted from the API response — the raw JSON is
 * never dumped into the page.
 */
function displayWeather(current, location) {
  const { label, emoji } = getWeatherDescription(current.weather_code);

  cityNameEl.textContent = location.name;
  countryNameEl.textContent = location.country;
  weatherIconEl.textContent = emoji;

  temperatureEl.textContent = `${Math.round(current.temperature_2m)}°C`;
  conditionEl.textContent = label;

  feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windSpeedEl.textContent = `${current.wind_speed_10m} km/h`;
  windDirectionEl.textContent = getCompassDirection(current.wind_direction_10m);
  precipitationEl.textContent = `${current.precipitation} mm`;
  weatherCodeEl.textContent = current.weather_code;

  const updatedTime = new Date(current.time || Date.now());
  lastUpdatedEl.textContent = `Last updated ${updatedTime.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  updateSkyBar(current.is_day === 1, current.weather_code);

  weatherCard.hidden = false;
}

// ---------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------

/**
 * Runs the full search flow for a given city: validates input, shows
 * loading state, calls the geocoding + weather APIs in sequence, then
 * renders the result or a friendly error message.
 */
async function searchCity(rawCity) {
  const city = (rawCity || "").trim();

  if (!city) {
    showError(MESSAGES.EMPTY_INPUT);
    return;
  }

  clearError();
  showLoading();
  weatherCard.hidden = true;

  try {
    const location = await getCoordinates(city);
    const current = await getWeather(location.latitude, location.longitude);
    displayWeather(current, location);
  } catch (error) {
    // Only ever show pre-defined, friendly messages — never raw errors.
    const friendlyMessage =
      error && Object.values(MESSAGES).includes(error.message)
        ? error.message
        : MESSAGES.GENERIC_ERROR;
    showError(friendlyMessage);
  } finally {
    hideLoading();
  }
}

// ---------------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------------

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(cityInput.value);
});

quickChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const city = chip.dataset.city;
    cityInput.value = city;
    searchCity(city);
  });
});

// Load the default city (Kolkata) as soon as the page is ready.
document.addEventListener("DOMContentLoaded", () => {
  cityInput.value = DEFAULT_CITY;
  searchCity(DEFAULT_CITY);
});
