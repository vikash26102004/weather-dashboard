// Global variables
let currentUnit = 'metric'; // metric for Celsius, imperial for Fahrenheit
const apiKey = "4d037a6bdda986bebeec0f715097cbd8";
let lastSearchedCity = '';

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    createParticles();
    setupEventListeners();
});

function initializeApp() {
    // Check if user has a preferred unit
    const savedUnit = localStorage.getItem('weatherUnit');
    if (savedUnit) {
        currentUnit = savedUnit;
        updateUnitButton();
    }

    // Load last searched city
    const lastCity = localStorage.getItem('lastSearchedCity');
    if (lastCity) {
        document.getElementById('cityInput').value = lastCity;
    }
}

function setupEventListeners() {
    // Enter key support for search
    document.getElementById('cityInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            getWeather();
        }
    });

    // Clear input on focus if it's a quick search
    document.getElementById('cityInput').addEventListener('focus', function() {
        this.select();
    });
}

function createParticles() {
    const particleContainer = document.getElementById('particles');
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        const size = Math.random() * 6 + 2;
        const left = Math.random() * 100;
        const delay = Math.random() * 15;
        const duration = Math.random() * 10 + 15;

        particle.style.cssText = `
            width: ${size}px;
            height: ${size}px;
            left: ${left}%;
            animation-delay: ${delay}s;
            animation-duration: ${duration}s;
        `;

        particleContainer.appendChild(particle);
    }
}

async function getWeather() {
    const city = document.getElementById('cityInput').value.trim();
    if (!city) {
        showError('Please enter a city name');
        return;
    }

    showLoading();
    lastSearchedCity = city;
    localStorage.setItem('lastSearchedCity', city);

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=${currentUnit}&appid=${apiKey}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.cod === "404") {
            showError('City not found. Please check the spelling and try again.');
            return;
        }

        if (data.cod !== 200) {
            showError(data.message || 'Failed to fetch weather data');
            return;
        }

        displayWeather(data);
    } catch (error) {
        console.error('Error fetching weather:', error);
        showError('Network error. Please check your internet connection.');
    }
}

async function getCurrentLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }

    showLoading();

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=${currentUnit}&appid=${apiKey}`;

            try {
                const response = await fetch(url);
                const data = await response.json();

                if (data.cod !== 200) {
                    showError(data.message || 'Failed to fetch weather data');
                    return;
                }

                document.getElementById('cityInput').value = data.name;
                displayWeather(data);
            } catch (error) {
                console.error('Error fetching weather:', error);
                showError('Failed to get weather for your location');
            }
        },
        (error) => {
            let message = 'Unable to get your location';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    message = 'Location access denied. Please enable location services.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    message = 'Location information unavailable.';
                    break;
                case error.TIMEOUT:
                    message = 'Location request timed out.';
                    break;
            }
            showError(message);
        }
    );
}

function searchCity(cityName) {
    document.getElementById('cityInput').value = cityName;
    getWeather();
}

function toggleUnit() {
    currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    localStorage.setItem('weatherUnit', currentUnit);
    updateUnitButton();
    
    // Re-search if there was a previous search
    if (lastSearchedCity) {
        getWeather();
    }
}

function updateUnitButton() {
    const unitBtn = document.getElementById('unitBtn');
    const icon = unitBtn.querySelector('i');
    const text = currentUnit === 'metric' ? 'Switch to °F' : 'Switch to °C';
    
    unitBtn.innerHTML = `<i class="fas fa-thermometer-half"></i> ${text}`;
}

function displayWeather(data) {
    const weatherResult = document.getElementById('weatherResult');
    const tempUnit = currentUnit === 'metric' ? '°C' : '°F';
    const windUnit = currentUnit === 'metric' ? 'm/s' : 'mph';
    
    // Get weather icon
    const iconCode = data.weather[0].icon;
    const weatherIcon = getWeatherEmoji(iconCode, data.weather[0].main);

    // Format time
    const localTime = new Date((data.dt + data.timezone) * 1000).toLocaleString('en-US', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });

    const weatherHTML = `
        <div class="weather-card">
            <div class="weather-header">
                <div class="location">
                    <i class="fas fa-map-marker-alt"></i>
                    <h2>${data.name}, ${data.sys.country}</h2>
                </div>
                <div class="weather-icon">${weatherIcon}</div>
            </div>
            
            <div class="main-temp">${Math.round(data.main.temp)}${tempUnit}</div>
            <div class="weather-description">${data.weather[0].description}</div>
            
            <div class="weather-details">
                <div class="detail-item">
                    <i class="fas fa-thermometer-half" style="color: #ff6b6b;"></i>
                    <div class="detail-label">Feels Like</div>
                    <div class="detail-value">${Math.round(data.main.feels_like)}${tempUnit}</div>
                </div>
                
                <div class="detail-item">
                    <i class="fas fa-tint" style="color: #4ecdc4;"></i>
                    <div class="detail-label">Humidity</div>
                    <div class="detail-value">${data.main.humidity}%</div>
                </div>
                
                <div class="detail-item">
                    <i class="fas fa-wind" style="color: #95e1d3;"></i>
                    <div class="detail-label">Wind Speed</div>
                    <div class="detail-value">${data.wind.speed} ${windUnit}</div>
                </div>
                
                <div class="detail-item">
                    <i class="fas fa-eye" style="color: #a8e6cf;"></i>
                    <div class="detail-label">Visibility</div>
                    <div class="detail-value">${(data.visibility / 1000).toFixed(1)} km</div>
                </div>
                
                <div class="detail-item">
                    <i class="fas fa-compress-arrows-alt" style="color: #ffd3a5;"></i>
                    <div class="detail-label">Pressure</div>
                    <div class="detail-value">${data.main.pressure} hPa</div>
                </div>
                
                <div class="detail-item">
                    <i class="fas fa-clock" style="color: #fd9853;"></i>
                    <div class="detail-label">Local Time</div>
                    <div class="detail-value">${localTime}</div>
                </div>
            </div>
        </div>
    `;

    weatherResult.innerHTML = weatherHTML;
}

function getWeatherEmoji(iconCode, weatherMain) {
    const weatherEmojis = {
        '01d': '☀️', '01n': '🌙',
        '02d': '🌤️', '02n': '☁️',
        '03d': '☁️', '03n': '☁️',
        '04d': '☁️', '04n': '☁️',
        '09d': '🌧️', '09n': '🌧️',
        '10d': '🌦️', '10n': '🌧️',
        '11d': '⛈️', '11n': '⛈️',
        '13d': '❄️', '13n': '❄️',
        '50d': '🌫️', '50n': '🌫️'
    };

    return weatherEmojis[iconCode] || '🌤️';
}

function showLoading() {
    const weatherResult = document.getElementById('weatherResult');
    weatherResult.innerHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <h3>Getting Weather Data...</h3>
            <p>Please wait while we fetch the latest weather information</p>
        </div>
    `;
}

function showError(message) {
    const weatherResult = document.getElementById('weatherResult');
    weatherResult.innerHTML = `
        <div class="error-message">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Oops! Something went wrong</h3>
            <p>${message}</p>
        </div>
    `;
}