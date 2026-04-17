import { useEffect } from "react";
import { useNavigate } from "react-router";

import type { Route } from "./+types/result-shell";
import { PageFrame } from "~/components/PageFrame";
import { buildMeta } from "~/lib/seo";
import * as styles from "./result-shell.css";

export function meta(_: Route.MetaArgs) {
  return buildMeta({
    title: "WHISPER · 结果载入中",
    description: "分享链接正在载入这一次的结果。",
    pathname: "/result-shell",
    robots: "noindex,nofollow",
  });
}

export default function ResultShell() {
  const navigate = useNavigate();

  useEffect(() => {
    const pathname = window.location.pathname;
    if (pathname.startsWith("/result/")) {
      navigate(pathname, { replace: true });
      return;
    }
    navigate("/", { replace: true });
  }, [navigate]);

  return (
    <PageFrame measure="tight">
      <p className={styles.shell}>……</p>
    </PageFrame>
  );
}
