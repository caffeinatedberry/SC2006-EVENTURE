import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verify email - Eventure",
};

export default function VerifyEmailLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}


