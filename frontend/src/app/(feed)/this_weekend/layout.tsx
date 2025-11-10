import { Metadata } from "next";

export const metadata: Metadata = {
  title: "This Weekend - Eventure",
};

export default function ThisWeekendEventFeedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
