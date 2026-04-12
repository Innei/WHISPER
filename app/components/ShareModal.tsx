import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";

import type { InkDimensions } from "~/lib/logic/ink";
import { track } from "~/lib/telemetry";
import { inkValues, strokeLength, strokeStart } from "~/lib/logic/ink";
import * as styles from "./ShareModal.css";

const DIMENSION_LABELS: [string, string][] = [
  ["光", "影"],
  ["近", "远"],
  ["动", "静"],
  ["温", "冷"],
];

const CLOSE_DURATION = 280;

function currentPalette() {
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return dark
    ? {
        paper: "#14120E",
        ink100: "#E8E2D4",
        ink80: "#C9C2B2",
        ink60: "#8E8776",
        ink40: "#5E584D",
        ink20: "#2E2B24",
      }
    : {
        paper: "#F5F2EC",
        ink100: "#1A1714",
        ink80: "#3A342C",
        ink60: "#6E665A",
        ink40: "#A59C8E",
        ink20: "#D5CEC0",
      };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image-load-failed"));
    image.crossOrigin = "anonymous";
    image.src = src;
  });
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const chars = [...text];
  const lines: string[] = [];
  let current = "";

  for (const char of chars) {
    const next = `${current}${char}`;
    if (context.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = char;
    } else {
      current = next;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

async function buildSharePreview({
  shareUrl,
  typeCode,
  typeName,
  hookLine,
  dimensions,
  portraitUrl,
}: {
  shareUrl: string;
  typeCode: string;
  typeName: string;
  hookLine: string;
  dimensions: InkDimensions;
  portraitUrl: string | undefined;
}) {
  const palette = currentPalette();
  const canvas = document.createElement("canvas");
  const W = 810;
  const H = 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("canvas-context-unavailable");
  }

  if ("fonts" in document) {
    await Promise.allSettled([
      document.fonts.load('400 72px "Cormorant Garamond"'),
      document.fonts.load('400 36px "Noto Serif SC"'),
      document.fonts.load('400 28px "Noto Serif SC"'),
      document.fonts.load('400 22px "Noto Serif SC"'),
      document.fonts.load('400 18px "Noto Serif SC"'),
    ]);
  }

  const cx = W / 2;

  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  let y = 80;

  // Portrait
  const portraitSize = 200;
  if (portraitUrl) {
    try {
      const img = await loadImage(portraitUrl);
      ctx.drawImage(img, cx - portraitSize / 2, y, portraitSize, portraitSize);
    } catch {
      ctx.fillStyle = palette.ink20;
      ctx.fillRect(cx - portraitSize / 2, y, portraitSize, portraitSize);
    }
  } else {
    ctx.fillStyle = palette.ink20;
    ctx.fillRect(cx - portraitSize / 2, y, portraitSize, portraitSize);
  }
  y += portraitSize + 40;

  // Type code
  ctx.fillStyle = palette.ink100;
  ctx.font = '72px "Cormorant Garamond", "EB Garamond", serif';
  ctx.fillText(typeCode, cx, y + 60);
  y += 72;

  // Type name
  ctx.fillStyle = palette.ink80;
  ctx.font = '36px "Noto Serif SC", "Source Han Serif SC", serif';
  ctx.fillText(typeName, cx, y + 36);
  y += 48 + 32;

  // Hook line
  ctx.fillStyle = palette.ink60;
  ctx.font = 'italic 28px "Noto Serif SC", "Source Han Serif SC", serif';
  const hookLines = wrapText(ctx, hookLine, 560);
  hookLines.forEach((line, index) => {
    ctx.fillText(line, cx, y + index * 42);
  });
  y += hookLines.length * 42 + 48;

  // Ink lines with dimension labels
  const trackWidth = 280;
  const labelFont = '18px "Noto Serif SC", "Source Han Serif SC", serif';
  inkValues(dimensions).forEach((score, index) => {
    const lineY = y + index * 36;

    // Labels
    ctx.fillStyle = palette.ink40;
    ctx.font = labelFont;
    ctx.textAlign = "right";
    ctx.fillText(DIMENSION_LABELS[index][0], cx - trackWidth / 2 - 16, lineY + 6);
    ctx.textAlign = "left";
    ctx.fillText(DIMENSION_LABELS[index][1], cx + trackWidth / 2 + 16, lineY + 6);
    ctx.textAlign = "center";

    // Ghost track
    ctx.strokeStyle = palette.ink20;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - trackWidth / 2, lineY);
    ctx.lineTo(cx + trackWidth / 2, lineY);
    ctx.stroke();

    // Stroke
    ctx.strokeStyle = palette.ink100;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - trackWidth / 2 + strokeStart(score, trackWidth), lineY);
    ctx.lineTo(
      cx - trackWidth / 2 + strokeStart(score, trackWidth) + strokeLength(score, trackWidth),
      lineY,
    );
    ctx.stroke();
  });
  y += 3 * 36 + 48;

  // QR code
  try {
    const qrDataUrl = await QRCode.toDataURL(shareUrl, {
      width: 160,
      margin: 1,
      color: {
        dark: palette.ink100,
        light: palette.paper,
      },
    });
    const qrImage = await loadImage(qrDataUrl);
    ctx.drawImage(qrImage, cx - 80, y, 160, 160);
  } catch {
    ctx.fillStyle = palette.paper;
    ctx.fillRect(cx - 80, y, 160, 160);
  }
  y += 160 + 16;

  // Colophon
  ctx.fillStyle = palette.ink60;
  ctx.font = '22px "Noto Serif SC", "Source Han Serif SC", serif';
  ctx.fillText("晚风集", cx, y + 22);

  return canvas.toDataURL("image/png");
}

export function ShareModal({
  ciphertext,
  typeName,
  typeCode,
  hookLine,
  dimensionScores,
  portraitUrl,
  isOpen,
  onClose,
}: {
  ciphertext: string;
  typeName: string;
  typeCode: string;
  hookLine: string;
  dimensionScores: InkDimensions;
  portraitUrl: string | undefined;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(false);
  const closingTimer = useRef<number>(0);

  const shareUrl = useMemo(
    () => `${window.location.origin}/result/${ciphertext}`,
    [ciphertext],
  );

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      setClosing(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !visible) {
      return;
    }

    let cancelled = false;
    setImageUrl(null);
    setError("");

    void buildSharePreview({
      shareUrl,
      typeCode,
      typeName,
      hookLine,
      dimensions: dimensionScores,
      portraitUrl,
    })
      .then((result) => {
        if (!cancelled) {
          setImageUrl(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("无法生成分享图片。");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dimensionScores, hookLine, visible, isOpen, shareUrl, typeCode, typeName, portraitUrl]);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleClose = useCallback(() => {
    setClosing(true);
    window.clearTimeout(closingTimer.current);
    closingTimer.current = window.setTimeout(() => {
      setClosing(false);
      setVisible(false);
      onClose();
    }, CLOSE_DURATION);
  }, [onClose]);

  useEffect(() => {
    return () => window.clearTimeout(closingTimer.current);
  }, []);

  if (!visible) {
    return null;
  }

  const closingAttr = closing ? "" : undefined;

  return (
    <div className={styles.root} role="dialog" aria-modal="true" aria-label="分享结果">
      <button
        type="button"
        className={styles.backdrop}
        aria-label="关闭分享弹层"
        onClick={handleClose}
        data-closing={closingAttr}
      />
      <div className={styles.panelWrap}>
        <div className={styles.panel} data-closing={closingAttr}>
          <div className={styles.handle} />
          <button type="button" className={styles.close} onClick={handleClose} aria-label="关闭">
            ×
          </button>
          {imageUrl ? (
            <img className={styles.preview} src={imageUrl} alt={`${typeName} 的分享卡`} />
          ) : error ? (
            <p className={styles.error}>{error}</p>
          ) : (
            <div className={styles.loading}>
              <div className={styles.loadingBlock} style={{ width: 64, height: 64, animationDelay: "0s" }} />
              <div className={styles.loadingBlock} style={{ width: 100, height: 8, animationDelay: "0.2s" }} />
              <div className={styles.loadingBlock} style={{ width: 72, height: 6, animationDelay: "0.4s" }} />
              <p className={styles.loadingText}>正在整理分享卡…</p>
            </div>
          )}
          <div className={`${styles.actions}${imageUrl ? "" : ` ${styles.actionsDisabled}`}`}>
            <a
              className={styles.action}
              href={imageUrl ?? undefined}
              download={imageUrl ? `whisper-${ciphertext}.png` : undefined}
              onClick={() => track("share_save")}
            >
              保存图片
            </a>
            <button
              type="button"
              className={styles.action}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  track("share_copy");
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? "已复制" : "复制链接"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
