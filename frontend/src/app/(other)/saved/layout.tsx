import { Metadata } from "next";
import AuthGuard from "@/components/auth/AuthGuard";
import { Toaster } from "@/components/ui/Sonner";

export const metadata: Metadata = {
  title: "Saved - Eventure",
};

export default function SavedLayout({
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
