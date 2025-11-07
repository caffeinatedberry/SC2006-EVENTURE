import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search - Eventure",
};

interface SearchLayoutProps {
  children: React.ReactNode;
}

export default function SearchLayout({ children }: SearchLayoutProps): React.ReactElement {
  return (
    <div className="container mx-auto px-4">
      {children}
    </div>
  );
}
