import type { Metadata } from "next";
import { Toaster } from "@/components/ui/Sonner";
import AuthGuard from "@/components/auth/AuthGuard";

export const metadata: Metadata = {
  title: "Search Events - Eventure",
};

export default function SearchLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <AuthGuard>{children}</AuthGuard>
      <Toaster position="top-right" closeButton />
    </>
  );
}
