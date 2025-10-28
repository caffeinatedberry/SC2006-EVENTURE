import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot password - Eventure",
};

export default function ForgotPasswordLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}


