import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import { LazyMotion, domMax } from "motion/react";

import type { Route } from "./+types/root";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/noto-serif-sc/400.css";
import "@fontsource/noto-serif-sc/500.css";
import "~/styles/tokens.css.ts";
import "~/styles/reset.css.ts";

export const links: Route.LinksFunction = () => [];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <LazyMotion features={domMax} strict>
      <Outlet />
    </LazyMotion>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "页面未能如预期展开";
  let details = "发生了一处未预料的错误。";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "页面不存在" : "页面暂时不可用";
    details =
      error.status === 404
        ? "请求的页面未能找到。"
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "96px 24px",
        maxWidth: "680px",
        margin: "0 auto",
      }}
    >
      <h1>{message}</h1>
      <p style={{ marginTop: "16px" }}>{details}</p>
      {stack && (
        <pre
          style={{
            marginTop: "24px",
            overflowX: "auto",
            whiteSpace: "pre-wrap",
          }}
        >
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
