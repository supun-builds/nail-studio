"use client";

import { useState } from "react";

type Props = { working: boolean; error?: string; onFile: (file: File) => void };

export function UploadStage({ working, error, onFile }: Props) {
  const [dragging, setDragging] = useState(false);

  if (working) {
    return (
      <p role="status" className="animate-pulse text-xl font-medium motion-reduce:animate-none">
        Finding your nails…
      </p>
    );
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      className={`flex w-full max-w-xl flex-col items-start gap-5 rounded-3xl p-6 lg:p-10 ${dragging ? "bg-white" : ""}`}
    >
      <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance lg:text-6xl">
        See the colour on your own hand
      </h1>
      <p className="max-w-md text-lg text-muted">
        Lay your hand flat in daylight, nails facing up, and take a photo from above.
      </p>
      {error && (
        <p role="alert" className="max-w-md rounded-xl bg-white px-4 py-3">
          {error}
        </p>
      )}
      <label className="cursor-pointer rounded-full bg-ink px-6 py-3.5 font-medium text-white hover:bg-black has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink">
        Choose a photo
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onFile(file);
          }}
        />
      </label>
      <p className="max-w-md text-sm text-muted">
        We send a smaller copy to our server to find your nails. We don&apos;t save it.
      </p>
    </div>
  );
}
