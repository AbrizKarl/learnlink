import { Capacitor } from "@capacitor/core";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const fallbackApiUrl = import.meta.env.DEV
  ? "http://localhost:8080"
  : "https://learnlink-backend-wgtp.onrender.com";

export const API_URL = (configuredApiUrl || fallbackApiUrl).replace(/\/+$/, "");
