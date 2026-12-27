"use client";
import { useState, useRef } from "react";
import {
  Expand,
  X,
  ChevronsLeftRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useSite, Title } from "./shell";
export function Portfolio({ standalone = false }: { standalone?: boolean }) {
  const {
    config: { projects, gallery },
  } = useSite();
  const dialog = useRef<HTMLDialogElement>(null);
  const [cat, filter] = useState("All"),
    [pic, select] = useState({ url: "", caption: "" });
  const open = (url: string, caption: string) => {
    select({ url, caption });
    dialog.current?.showModal();
  };
  return (
    <section className="stripe" id="work">
      <div className="wrap section">
        <div className="sectionhead">
          <Title tag="Our Work" primary={standalone}>
            Workshop projects
          </Title>
          {projects.length > 0 && (
            <div className="systems">
              {["All", ...new Set(projects.map((p) => p.category))].map((c) => (
                <button
                  aria-pressed={c === cat}
                  key={c}
                  onClick={() => filter(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        {projects.some((p) => p.demo) && (
          <p className="mb-6">
            Demonstration projects and workshop imagery. These examples use
            generated photographs.
          </p>
        )}
        <div className="projects">
          {projects
            .filter((p) => cat === "All" || cat === p.category)
            .map((p, i) => (
              <article key={p.title + i}>
                <Compare {...p} />
                <h3>{p.title}</h3>
                <p>{p.description}</p>
                <div className="previews">
                  {[p.before, p.after].map((url, j) => (
                    <button
                      key={j}
                      onClick={() =>
                        open(url, p.title + (j ? " · After" : " · Before"))
                      }
                    >
                      <Expand />
                      {j ? "After" : "Before"}
                    </button>
                  ))}
                </div>
              </article>
            ))}
        </div>
        {gallery.length > 0 && (
          <>
            <h3 className="mt-12 mb-5">Workshop gallery</h3>
            <div className="servicegrid">
              {gallery.map(({ url, caption }, i) => (
                <button
                  className="thumb"
                  key={i}
                  onClick={() => open(url, caption)}
                >
                  <img loading="lazy" src={url} alt={caption} />
                  <Expand />
                </button>
              ))}
            </div>
          </>
        )}
        {!projects.length && !gallery.length && (
          <p>
            Project photography will appear here once approved for publication.
          </p>
        )}
        <dialog ref={dialog} onClick={() => dialog.current?.close()}>
          <button className="round" aria-label="Close preview">
            <X />
          </button>
          {pic.url && <img src={pic.url} alt={pic.caption} />}
          <p>{pic.caption}</p>
        </dialog>
      </div>
    </section>
  );
}
function Compare({ before, after }: { before: string; after: string }) {
  const [n, move] = useState(50);
  return (
    <div className="compare">
      <img loading="lazy" src={after} alt="After repair" />
      <img
        loading="lazy"
        src={before}
        alt="Before repair"
        style={{ clipPath: "inset(0 " + (100 - n) + "% 0 0)" }}
      />
      <span style={{ left: n + "%" }}>
        <ChevronsLeftRight />
      </span>
      <input
        type="range"
        aria-label="Compare repair photos"
        value={n}
        onChange={(e) => move(+e.target.value)}
      />
    </div>
  );
}
export function Reviews() {
  const {
      config: { reviews, info },
    } = useSite(),
    [i, pick] = useState(0);
  if (!reviews.length && !info.google) return null;
  return (
    <section className="wrap section border-b border-white/15">
      <Title tag="Customer reviews">From our customers</Title>
      {reviews[i] && (
        <blockquote key={i} className="my-8 text-2xl">
          “{reviews[i].quote}”<p>{reviews[i].author}</p>
        </blockquote>
      )}
      <div className="actions">
        {reviews.length > 1 && (
          <>
            <button
              className="round"
              aria-label="Previous review"
              onClick={() => pick((i + reviews.length - 1) % reviews.length)}
            >
              <ChevronLeft />
            </button>
            <button
              className="round"
              aria-label="Next review"
              onClick={() => pick((i + 1) % reviews.length)}
            >
              <ChevronRight />
            </button>
          </>
        )}
        {info.google && (
          <a className="textlink" href={info.google}>
            Reviews on Google
          </a>
        )}
      </div>
    </section>
  );
}
