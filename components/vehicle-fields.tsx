"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  byMake,
  golfModels,
  makeName,
  makes,
  matchesSearch,
  matchVehicle,
} from "@/lib/vehicles";

type Choice = { name: string; make: string; id?: string; hint?: string };
const brands = makes.map((make) => ({
  name: make,
  make,
  hint: byMake.get(make)?.length + " models",
}));
const catalogue = makes.flatMap((make) => byMake.get(make) ?? []);
const quickPicks: Record<string, string[]> = {
  Toyota: ["Starlet", "Probox", "Vitz", "Corolla Fielder"],
  Volkswagen: golfModels,
  Honda: ["Fit", "Civic", "Vezel", "CR-V"],
  Nissan: ["Note", "March", "X-Trail", "Navara"],
  Subaru: ["Forester", "Impreza", "Legacy", "Outback"],
  Mazda: ["Demio", "Axela", "CX-3", "CX-5"],
  BMW: ["3 Series", "5 Series", "X3", "X5"],
  "Mercedes-Benz": ["C-Class", "E-Class", "GLC", "GLE"],
  Audi: ["A3", "A4", "Q3", "Q5"],
};

function Picker({
  name,
  value,
  items,
  placeholder,
  onType,
  onPick,
}: {
  name: "make" | "model";
  value: string;
  items: Choice[];
  placeholder: string;
  onType: (value: string) => void;
  onPick: (item: Choice) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [query, search] = useState("");
  const results = query
    ? items.filter(
        (item) =>
          matchesSearch(query, item.name, item.id) ||
          (item.id &&
            matchesSearch(query, item.make + " " + item.name, item.id)),
      )
    : items;
  const visible = open && results.length > 0;
  function show(text = "") {
    search(text);
    setActive(-1);
    setOpen(true);
  }
  function choose(item: Choice) {
    onPick(item);
    setOpen(false);
    input.current?.blur();
  }
  return (
    <div className="car-picker">
      <label htmlFor={id}>Vehicle {name}</label>
      <div className="picker-control">
        <input
          ref={input}
          name={name}
          id={id}
          required
          pattern=".*\S.*"
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          role="combobox"
          aria-expanded={visible}
          aria-autocomplete="list"
          aria-controls={visible ? id + "-list" : undefined}
          aria-activedescendant={
            visible && results[active] ? id + "-" + active : undefined
          }
          onFocus={() => show()}
          onClick={() => {
            if (!open) show();
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            onType(e.target.value);
            show(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              setOpen(false);
              return;
            }
            if (
              e.key === "Enter" &&
              visible &&
              (results[active] || results.length === 1)
            ) {
              e.preventDefault();
              choose(results[active] ?? results[0]);
              return;
            }
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            if (!items.length) return;
            if (!visible) show();
            const size = visible ? results.length : items.length;
            const next =
              !visible || active < 0
                ? e.key === "ArrowDown"
                  ? 0
                  : size - 1
                : (active + (e.key === "ArrowDown" ? 1 : -1) + size) % size;
            setActive(next);
            requestAnimationFrame(() =>
              document
                .getElementById(id + "-" + next)
                ?.scrollIntoView({ block: "nearest" }),
            );
          }}
        />
        {items.length > 0 && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={"Browse vehicle " + name + "s"}
            aria-expanded={visible}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (visible) {
                setOpen(false);
              } else {
                input.current?.focus();
                show();
              }
            }}
          >
            <ChevronDown size={18} />
          </button>
        )}
        {visible && (
          <ul
            role="listbox"
            id={id + "-list"}
            aria-label={"Vehicle " + name + " choices"}
            key={query}
            onMouseDown={(e) => e.preventDefault()}
          >
            {results.map((item, i) => (
              <li
                key={item.id ?? item.make}
                role="option"
                id={id + "-" + i}
                aria-label={item.name}
                aria-selected={value === item.name}
                data-active={active === i}
                onClick={() => choose(item)}
              >
                {item.id && (
                  <img
                    src={"/images/vehicles/" + item.id + ".webp"}
                    loading="lazy"
                    width={60}
                    height={40}
                    alt=""
                  />
                )}
                {item.name}
                {item.hint && <small>{item.hint}</small>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function VehicleFields({
  make,
  model,
  year,
  shortcuts,
  onChange,
}: {
  make: string;
  model: string;
  year: string;
  shortcuts: boolean;
  onChange: (make: string, model: string) => void;
}) {
  const brand = makeName(make);
  const choices = brand
    ? (byMake.get(brand) ?? [])
    : make.trim()
      ? []
      : catalogue;
  const items = choices.map((v) => ({
    ...v,
    name: v.model,
    hint: brand ? undefined : v.make,
  }));
  const selected = matchVehicle(make, model, year);
  function changeBrand(next: string) {
    const keep = !make.trim() || !brand || makeName(next) === brand;
    onChange(next, keep ? model : "");
  }
  const quickBrand = brand ?? "Volkswagen";
  const picks =
    quickPicks[quickBrand] ?? choices.slice(0, 4).map((v) => v.model);
  return (
    <>
      <Picker
        name="make"
        value={make}
        items={brands}
        placeholder="Choose or type make"
        onType={changeBrand}
        onPick={(item) => changeBrand(item.make)}
      />
      <Picker
        name="model"
        value={model}
        items={items}
        placeholder={
          brand
            ? "Search " + choices.length + " models"
            : "Choose or type model"
        }
        onType={(text) => onChange(make, text)}
        onPick={(item) => onChange(item.make, item.name)}
      />
      {shortcuts && (brand || (!make.trim() && !model.trim())) && (
        <div
          className="model-choices"
          role="group"
          aria-label={quickBrand + " shortcuts"}
        >
          {picks.map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={selected?.model === name}
              onClick={() => onChange(quickBrand, name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
