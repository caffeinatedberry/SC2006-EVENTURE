// app/(other)/O_dashboard/layout.tsx
import React from "react";

export const metadata = {
  title: "Organiser Dashboard",
};

export default function ODashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      {children}
    </div>
  );
}
