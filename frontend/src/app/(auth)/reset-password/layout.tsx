import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset password - Eventure",
};

export default function ResetPasswordLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}


