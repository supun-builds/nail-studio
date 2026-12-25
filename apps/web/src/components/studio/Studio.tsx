"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { analysePhoto, type AnalysedPhoto } from "@/lib/photo";
import { applyPolish, prepareNails } from "@/lib/polish";
import { toShades } from "@/lib/customColours";
import { SHADES, type Finish } from "@/lib/shades";
import { addCustomColour, removeCustomColour, useCustomColours } from "@/lib/useCustomColours";
import { BottleCarousel } from "./BottleCarousel";
import { CustomColours } from "./CustomColours";
import { FinishPicker } from "./FinishPicker";
import { ShadePicker } from "./ShadePicker";
import { UploadStage } from "./UploadStage";

type Status =
  | { step: "empty"; error?: string }
  | { step: "working" }
  | { step: "ready"; photo: AnalysedPhoto };

const plain = "rounded-full border border-line px-4 py-2.5 text-sm font-medium hover:border-ink";

export function Studio() {
  const [status, setStatus] = useState<Status>({ step: "empty" });
  // The one selection everything shares. A colour code, not a position in the list,
  // because positions move when a custom colour is removed.
  const [selectedHex, setSelectedHex] = useState(SHADES[0].hex);
  const [finish, setFinish] = useState<Finish>("glossy");
  const [showOriginal, setShowOriginal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Custom colours stand in the circle after the default ones.
  const customColours = useCustomColours();
  const customShades = useMemo(() => toShades(customColours), [customColours]);
  const shades = useMemo(() => [...SHADES, ...customShades], [customShades]);
  // Another tab may have removed the selected colour; then the first shade is used.
  const selected = Math.max(
    0,
    shades.findIndex((option) => option.hex === selectedHex),
  );
  const shade = shades[selected];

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
  }, [photo, nails, shade.hex, finish, showOriginal]);

  function addColour(hex: string) {
    const saved = addCustomColour(hex);
    setSelectedHex(hex);
    return saved;
  }

  function removeColour(hex: string) {
    // Removing the colour being worn moves on to the bottle before it.
    if (hex === shade.hex) setSelectedHex(shades[selected - 1].hex);
    removeCustomColour(hex);
  }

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
    <div className="grid min-h-dvh lg:h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_19rem]">
      <main className="flex min-h-[50dvh] items-center justify-center p-4 lg:min-h-0 lg:p-8">
        {photo ? (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={
              showOriginal ? "Your original photo" : `Your hand with ${shade.name} polish, ${finish}`
            }
            className="max-h-[70dvh] max-w-full rounded-3xl shadow-xl lg:max-h-full"
          />
        ) : (
          <UploadStage
            working={status.step === "working"}
            error={status.step === "empty" ? status.error : undefined}
            onFile={open}
          />
        )}
      </main>

      <section
        aria-label="Polish"
        className="flex flex-col items-center gap-5 px-4 py-6 lg:justify-center-safe lg:overflow-y-auto lg:px-6 lg:py-8"
      >
        <FinishPicker finish={finish} onFinish={setFinish} />
        <BottleCarousel
          shades={shades}
          selected={selected}
          onSelect={(index) => setSelectedHex(shades[index].hex)}
        />
        <div aria-live="polite" className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">{shade.name}</h2>
          <p className="text-muted">{shade.hex.toUpperCase()}</p>
        </div>
        <p className="text-sm text-muted">Drag or scroll to turn the collection</p>
      </section>

      <aside className="flex flex-col gap-8 bg-panel p-6 lg:overflow-y-auto">
        <p className="text-sm font-semibold">Nail Studio</p>
        <ShadePicker shades={SHADES} selectedHex={shade.hex} onSelect={setSelectedHex} />
        <CustomColours
          allShades={shades}
          customShades={customShades}
          selectedHex={shade.hex}
          onSelect={setSelectedHex}
          onAdd={addColour}
          onRemove={removeColour}
        />

        {photo && (
          <div className="mt-auto flex flex-col gap-3">
            <p className="text-sm text-muted" role="status">
              {photo.nailCount === 1 ? "1 nail found." : `${photo.nailCount} nails found.`} Colours
              on screen are a guide and can differ from the bottle.
            </p>
            <button
              onClick={download}
              className="rounded-full bg-plum px-5 py-3 font-medium text-white hover:bg-ink"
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
