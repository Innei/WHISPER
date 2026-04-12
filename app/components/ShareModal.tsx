import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

import type { InkDimensions } from "~/lib/logic/ink";
import { inkValues, strokeLength, strokeStart } from "~/lib/logic/ink";
import * as styles from "./ShareModal.css";

function currentPalette() {
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return dark
    ? {
        paper: "#14120E",
        ink100: "#E8E2D4",
        ink80: "#C9C2B2",
        ink60: "#8E8776",
        ink20: "#2E2B24",
      }
    : {
        paper: "#F5F2EC",
        ink100: "#1A1714",
        ink80: "#3A342C",
        ink60: "#6E665A",
        ink20: "#D5CEC0",
      };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image-load-failed"));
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
}: {
  shareUrl: string;
  typeCode: string;
  typeName: string;
  hookLine: string;
  dimensions: InkDimensions;
}) {
  const palette = currentPalette();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("canvas-context-unavailable");
  }

  if ("fonts" in document) {
    await Promise.allSettled([
      document.fonts.load('400 72px "Cormorant Garamond"'),
      document.fonts.load('400 36px "Noto Serif SC"'),
      document.fonts.load('400 22px "Noto Serif SC"'),
    ]);
  }

  context.fillStyle = palette.paper;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textAlign = "center";
  context.textBaseline = "alphabetic";

  context.fillStyle = palette.ink100;
  context.font =
    '72px "Cormorant Garamond", "EB Garamond", serif';
  context.fillText(typeCode, 540, 180);

  context.fillStyle = palette.ink80;
  context.font =
    '36px "Noto Serif SC", "Source Han Serif SC", serif';
  context.fillText(typeName, 540, 260);

  context.fillStyle = palette.ink60;
  context.font =
    'italic 28px "Noto Serif SC", "Source Han Serif SC", serif';
  const hookLines = wrapText(context, hookLine, 640);
  hookLines.forEach((line, index) => {
    context.fillText(line, 540, 340 + index * 42);
  });

  const trackWidth = 320;
  const centerX = 540;
  const firstY = 500;
  inkValues(dimensions).forEach((score, index) => {
    const y = firstY + index * 24;
    context.strokeStyle = palette.ink20;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(centerX - trackWidth / 2, y);
    context.lineTo(centerX + trackWidth / 2, y);
    context.stroke();

    context.strokeStyle = palette.ink100;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(centerX - trackWidth / 2 + strokeStart(score, trackWidth), y);
    context.lineTo(
      centerX - trackWidth / 2 + strokeStart(score, trackWidth) + strokeLength(score, trackWidth),
      y,
    );
    context.stroke();
  });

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
    context.drawImage(qrImage, 460, 680, 160, 160);
  } catch {
    context.fillStyle = palette.paper;
    context.fillRect(460, 680, 160, 160);
  }

  context.fillStyle = palette.ink60;
  context.font =
    '22px "Noto Serif SC", "Source Han Serif SC", serif';
  context.fillText("晚风集", 540, 900);

  return canvas.toDataURL("image/png");
}

export function ShareModal({
  ciphertext,
  typeName,
  typeCode,
  hookLine,
  dimensionScores,
  isOpen,
  onClose,
}: {
  ciphertext: string;
  typeName: string;
  typeCode: string;
  hookLine: string;
  dimensionScores: InkDimensions;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(
    () => `${window.location.origin}/result/${ciphertext}`,
    [ciphertext],
  );

  useEffect(() => {
    if (!isOpen) {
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
  }, [dimensionScores, hookLine, isOpen, shareUrl, typeCode, typeName]);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className={styles.root} role="dialog" aria-modal="true" aria-label="分享结果">
      <button
        type="button"
        className={styles.backdrop}
        aria-label="关闭分享弹层"
        onClick={onClose}
      />
      <div className={styles.panelWrap}>
        <div className={styles.panel}>
          <button type="button" className={styles.close} onClick={onClose} aria-label="关闭">
            ×
          </button>
          {imageUrl ? (
            <img className={styles.preview} src={imageUrl} alt={`${typeName} 的分享卡`} />
          ) : error ? (
            <p className={styles.error}>{error}</p>
          ) : (
            <p className={styles.error}>正在整理分享卡。</p>
          )}
          <div className={styles.actions}>
            {imageUrl ? (
              <a className={styles.action} href={imageUrl} download={`whisper-${ciphertext}.png`}>
                保存图片
              </a>
            ) : null}
            <button
              type="button"
              className={styles.action}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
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
