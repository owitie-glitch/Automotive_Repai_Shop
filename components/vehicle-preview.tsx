"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, Pipette } from "lucide-react";
import { matchVehicle, paints } from "@/lib/vehicles";
import { compress, read } from "@/lib/store";
import { message, vehicle } from "@/lib/model";

// Recolour only the paint, preserving neutral glass, tyres and reflections.
function paint(context: CanvasRenderingContext2D, hex: string) {
  const el = context.canvas;
  const bitmap = context.getImageData(0, 0, el.width, el.height),
    pixels = bitmap.data;
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  // Light paints reflect more ambient light than the blue base.
  const lift = 0.35 + 0.95 * Math.min(...rgb) ** 3;
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2];
    const blue = b - Math.max(r, g);
    if (blue <= 3) continue;
    const amount = Math.min(1, (blue - 3) / 22);
    const base = 0.75 * r + 0.25 * g;
    const light = (b - base) * (1 + lift * (1 - b / 255));
    for (let c = 0; c < 3; c++) {
      pixels[i + c] += amount * (base + light * rgb[c] - pixels[i + c]);
    }
  }
  context.putImageData(bitmap, 0, 0);
}

type Props = {
  id: string;
  hex: string;
  label: string;
};

function VehiclePhoto({ id, hex, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<HTMLImageElement>();
  useEffect(() => {
    const image = new Image();
    image.onload = () => setPhoto(image);
    image.src = "/images/vehicles/" + id + ".webp";
    return () => {
      image.onload = null;
    };
  }, [id]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d", { willReadFrequently: true });
    if (!el || !ctx || !photo) return;
    const request = requestAnimationFrame(() => {
      ctx.drawImage(photo, 0, 0);
      paint(ctx, hex);
    });
    return () => cancelAnimationFrame(request);
  }, [photo, hex]);

  return (
    <div className="vehicle-photo">
      <canvas
        ref={canvas}
        width={photo?.naturalWidth ?? 1200}
        height={photo?.naturalHeight ?? 800}
        data-car={id}
        role="img"
        aria-label={label}
      />
    </div>
  );
}

export default function VehiclePreview({
  details,
  onChoose,
}: {
  details: typeof vehicle & { colour: string };
  onChoose?: (colour: string) => void;
}) {
  const { make, model, year, colour } = details;
  const match = matchVehicle(make, model, year);
  const empty = !make.trim() && !model.trim();
  const car = empty ? matchVehicle("VW", "Golf Mk7", "") : match;
  const custom = colour.startsWith("#");
  const hex = custom
    ? colour
    : paints[colour as keyof typeof paints] || paints.Silver;
  const [personal, setPersonal] = useState<{ key: string; url: string }>();
  const [error, fail] = useState("");
  const key = make.trim() + "/" + model.trim();
  const own = personal?.key === key ? personal.url : "";
  const label = car
    ? car.make + " " + car.model
    : [make, model].join(" ").trim();
  return (
    <div className="vehicle-preview">
      {car ? (
        <VehiclePhoto
          key={car.id}
          id={car.id}
          label={label + " · " + (colour || "Silver")}
          hex={hex}
        />
      ) : (
        <div className="vehicle-photo">
          {own ? (
            <img src={own} alt="Your vehicle" />
          ) : (
            <img className="engine-backdrop" src="/images/motor.webp" alt="" />
          )}
        </div>
      )}
      <div className="vehicle-caption" aria-live="polite">
        <span>
          {empty
            ? "Example"
            : match
              ? "Preview"
              : own
                ? "Your photo"
                : "Vehicle"}
        </span>
        <strong>{label}</strong>
      </div>
      {!car && make.trim() && model.trim() && onChoose && (
        <div className="own-photo">
          {own ? (
            <button type="button" onClick={() => setPersonal(undefined)}>
              Remove preview photo
            </button>
          ) : (
            <label>
              <Camera size={17} /> Preview your own photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  fail("");
                  try {
                    setPersonal({ key, url: await read(await compress(file)) });
                  } catch (e) {
                    fail(message(e));
                  }
                }}
              />
            </label>
          )}
          <small>Local preview only · Original photo colours</small>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
      {onChoose ? (
        <fieldset className="paint-picker">
          <legend>
            Vehicle colour <span>{colour || "Optional"}</span>
          </legend>
          <div className="paints">
            {Object.entries(paints).map(([name, value]) => (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={colour === name}
                onClick={() => onChoose(colour === name ? "" : name)}
              >
                <span style={{ backgroundColor: value }} />
              </button>
            ))}
            <label
              className="custom-paint"
              title="Custom colour"
              data-active={custom}
            >
              <span style={custom ? { backgroundColor: colour } : undefined}>
                <Pipette size={16} />
              </span>
              <input
                type="color"
                aria-label="Custom colour"
                value={hex}
                onChange={(e) => onChoose(e.target.value)}
              />
            </label>
          </div>
        </fieldset>
      ) : (
        colour && (
          <div className="saved-colour">
            <span style={{ backgroundColor: hex }} />
            {colour}
          </div>
        )
      )}
    </div>
  );
}
