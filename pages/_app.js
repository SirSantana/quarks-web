import { client } from "@/client";
import "@/styles/globals.css";
import { ApolloProvider } from "@apollo/client";
import { SessionProvider } from "next-auth/react";
import { Analytics } from "@vercel/analytics/react";
import { AuthProvider } from "@/Context/AuthContext";

// La fuente Poppins se carga una sola vez desde _document.js y se aplica
// a todo el sitio en styles/globals.css (antes se descargaba dos veces).

export default function App({ Component, pageProps: { session, ...pageProps } }) {
  return (
    <ApolloProvider client={client}>
      <AuthProvider>
        <SessionProvider session={session}>
          <main>
            <Component {...pageProps} />
          </main>
          <Analytics />
        </SessionProvider>
      </AuthProvider>
    </ApolloProvider>
  );
}
