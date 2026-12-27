import fleet from "./fleet.json";

export const paints = {
  White: "#fcfcfc",
  Silver: "#bbc1cb",
  Grey: "#676d78",
  Black: "#191b20",
  Red: "#f51c18",
  Blue: "#1456f6",
  Green: "#098952",
  Yellow: "#ffbf0b",
};
export const golfModels = ["Golf Mk5", "Golf Mk6", "Golf Mk7", "Golf Mk8"];
export const models = [
  ...golfModels.map((model, i) => ({
    make: "Volkswagen",
    model,
    id: "mk" + (i + 5),
  })),
  { make: "Volkswagen", model: "Polo", id: "polo" },
  { make: "Volkswagen", model: "Tiguan", id: "tiguan" },
  { make: "Volkswagen", model: "Passat", id: "passat" },
  { make: "Toyota", model: "Corolla", id: "corolla" },
  { make: "Toyota", model: "RAV4", id: "rav4" },
  { make: "Honda", model: "Fit", id: "fit" },
  { make: "Mazda", model: "CX-5", id: "cx5" },
  { make: "Subaru", model: "Forester", id: "forester" },
  { make: "BMW", model: "3 Series", id: "3series" },
  { make: "Mercedes-Benz", model: "C-Class", id: "cclass" },
  { make: "Audi", model: "A4", id: "a4" },
  ...fleet,
];
export const makes = [...new Set(models.map((v) => v.make))].sort();
export const byMake = new Map(
  makes.map((make) => [
    make,
    models
      .filter((v) => v.make === make)
      .sort((a, b) => a.model.localeCompare(b.model, "en", { numeric: true })),
  ]),
);
const aliases: Record<string, string[]> = {
  corollaaxio: ["Axio"],
  corollafielder: ["Fielder"],
  corollacross: ["Cross"],
  landcruiserprado: ["Prado", "LC Prado"],
  landcruiser: ["LC"],
  mazda3: ["3"],
  mazda6: ["6"],
  l200: ["Triton"],
  stepwgn: ["Stepwagon"],
  gclass: ["G Wagon"],
};
export function matchesSearch(query: string, name: string, id?: string) {
  const key = normal(query);
  return (
    normal(name).includes(key) ||
    (id && aliases[id]?.some((a) => normal(a).includes(key))) ||
    (!id && makeName(query) === name)
  );
}
function normal(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}
export function makeName(make: string) {
  const key = normal(make);
  if (
    ["vw", "volkswagen", "volkswagon", "vwgolf", "volkswagengolf"].includes(key)
  )
    return "Volkswagen";
  if (key === "mercedes" || key === "benz") return "Mercedes-Benz";
  return makes.find((m) => normal(m) === key);
}
function golfByYear(year: number) {
  // Avoid assuming a generation in transition years. Explicit model text always wins.
  if (year > 2003 && year < 2008) return 5;
  if (year > 2008 && year < 2012) return 6;
  if (year > 2012 && year < 2019) return 7;
  if (year >= 2020 && year <= new Date().getFullYear()) return 8;
}
export function matchVehicle(make: string, model: string, year: string) {
  const brand = makeName(make);
  if (make.trim() && !brand) return;
  const key = normal(model);
  if (!brand || brand === "Volkswagen") {
    const golf = (
      normal(make).endsWith("golf") && !key.includes("golf")
        ? "golf" + key
        : key
    )
      .replace(/^(volkswagen|vw)/, "")
      .replace(/gti|gtd/g, "");
    const gen = golf.match(
      /^(?:golf(?:mk|mark)?|mk|mark)([5678]|viii|vii|vi|v|75|85)?(?:r|tsi|tdi|rline)?$/,
    )?.[1];
    const roman = ["v", "vi", "vii", "viii"];
    const number = gen
      ? roman.includes(gen)
        ? roman.indexOf(gen) + 5
        : Number(gen[0])
      : golf === "golf"
        ? golfByYear(+year)
        : undefined;
    if (number) return models.find((v) => v.id === "mk" + number);
  }
  return models.find((v) => {
    if (brand && v.make !== brand) return false;
    const name = normal(v.model);
    return (
      key === name ||
      aliases[v.id]?.some(
        (a) => normal(a) === key || normal(v.make + a) === key,
      ) ||
      key === normal(v.make) + name ||
      (v.make === "Volkswagen" && key === "vw" + name)
    );
  });
}
