import { signOut } from "next-auth/react";

export type ApiResponse<T = any> = {
  ok: boolean;
  status: number;
  data?: T | null;
  error?: any | null;
};

export function apiBaseUrl() {
  if (typeof window === "undefined") {
    // Return absolute path when called server side
    return process.env.API_INTERNAL_URL || "http://django-backend:8000/api";
  }
  // Return relative path when called client side
  const protocol = window.location.protocol === "https:" ? "https:" : "http:";
  return `${protocol}//${window.location.hostname}:8000/api`;
}

function qs(params?: Record<string, any>) {
  if (!params) return "";
  const parts: string[] = [];
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (Array.isArray(v)) {
      v.forEach((item) => parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(item))}`));
    } else {
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  });
  return parts.length ? `?${parts.join("&")}` : "";
}

export async function fetchData<T = any>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
    params?: Record<string, any>;
    body?: any;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  } = {}
): Promise<ApiResponse<T>> {
  const {
    method = "GET",
    params,
    body,
    headers = {},
    signal,
  } = options;

  const baseUrl = path.startsWith("http") ? "" : apiBaseUrl().replace(/\/$/, "");
  const url = `${baseUrl}/${path.replace(/^\//, "")}${qs(params)}`;

  const fetchOptions: RequestInit = {
    method,
    headers: new Headers(headers),
    signal,
  };

  if (body) {
    if (body instanceof FormData) {
      fetchOptions.body = body;
    } else {
      fetchOptions.headers.set("Content-Type", "application/json");
      fetchOptions.body = JSON.stringify(body);
    }
  }

  try {
    const response = await fetch(url, fetchOptions);

    let data: T | null = null;
    let error: any | null = null;

    if (response.ok) {
      const contentType = response.headers.get("Content-Type");
      if (contentType?.includes("application/json")) {
        data = await response.json();
      } else {
        // Fallback to text for non-JSON responses
        data = (await response.text()) as T;
      }
    } else {
      try {
        error = await response.json();
      } catch {
        error = await response.text();
      }
    }

    // catch 401 unauthorised request
    if (response.status === 401) {
      signOut({ callbackUrl: "/", redirect: false });
    }

    return {
      ok: response.ok,
      status: response.status,
      data,
      error,
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      data: null,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

export interface AuthOptions {
  accessToken?: string;
}

export async function fetchWithAuth<T = any>(
  path: string,
  options: Parameters<typeof fetchData>[1] = {},
  auth: AuthOptions = {}
): Promise<ApiResponse<T>> {
  const headers = {
    ...options.headers,
    ...(auth.accessToken && {
      Authorization: `Bearer ${auth.accessToken}`,
    }),
  };

  return fetchData<T>(path, { ...options, headers });
}