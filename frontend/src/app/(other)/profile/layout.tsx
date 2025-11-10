import { Metadata } from "next";
import AuthGuard from "@/components/auth/AuthGuard";
import { Toaster } from "@/components/ui/Sonner";

export const metadata: Metadata = {
  title: "Profile - Eventure",
};

export default function ProfileLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGuard>
      {children}
      <Toaster position="top-right" closeButton />
    </AuthGuard>
  );
}
