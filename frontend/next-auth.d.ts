import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  /**
   * Returned by `useSession`, `getSession` and received as a prop on the `SessionProvider` React Context
   */
  interface Session {
    error: string | null;
    user: {
      id: number;
      email: string;
      display_name: string;
      role: string;
    };
    expires: ISODateString;
    accessToken: string;
  }
}
