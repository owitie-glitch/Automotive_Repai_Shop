"use client";
import { useSite, Title, Book } from "./shell";
import { recoverySlug } from "@/lib/model";
import RecoveryContact from "./recovery-contact";
import { Check } from "lucide-react";
export default function Detail({ slug }: { slug: string }) {
  const { config, ready } = useSite(),
    s = config.services.find((s) => s.slug === slug && s.enabled);
  return (
    <div className="wrap section">
      <a className="textlink mb-10" href="/services/">
        All Services
      </a>
      {s ? (
        <div className="split">
          <img className="w-full" src={s.image} alt={s.name} />
          <div>
            <Title tag="Our Services" primary>
              {s.name}
            </Title>
            {slug === recoverySlug && <RecoveryContact showCallback />}
            <p>{s.detail}</p>
            {s.checks.map((c) => (
              <div className="flex gap-3 my-3" key={c}>
                <Check color="var(--accent)" />
                {c}
              </div>
            ))}
            <div className="actions mt-8">
              <Book
                slug={slug}
                label={slug === recoverySlug ? "Schedule a Tow" : undefined}
              />
              <a className="btn outline" href={"/quote/?service=" + slug}>
                Request a Quotation
              </a>
            </div>
          </div>
        </div>
      ) : (
        <p>{ready ? "This service is unavailable." : "Loading…"}</p>
      )}
    </div>
  );
}
