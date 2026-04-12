import { useEffect } from "react";
import { useNavigate } from "react-router";

import type { Route } from "./+types/result-shell";
import { PageFrame } from "~/components/PageFrame";
import * as styles from "./result-shell.css";

export function meta(_: Route.MetaArgs) {
  return [{ title: "WHISPER · 结果载入中" }];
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
