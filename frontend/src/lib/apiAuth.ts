"use client";
import { useEffect } from "react";
import { signOut, useSession } from "next-auth/react";
import { fetchData, fetchWithAuth, type ApiResponse } from "@/lib/api";

export function useApi() {
  const { data: session } = useSession();

  useEffect(() => {
    // Handle refresh token failure
    if (session?.error === "RefreshAccessTokenError") {
      signOut({ callbackUrl: "/", redirect: false });
    }
  }, [session]);
  
  return async <T = any>(
    path: string,
    options?: Parameters<typeof fetchData>[1]
  ): Promise<ApiResponse<T>> => {
    return fetchWithAuth<T>(path, options, {
      accessToken: session?.accessToken,
    });
  };
}