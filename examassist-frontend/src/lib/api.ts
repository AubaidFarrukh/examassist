/** @format */

// API Configuration - Single source of truth for all API calls
export const API_CONFIG = {
  BASE_URL:
    import.meta.env.VITE_API_URL || "https://s9qv88aef8.execute-api.eu-west-2.amazonaws.com/prod",
  STRIPE_PUBLIC_KEY: import.meta.env.VITE_STRIPE_PUBLIC_KEY,
  APP_NAME: import.meta.env.VITE_APP_NAME || "ExamAssist AI",
  APP_VERSION: import.meta.env.VITE_APP_VERSION || "1.0.0",
};

console.log("API Configuration:", {
  BASE_URL: API_CONFIG.BASE_URL,
  APP_NAME: API_CONFIG.APP_NAME,
  ENVIRONMENT: import.meta.env.MODE,
});

// Common fetch wrapper with proper error handling
export async function apiCall(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_CONFIG.BASE_URL}${endpoint.startsWith("/") ? endpoint : "/" + endpoint}`;

  console.log(`API Call: ${options.method || "GET"} ${url}`);

  const defaultOptions: RequestInit = {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  const finalOptions = { ...defaultOptions, ...options };

  try {
    const response = await fetch(url, finalOptions);

    if (!response.ok) {
      console.error(`API Error: ${response.status} ${response.statusText}`);
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response;
  } catch (error) {
    console.error("API Request Failed:", error);
    throw error;
  }
}

// Typed API methods
export const api = {
  get: (endpoint: string) => apiCall(endpoint, { method: "GET" }),
  post: (endpoint: string, data?: any) =>
    apiCall(endpoint, {
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    }),
  put: (endpoint: string, data?: any) =>
    apiCall(endpoint, {
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    }),
  delete: (endpoint: string) => apiCall(endpoint, { method: "DELETE" }),
};
