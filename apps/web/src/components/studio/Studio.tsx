"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { analysePhoto, type AnalysedPhoto } from "@/lib/photo";
import { applyPolish, prepareNails } from "@/lib/polish";
import type { Finish, Shade } from "@/lib/shades";
import { ShadePicker } from "./ShadePicker";
import { UploadStage } from "./UploadStage";
import { SHADES } from "@/lib/shades";

type Status =
  | { step: "empty"; error?: string }
  | { step: "working" }
  | { step: "ready"; photo: AnalysedPhoto };

const plain = "rounded-full border border-line px-4 py-2.5 text-sm font-medium hover:border-ink";

export function Studio() {
  const [status, setStatus] = useState<Status>({ step: "empty" });
  const [shade, setShade] = useState<Shade>(SHADES[0]);
  const [finish, setFinish] = useState<Finish>("glossy");
  const [showOriginal, setShowOriginal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const photo = status.step === "ready" ? status.photo : null;
  const nails = useMemo(() => photo && prepareNails(photo.pixels, photo.mask), [photo]);

  useEffect(() => {
    if (!photo || !nails || !canvasRef.current) return;
    const canvas = canvasRef.current;
    if (canvas.width !== photo.pixels.width) canvas.width = photo.pixels.width;
    if (canvas.height !== photo.pixels.height) canvas.height = photo.pixels.height;
    canvas
      .getContext("2d")!
      .putImageData(
        showOriginal ? photo.pixels : applyPolish(photo.pixels, nails, shade.hex, finish),
        0,
        0,
      );
  }, [photo, nails, shade, finish, showOriginal]);

  async function open(file: File) {
    setStatus({ step: "working" });
    setShowOriginal(false);
    try {
      const result = await analysePhoto(file);
      setStatus(
        result.nailCount > 0
          ? { step: "ready", photo: result }
          : {
              step: "empty",
              error:
                "We couldn't find any nails in that photo. Try one in daylight, from closer up, with the back of your hand facing the camera.",
            },
      );
    } catch (error) {
      setStatus({
        step: "empty",
        error: error instanceof Error ? error.message : "Something went wrong. Try again.",
      });
    }
  }

  function download() {
    if (!photo || !nails) return;
    const canvas = document.createElement("canvas");
    canvas.width = photo.pixels.width;
    canvas.height = photo.pixels.height;
    canvas
      .getContext("2d")!
      .putImageData(applyPolish(photo.pixels, nails, shade.hex, finish), 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `nail-studio-${shade.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      "image/jpeg",
      0.95,
    );
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:flex-row">
      <main className="relative flex min-h-[56dvh] flex-1 items-center justify-center bg-table p-4 lg:min-h-0 lg:p-10">
        {photo ? (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={
              showOriginal ? "Your original photo" : `Your hand with ${shade.name} polish, ${finish}`
            }
            className="max-h-[70dvh] max-w-full lg:max-h-full"
          />
        ) : (
          <UploadStage
            working={status.step === "working"}
            error={status.step === "empty" ? status.error : undefined}
            onFile={open}
          />
        )}
      </main>

      <aside className="flex flex-col gap-8 p-6 lg:w-[25rem] lg:overflow-y-auto lg:p-9">
        <p className="text-sm font-semibold">Nail Studio</p>
        <ShadePicker shade={shade} finish={finish} onShade={setShade} onFinish={setFinish} />

        {photo && (
          <div className="mt-auto flex flex-col gap-3">
            <p className="text-sm text-muted" role="status">
              {photo.nailCount === 1 ? "1 nail found." : `${photo.nailCount} nails found.`} Colours
              on screen are a guide and can differ from the bottle.
            </p>
            <button
              onClick={download}
              className="rounded-full bg-ink px-5 py-3 font-medium text-white hover:bg-black"
            >
              Download this look
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                aria-pressed={showOriginal}
                onClick={() => setShowOriginal((on) => !on)}
                className={`${plain} aria-pressed:border-ink aria-pressed:bg-white`}
              >
                {showOriginal ? "Show polish" : "Show original"}
              </button>
              <button onClick={() => setStatus({ step: "empty" })} className={plain}>
                New photo
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
