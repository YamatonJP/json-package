import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>json-package</title>
        <Meta />
        <Links />
      </head>
      <body className="bg-chainsaw-gradient min-h-screen text-gray-100">
        {/* ヘッダー */}
        <header className="relative bg-gradient-to-r from-gray-900 via-red-950/30 to-gray-900 border-b-2 border-red-900/50">
          {/* 装飾ライン */}
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent opacity-50" />

          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center gap-4">
              {/* ロゴ */}
              <div className="animate-float">
                <img
                  src="/logo.png"
                  alt="json-package"
                  className="w-14 h-14 drop-shadow-[0_0_10px_rgba(220,38,38,0.5)]"
                />
              </div>

              {/* タイトル */}
              <div>
                <h1 className="text-2xl font-black tracking-tight">
                  <span className="bg-gradient-to-r from-red-500 via-orange-400 to-yellow-400 bg-clip-text text-transparent text-glow-red">
                    json-package
                  </span>
                </h1>
                <p className="text-sm font-medium text-red-400/80 tracking-wide">
                  パッケージ管理ツール
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* メインコンテンツ */}
        <main className="max-w-7xl mx-auto px-4 py-8">
          {children}
        </main>

        {/* フッター */}
        <footer className="border-t border-red-900/30 bg-gradient-to-r from-gray-900/50 via-red-950/20 to-gray-900/50">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <p className="text-center text-sm text-gray-500">
              <span className="text-red-500">&#9760;</span> Powered by Chainsaw Devil <span className="text-red-500">&#9760;</span>
            </p>
          </div>
        </footer>

        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "エラー";
  let details = "予期しないエラーが発生しました。";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "エラー";
    details =
      error.status === 404
        ? "ページが見つかりませんでした。"
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <div className="card-chainsaw p-8 text-center">
        <h1 className="text-4xl font-black text-red-500 text-glow-red mb-4">{message}</h1>
        <p className="text-gray-300 mb-4">{details}</p>
        {stack && (
          <pre className="w-full p-4 overflow-x-auto bg-gray-900/50 rounded-lg text-left text-sm text-red-400">
            <code>{stack}</code>
          </pre>
        )}
      </div>
    </main>
  );
}
