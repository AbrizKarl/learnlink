const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

export const API_URL = (configuredApiUrl || "http://localhost:8080").replace(/\/+$/, "");

export async function getCsrfToken() {
  let response;
  try {
    response = await fetch(`${API_URL}/csrf`, {
      credentials: "include"
    });
  } catch {
    throw new Error("Could not retrieve a CSRF token from the LearnLink server. Check your connection and try again.");
  }

  if (!response.ok) {
    throw new Error(`Could not retrieve a CSRF token from the LearnLink server (${response.status}). Please try again.`);
  }

  const csrfResponse = await response.json().catch(() => null);
  if (!csrfResponse
      || typeof csrfResponse.token !== "string"
      || !csrfResponse.token.trim()
      || csrfResponse.headerName !== "X-XSRF-TOKEN") {
    throw new Error("The server returned an invalid CSRF token response.");
  }

  return {
    token: csrfResponse.token,
    headerName: csrfResponse.headerName
  };
}
