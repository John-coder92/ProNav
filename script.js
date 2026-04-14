window.startTracking = startTracking;
window.stopTracking = stopTracking;
window.whereAmI = whereAmI;
window.startNavigation = startNavigation;
window.searchPlaces = searchPlaces;
window.selectPlace = selectPlace;
window.toggleTheme = toggleTheme;

let map, marker;
let watchId;
let current = null;
let destination = null;
let routeControl = null;
let routeSteps = [];
let stepIndex = 0;
let lastSpeakTime = 0;

// =====================
// 🗺️ MAP INIT
// =====================
window.onload = function () {

  map = L.map('map').setView([24.8607, 67.0011], 12);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  marker = L.marker([24.8607, 67.0011]).addTo(map);

  console.log("Map loaded successfully");
};

// =====================
// 🔊 AI VOICE ENGINE
// =====================
function speak(text){

  const now = Date.now();
  if(now - lastSpeakTime < 4000) return;
  lastSpeakTime = now;

  speechSynthesis.cancel();

  const msg = new SpeechSynthesisUtterance(text);
  msg.rate = 1;
  msg.pitch = 1;

  speechSynthesis.speak(msg);
}

// =====================
// 🚗 DRIVER MODE
// =====================
function startTracking(){

  if(!navigator.geolocation){
    alert("GPS not supported in this browser");
    return;
  }

  document.getElementById("status").innerText = "Requesting GPS...";

  watchId = navigator.geolocation.watchPosition(

    (pos)=>{

      const c = pos.coords;

      current = c;

      const loc = [c.latitude, c.longitude];

      marker.setLatLng(loc);
      map.setView(loc, 16);

      document.getElementById("lat").innerText = c.latitude.toFixed(6);
      document.getElementById("lng").innerText = c.longitude.toFixed(6);

      document.getElementById("status").innerText = "Driver Active";

      console.log("GPS OK", loc);

    },

    (err)=>{

      console.error("GPS ERROR:", err);

      if(err.code === 1){
        alert("Permission denied. Please allow location access.");
      }
      else if(err.code === 2){
        alert("Location unavailable.");
      }
      else if(err.code === 3){
        alert("GPS timeout.");
      }

      document.getElementById("status").innerText = "GPS Error";
    },

    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );

  speak("Driver mode activated. Waiting for location.");
}

// =====================
// 🛑 STOP
// =====================
function stopTracking(){
  navigator.geolocation.clearWatch(watchId);
  speechSynthesis.cancel();
}

// =====================
// 📍 WHERE AM I
// =====================
async function whereAmI(){

  navigator.geolocation.getCurrentPosition(async(pos)=>{

    const c = pos.coords;

    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${c.latitude}&lon=${c.longitude}`
    );

    const data = await res.json();

    speak("You are at " + (data.display_name || "unknown location"));

    marker.setLatLng([c.latitude,c.longitude]);
    map.setView([c.latitude,c.longitude],17);

  });
}

// =====================
// 🔍 KARACHI SEARCH
// =====================
async function searchPlaces(){

  let q = document.getElementById("search").value;

  if(q.length < 2){
    document.getElementById("suggestions").innerHTML = "";
    return;
  }

  let url = `https://nominatim.openstreetmap.org/search?format=json&q=${q}&limit=5`;

  let res = await fetch(url);
  let data = await res.json();

  let html = "";

  data.forEach(place => {
    html += `
      <div onclick="selectPlace(${place.lat},${place.lon},'${place.display_name}')">
        📍 ${place.display_name}
      </div>
    `;
  });

  document.getElementById("suggestions").innerHTML = html;
}

// =====================
// 📍 SELECT DESTINATION
// =====================
function selectPlace(lat,lng,name){

  destination = [parseFloat(lat),parseFloat(lng)];

  document.getElementById("search").value = name;
  document.getElementById("suggestions").innerHTML = "";

  speak("Destination selected.");
}

// =====================
// 🚗 START RIDE
// =====================
function startNavigation(){

  if(!current) return alert("Start driver mode first");
  if(!destination) return alert("Select destination");

  if(routeControl){
    map.removeControl(routeControl);
  }

  routeControl = L.Routing.control({
    waypoints:[
      L.latLng(current.latitude,current.longitude),
      L.latLng(destination[0],destination[1])
    ],
    routeWhileDragging:false
  }).addTo(map);

  routeControl.on('routesfound', function(e){

    routeSteps = e.routes[0].instructions || [];
    stepIndex = 0;

    speak("Ride started. Follow navigation.");
    speakNextStep();
  });
}

// =====================
// 🧭 TURN-BY-TURN AI
// =====================
function speakNextStep(){

  if(stepIndex >= routeSteps.length){
    speak("You have arrived at your destination.");
    document.getElementById("status").innerText = "Arrived";
    return;
  }

  const step = routeSteps[stepIndex];

  if(step && step.text){
    speak(step.text);
    document.getElementById("status").innerText = step.text;
  }

  stepIndex++;

  setTimeout(speakNextStep, 6000);
}

// =====================
// 🌗 THEME
// =====================
function toggleTheme(){
  document.body.classList.toggle("light");
}