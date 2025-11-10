import { Metadata } from "next";
import AuthGuard from "@/components/auth/AuthGuard";

export const metadata: Metadata = {
  title: "Organiser Dashboard - Eventure",
};

// TODO: include access control checks e.g. User cannot access this page
export default function OrganiserLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AuthGuard>{children}</AuthGuard>;
}
