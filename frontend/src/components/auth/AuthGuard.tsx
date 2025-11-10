"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Loader } from "@/components/ui/Loader";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname: string = usePathname();
  const { data: session, status } = useSession();

  useEffect(() => {
    // Handle refresh token failure
    if (session?.error === "RefreshAccessTokenError") {
      signOut({ callbackUrl: "/", redirect: false });
      router.push('/login');
    }
  }, [session]);

  useEffect(() => {
    // Redirect to login if unauthenticated
    if (status === "unauthenticated") {
      const callback = encodeURIComponent(pathname ?? "/");
      router.replace(`/login?callback_url=${callback}`);
    }
  }, [status, pathname, router]);


  if (status === "loading") {
    return (
      <div className="h-full flex justify-center items-center">
        <Loader />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return null;
  }

  if (session?.error === "RefreshAccessTokenError") {
    return (
      <div className="text-center mt-8">
        Session expired. Redirecting to login...
      </div>
    );
  }

  return children;
}
