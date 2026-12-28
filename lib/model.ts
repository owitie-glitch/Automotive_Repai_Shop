export const recoverySlug = "road-recovery-towing";
export const catalog = [
  [
    "engine-repairs",
    "Engine Repairs",
    "Diagnosis and repair for leaks, misfires and loss of power.",
    "We start with the symptoms and check oil pressure, compression and timing where needed. We explain whether a seal, a component repair or deeper engine work makes sense.",
    "Compression testing|Oil and coolant leaks|Timing components",
  ],
  [
    "computer-diagnostics",
    "Computer Diagnostics",
    "Find the cause behind warning lights and performance issues.",
    "A fault code is a starting point. We compare live sensor data with the symptoms you describe, test the suspect circuit and check the repair with a second scan.",
    "Fault code scan|Live sensor readings|Electrical testing",
  ],
  [
    "routine-maintenance",
    "Routine Maintenance",
    "Oil changes, filters and scheduled checks for everyday driving.",
    "We match the work to your mileage and service history. Bring your maintenance record so we can identify what’s due and explain anything that can wait.",
    "Oil and filter change|Fluid checks|Belt and hose inspection",
  ],
  [
    "brakes-and-suspension",
    "Brakes and Suspension",
    "Restore stopping power, stability and ride comfort.",
    "Tell us when you hear a noise or feel a vibration. We inspect friction surfaces and suspension joints for wear and check the cause of uneven braking or a rough ride.",
    "Pads and discs|Shocks and springs|Bushes and ball joints",
  ],
  [
    "electrical-and-ac",
    "Electrical and AC Repairs",
    "Troubleshooting for starting, charging and cooling issues.",
    "We check supply voltage, wiring and connections before recommending parts. For cabin cooling issues we test airflow, controls and system pressure.",
    "Battery and alternator|Wiring faults|AC performance",
  ],
  [
    "transmission-repairs",
    "Transmission Repairs",
    "Investigate slipping gears, delayed shifts and unusual noise.",
    "We check fluid condition, leaks and shift behaviour. We discuss the findings and agree on the scope before any transmission removal or internal work.",
    "Gearbox diagnosis|Clutch inspection|Transmission fluids",
  ],
  [
    "bodywork-and-painting",
    "Bodywork and Painting",
    "Panel repair and colour matching for a seamless finish.",
    "Send clear photos of the damage from several angles. We assess panel shape and paint condition, plan the repair and match the finish to surrounding panels.",
    "Dent repairs|Surface preparation|Paint matching",
  ],
  [
    "wheel-alignment",
    "Wheel Alignment",
    "Correct steering pull and help prevent uneven tyre wear.",
    "We inspect tyres and steering components before measuring alignment angles against vehicle specifications. We adjust where possible and explain any remaining wear.",
    "Tyre inspection|Wheel geometry|Steering centring",
  ],
  [
    recoverySlug,
    "Road Recovery, Towing & Emergencies",
    "Roadside help for breakdowns, vehicle recovery and towing to a workshop or another destination.",
    "If your vehicle won’t start or can’t be driven, tell us where it is, what happened and where you need it taken. We’ll confirm availability, timing and cost before arranging recovery.",
    "Emergency roadside assistance|Breakdown recovery|Scheduled vehicle towing",
  ],
  [
    "interior-repair-modification",
    "Interior Repair & Modification",
    "Repair worn upholstery and trim or customise the look of your cabin.",
    "Show us the seat, door panel or trim you’d like to change. Share photos of the damage or the finish you have in mind so we can discuss materials, colours and stitching before quoting.",
    "Seat upholstery repairs|Door panels and trim|Custom colours and stitching",
  ],
].map(([slug, name, description, detail, checks], index) => ({
  slug,
  name,
  description,
  detail,
  checks: checks.split("|"),
  image: "/images/s" + index + ".webp",
  enabled: true,
}));
export type Service = (typeof catalog)[number];
export type Project = {
  title: string;
  category: string;
  description: string;
  before: string;
  after: string;
  demo: boolean;
};
export const examples: Project[] = [
  {
    title: "Front wing restoration",
    category: "Bodywork",
    description:
      "Dent removal, surface preparation and a graphite paint match across the wheel arch.",
    before: "/images/p0.webp",
    after: "/images/p1.webp",
    demo: true,
  },
  {
    title: "Front brake overhaul",
    category: "Brakes",
    description:
      "A worn rotor and corroded caliper replaced with a fresh disc and caliper assembly.",
    before: "/images/p2.webp",
    after: "/images/p3.webp",
    demo: true,
  },
];
export const fields = {
  name: "Apex Autoworks",
  address: "",
  hours: "",
  phone: "",
  email: "",
  whatsapp: "",
  google: "",
  instagram: "",
  facebook: "",
  timezone: "Africa/Nairobi",
  slots: "09:00, 10:30, 12:00, 14:00, 15:30",
  days: "1,2,3,4,5,6",
};
export type Settings = {
  info: typeof fields;
  services: Service[];
  projects: Project[];
  reviews: { author: string; quote: string }[];
  gallery: { url: string; caption: string }[];
  indicators: string[];
};
export const initial: Settings = {
  info: fields,
  services: catalog,
  projects: examples,
  indicators: [],
  reviews: [],
  gallery: [
    { url: "/images/workshop.webp", caption: "Under the bonnet" },
    { url: catalog[3].image, caption: "Brake inspection" },
    { url: catalog[6].image, caption: "Paint booth" },
  ],
};
export const vehicle = {
  make: "",
  model: "",
  year: "",
  registration: "",
  mileage: "",
};
export const blank = {
  ...vehicle,
  colour: "",
  name: "",
  email: "",
  phone: "",
  service: "",
  message: "",
  date: "",
  time: "",
};
export type Kind = "booking" | "quote" | "contact";
export type Entry = {
  id: string;
  created_at: string;
  kind: Kind;
  status: string;
  details: typeof blank;
  photos: string[];
};
export function clock(info: typeof fields) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: info.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts()
      .map((p) => [p.type, p.value]),
  );
  return {
    date: [parts.year, parts.month, parts.day].join("-"),
    time: parts.hour + ":" + parts.minute,
  };
}
export function times(date: string, info: typeof fields) {
  const now = clock(info);
  if (
    !date ||
    date < now.date ||
    !info.days
      .split(",")
      .map(Number)
      .includes(new Date(date + "T12:00Z").getUTCDay())
  )
    return [];
  return info.slots
    .split(",")
    .map((x) => x.trim())
    .filter((t) => date > now.date || t > now.time)
    .sort();
}
export const message = (e: unknown) =>
  e instanceof Error
    ? e.message
    : "Could not complete your request. Please try again.";
