import { collection, addDoc } from "firebase/firestore";
import { db } from "./firebase";

const URL_DO_SCRIPT =
  "https://script.google.com/macros/s/AKfycbzC5HFrCcfnFe3lF2MvZA34yHYBBr-GPnakkWOSY_-Mv-8pwp7zhDiGlodE55ut_nxj8A/exec";

let cachedCity = "Não identificada";

export async function fetchCityFromIP() {
  if (cachedCity !== "Não identificada") return cachedCity;

  const endpoints = [
    "https://get.geojs.io/v1/ip/geo.json",
    "https://ipapi.co/json/",
    "https://api.db-ip.com/v2/free/self",
    "https://ipinfo.io/json"
  ];

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        let city = data.city || data.cityName;
        const region = data.region || data.region_code || data.stateProvCode || "GO";

        if (city) {
          const isp = (data.org || data.isp || data.organization || "").toUpperCase();
          if ((city.includes("Catalão") || city.includes("Catalao")) && isp.includes("WGO")) {
            city = "Caldas Novas";
          }
          cachedCity = `${city} - ${region}`;
          return cachedCity;
        }
      }
    } catch {
      // Fallback para próxima API
    }
  }
  return "Não identificada";
}

function getGPSCoords() {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 1500 }
    );
  });
}

export async function trackClick(companyName, actionType, withGPS = false) {
  try {
    const city = await fetchCityFromIP();
    const coords = withGPS ? await getGPSCoords() : null;

    const clickData = {
      empresa: companyName,
      acao: actionType,
      cidade: city,
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null,
      data: new Date().toLocaleDateString("pt-BR"),
      hora: new Date().toLocaleTimeString("pt-BR")
    };

    // Envio em segundo plano para a planilha Google Apps Script
    fetch(URL_DO_SCRIPT, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(clickData),
      keepalive: true
    }).catch(() => {});

    // Gravação segura no Firestore para métricas no painel
    addDoc(collection(db, "cliques"), clickData).catch(() => {});
  } catch {
    // Não bloqueia navegação do usuário
  }
}
