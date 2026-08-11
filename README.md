# Real-Time Weather Dashboard

## Description

A real-time weather dashboard built entirely with HTML5, CSS3, and vanilla
JavaScript. Search for any city in the world and see its current
temperature, condition, humidity, wind, and more — all pulled live from a
free public weather API. No frameworks, no build step, and no API key
required.

## Features

- Fetch API for all network requests
- `async`/`await` with `try`/`catch`/`finally` error handling
- Two chained REST API calls (geocoding, then forecast)
- JSON parsing — only the needed fields are extracted and rendered
- City search with Enter-key support and quick-pick city chips
- Friendly error handling for empty input, unknown cities, and network
  failures
- Fully dynamic DOM rendering (no hard-coded weather data in the HTML)
- Responsive, mobile-first, accessible UI with visible focus states

## Technologies

- HTML5
- CSS3
- JavaScript (ES2017+, vanilla — no frameworks or libraries)
- [Open-Meteo](https://open-meteo.com/) Geocoding + Forecast APIs

## How It Works

1. The user types a city name (or picks a quick chip) and submits the
   search form.
2. `getCoordinates(city)` calls the Open-Meteo **Geocoding API** to turn
   the city name into a latitude/longitude pair.
3. `getWeather(latitude, longitude)` calls the Open-Meteo **Forecast
   API** using those coordinates to get the current conditions.
4. The JSON response is parsed and the relevant fields (temperature,
   humidity, wind, weather code, etc.) are pulled out.
5. `displayWeather(...)` renders those fields into the weather card using
   `textContent`, so the DOM is always built dynamically from real API
   data — never hard-coded.

Numeric WMO weather codes returned by the API are converted into
readable labels and emoji icons by `getWeatherDescription(weatherCode)`.

## How to Run

1. Open the `weather-dashboard` folder in VS Code.
2. Install the **Live Server** extension (or use any local static-file
   server — e.g. `npx serve` also works).
3. Right-click `index.html` and choose **Open with Live Server** (or run
   your server of choice and open `index.html` in the browser).
4. The dashboard loads with Kolkata's weather by default. Type any other
   city into the search box (or click a quick-pick chip) and press
   Enter or click **Search**.

No installation, build step, or API key is needed — Open-Meteo's public
endpoints are called directly from the browser.

## Project Structure

```
weather-dashboard/
├── index.html
├── style.css
├── script.js
├── README.md
└── .gitignore
```

## Learning Outcomes

- Asynchronous JavaScript with `async`/`await`
- Making sequential, dependent API calls with the Fetch API
- Working with REST APIs and parsing nested JSON
- Robust error handling for empty input, not-found results, and network
  failures
- Dynamic DOM manipulation with vanilla JavaScript
- Building an accessible, responsive UI without a CSS framework

## API

This project uses [Open-Meteo](https://open-meteo.com/), a free weather
API that requires no API key or account:

- **Geocoding API** — `https://geocoding-api.open-meteo.com/v1/search`
- **Forecast API** — `https://api.open-meteo.com/v1/forecast`

## Future Improvements

- 5-day (or hourly) forecast view
- "Use my location" geolocation button
- Interactive weather charts (temperature/precipitation over time)
- Saved favorite cities
- Light/dark theme toggle
- Recent search history

## GitHub

To push this project to GitHub:

```bash
# 1. Initialize a git repository (from inside the weather-dashboard folder)
git init

# 2. Stage all files
git add .

# 3. Commit
git commit -m "Initial commit: Real-Time Weather Dashboard"

# 4. Create a new repository on GitHub (via the GitHub website or CLI),
#    then link it as the remote — replace the URL with your own repo
git remote add origin https://github.com/<your-username>/weather-dashboard.git

# 5. Push to GitHub
git branch -M main
git push -u origin main
```
