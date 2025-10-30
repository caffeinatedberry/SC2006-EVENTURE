import NextAuth, { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

// Retrieve Backend API base URL from public environment variable
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// Authenticate user w/ our Django REST Backend API
async function authenticateUser(email: string, password: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      // Bubble specific backend error so the UI can render tailored messages
      const detail = (data && (data.detail || data.error || data.message)) || "AUTH_FAILED";
      return { error: String(detail) };
    }

    return data;
  } catch (error) {
    console.error("Authentication error:", error);
    return null;
  }
}

async function refreshAccessToken(token: { refreshToken: any }) {
  try {
    const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refreshToken: token.refreshToken,
      }),
    });

    const refreshedTokens = await response.json();

    if (!response.ok) {
      throw refreshedTokens;
    }

    return {
      ...token,
      accessToken: refreshedTokens.accessToken,
      refreshToken: refreshedTokens.refreshToken || token.refreshToken,
      accessTokenExpires: Date.now() + refreshedTokens.expiresIn * 1000,
    };
  } catch (error) {
    return {
      ...token,
      error: "RefreshAccessTokenError",
    };
  }
}

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "DRF credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const authResult = await authenticateUser(
          credentials.email,
          credentials.password
        );

        // If backend returned a specific error, raise it to NextAuth so the client can render it
        if ((authResult as any)?.error) {
          throw new Error((authResult as any).error);
        }

        if (!authResult) return null;

        return {
          id: authResult.account.id,
          email: authResult.account.email,
          display_name: authResult.account.display_name,
          role: authResult.account.role,
          accessToken: authResult.access,
          refreshToken: authResult.refresh,
          accessTokenExpires: Date.now() + authResult.expiresIn * 1000,
        };
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 60 * 60, // 60 minutes
  },

  secret: process.env.NEXTAUTH_SECRET,

  callbacks: {
    async jwt({ token, user }: { token: any; user: any }) {
      // Initial sign-in
      if (user) {
        return {
          ...token,
          id: user.id,
          email: user.email,
          display_name: user.display_name,
          role: user.role,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires: user.accessTokenExpires,
        };
      }

      // Token hasn't expired yet
      if (Date.now() < token.accessTokenExpires) {
        return token;
      }

      // Token expired, refresh it
      return await refreshAccessToken(token);
    },

    async session({ session, token }: { session: any; token: any }) {
      // Send properties to client
      session.user.id = token.id;
      session.user.email = token.email;
      session.user.display_name = token.display_name;
      session.user.role = token.role;
      session.expires = token.accessTokenExpires;
      session.accessToken = token.accessToken;
      session.error = token.error;

      return session;
    },
  },
};

// App Router requires explicit exports
const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
