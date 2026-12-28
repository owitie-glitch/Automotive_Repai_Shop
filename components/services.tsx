"use client";
import { useState } from "react";
import { ChevronRight, Plus, Minus, MessagesSquare, Truck } from "lucide-react";
import { Title, Tag, Book, useSite } from "./shell";
import { recoverySlug } from "@/lib/model";
export function Services({ standalone = false }: { standalone?: boolean }) {
  const { config, ready } = useSite(),
    [expanded, expand] = useState(false);
  const all = standalone || expanded;
  const services = config.services.filter((s) => s.enabled);
  const recovery = services.find((s) => s.slug === recoverySlug);
  return (
    <section id="services" className="wrap section">
      <div className="sectionhead">
        <Title tag="Our Services" primary={standalone}>
          Complete Automotive Care
        </Title>
        {!standalone && services.length > 3 && (
          <button
            className="textlink"
            aria-expanded={all}
            onClick={() => expand(!all)}
          >
            {all ? "Show fewer services" : "View All Services"}
            {all ? <Minus /> : <Plus />}
          </button>
        )}
      </div>
      <div className="servicegrid">
        {(all ? services : services.slice(0, 3)).map((s) => (
          <a
            key={s.slug}
            className="service"
            href={"/services/" + s.slug + "/"}
          >
            <div>
              <img src={s.image} loading="lazy" alt="" />
            </div>
            <h3>
              {s.name}
              <ChevronRight />
            </h3>
            <p>{s.description}</p>
          </a>
        ))}
        {all && services.length > 0 && (
          <a className="quoteBlock" href="/quote/">
            <MessagesSquare />
            <h3>Unsure what’s wrong?</h3>
            <p>Describe the issue and attach photos.</p>
            <b>Request a Quotation</b>
          </a>
        )}
      </div>
      {!all && recovery && !services.slice(0, 3).includes(recovery) && (
        <a
          className="textlink recovery-shortcut"
          href={"/services/" + recovery.slug + "/"}
        >
          <Truck aria-hidden size={21} />
          {recovery.name}
          <ChevronRight aria-hidden size={18} />
        </a>
      )}
      {ready && !services.length && (
        <a href="/quote/" className="btn">
          Request a Quotation
        </a>
      )}
    </section>
  );
}
const systems: [string, number, number, string, string][] = [
  [
    "Engine",
    29,
    43,
    "engine-repairs",
    "The engine produces the power that moves your vehicle.",
  ],
  [
    "Transmission",
    47,
    65,
    "transmission-repairs",
    "The transmission transfers engine power to the wheels through different gear ratios.",
  ],
  [
    "Brakes",
    25,
    67,
    "brakes-and-suspension",
    "The brakes use friction to slow the wheels and bring your car to a stop.",
  ],
  [
    "Suspension",
    78,
    42,
    "brakes-and-suspension",
    "Springs and dampers absorb bumps and keep the tyres in contact with the road.",
  ],
  [
    "Electrical systems",
    65,
    61,
    "electrical-and-ac",
    "The battery and alternator supply power for starting, lighting and onboard electronics.",
  ],
  [
    "Wheels",
    85,
    73,
    "wheel-alignment",
    "Wheel alignment affects how your car steers and how evenly the tyres wear.",
  ],
  [
    "Bodywork & Paint",
    54,
    17,
    "bodywork-and-painting",
    "Body panels shape the exterior, while primer, paint and clear coat help protect the metal underneath.",
  ],
  [
    "Interior Repair & Modification",
    55,
    41,
    "interior-repair-modification",
    "The cabin includes seat upholstery, door panels, interior trim and the headliner.",
  ],
];
export function Vehicle() {
  const { config, ready } = useSite();
  const [i, choose] = useState(0);
  const [name, , , slug, overview] = systems[i];
  const s = config.services.find(
    (service) => service.slug === slug && service.enabled,
  );
  return (
    <section className="section wrap" id="vehicle-explorer">
      <Title tag="Vehicle Explorer">Explore your vehicle</Title>
      <div className="systems">
        {systems.map(([name], j) => (
          <button key={name} aria-pressed={i === j} onClick={() => choose(j)}>
            {name}
          </button>
        ))}
      </div>
      <div className="explorer">
        <div className="vehicle">
          <img
            loading="lazy"
            src="/images/vehicle.webp"
            alt="Side view of a vehicle showing its bodywork, cabin and internal systems"
          />
          {systems.map(([name, x, y], j) => (
            <button
              key={name}
              aria-label={"Explore " + name}
              aria-pressed={i === j}
              className="hot"
              style={{ left: x + "%", top: y + "%" }}
              onClick={() => choose(j)}
            >
              <Plus />
            </button>
          ))}
        </div>
        <div className="systemdesc" aria-live="polite">
          <Tag>{name}</Tag>
          {s ? (
            <>
              <a href={"/services/" + s.slug + "/"}>
                <h3>{s.name}</h3>
              </a>
              <p>{s.description}</p>
              <Book slug={s.slug} />
            </>
          ) : (
            <>
              <p>{overview}</p>
              {ready && (
                <a className="btn" href="/quote/">
                  Request a Quotation
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
