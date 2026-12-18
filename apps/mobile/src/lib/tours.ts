import type { ImageSourcePropType } from "react-native";
import { WEB_URL } from "./config";

export interface Scene { id: string; title: string; floor: "Ground floor" | "First floor" | "Outside"; video: string; image: ImageSourcePropType; links: { to: string; label: string; x: number; y: number }[] }
export interface Tour {
  id: string; group: "estate" | "homes" | "interiors"; title: string; meta: string; badge: string; image?: ImageSourcePropType;
  /** Video file under the website's /tour/vid/ folder */
  video?: string;
  /** Room-by-room scenes for a home */
  scenes?: Scene[];
  /** Interactive 3D page on the website */
  web?: string;
  /** Property type the tour shows, for "Reserve this home" */
  propertySlug?: string;
  soon?: boolean;
}

export const vid = (name: string) => `${WEB_URL}/tour/vid/${name}.mp4`;
const IMG = {
  gate: require("../../assets/tours/gate.jpg"), duplex: require("../../assets/tours/duplex.jpg"), terrace: require("../../assets/tours/terrace.jpg"),
  apartments: require("../../assets/tours/apartments.jpg"), boulevard: require("../../assets/tours/boulevard.jpg"), mall: require("../../assets/tours/mall.jpg"),
  living: require("../../assets/tours/living.jpg"), kitchen: require("../../assets/tours/kitchen.jpg"), stairs: require("../../assets/tours/stairs.jpg"),
  sunset: require("../../assets/tours/sunset.jpg"), street: require("../../assets/tours/street.jpg"), layout: require("../../assets/tours/layout.jpg"),
};
export const TOUR_IMG = IMG;

const DUPLEX_SCENES: Scene[] = [
  { id: "outside", title: "Outside", floor: "Outside", video: "orbit", image: IMG.duplex, links: [{ to: "living", label: "Go inside", x: 0.5, y: 0.55 }] },
  { id: "living", title: "Living room", floor: "Ground floor", video: "living", image: IMG.living, links: [{ to: "kitchen", label: "Kitchen", x: 0.6, y: 0.38 }, { to: "stairs", label: "Stairs → First floor", x: 0.12, y: 0.5 }] },
  { id: "kitchen", title: "Kitchen", floor: "Ground floor", video: "kitchen", image: IMG.kitchen, links: [{ to: "living", label: "Living room", x: 0.15, y: 0.45 }] },
  { id: "stairs", title: "Staircase", floor: "First floor", video: "stairs", image: IMG.stairs, links: [{ to: "living", label: "Back down", x: 0.55, y: 0.6 }] },
];

export const TOURS: Tour[] = [
  { id: "flyover", group: "estate", title: "Fly over Heirs Garden", meta: "Aerial · 2 min", badge: "Aerial", image: IMG.boulevard, video: "aerial" },
  { id: "gate", group: "estate", title: "Gate and arrival", meta: "Drive-through · 1 min", badge: "Video", image: IMG.gate, video: "gatepass" },
  { id: "street", group: "estate", title: "Street walk", meta: "Walk the main road · 1 min", badge: "Walk", image: IMG.street, video: "street" },
  { id: "mall", group: "estate", title: "Mall and event centre", meta: "At the gate · 45 s", badge: "Video", image: IMG.mall, video: "mall" },
  { id: "sunset", group: "estate", title: "Evening at Heirs Garden", meta: "Aerial · 40 s", badge: "Aerial", image: IMG.sunset, video: "sunset" },
  { id: "duplex", group: "homes", title: "4-bed detached duplex", meta: "Mercy and Wisdom Villas · 3D", badge: "3D", image: IMG.duplex, scenes: DUPLEX_SCENES, propertySlug: "4-bed-detached-duplex" },
  { id: "terrace", group: "homes", title: "Terrace (3-bed + maid's room)", meta: "Faith Terrace and others · 3D", badge: "3D", image: IMG.terrace, web: "/tour/", propertySlug: "terrace" },
  { id: "apartments", group: "homes", title: "3-bed block of flats", meta: "Harmony Block and others · 3D", badge: "3D", image: IMG.apartments, web: "/tour/", propertySlug: "apartments" },
  { id: "penthouse", group: "homes", title: "5-bed penthouse", meta: "Glory Heights", badge: "", soon: true },
  { id: "semi", group: "homes", title: "Semi-detached duplex", meta: "Peace Duplex", badge: "", soon: true },
  { id: "townhouse", group: "homes", title: "4-bed town house", meta: "Hope Court", badge: "", soon: true },
  { id: "living", group: "interiors", title: "Living room", meta: "Ground floor · 360°", badge: "360°", image: IMG.living, scenes: DUPLEX_SCENES, propertySlug: "4-bed-detached-duplex" },
  { id: "kitchen", group: "interiors", title: "Kitchen", meta: "Ground floor · 360°", badge: "360°", image: IMG.kitchen, scenes: DUPLEX_SCENES, propertySlug: "4-bed-detached-duplex" },
  { id: "stairs", group: "interiors", title: "Staircase to first floor", meta: "Walk up · 30 s", badge: "Walk", image: IMG.stairs, scenes: DUPLEX_SCENES, propertySlug: "4-bed-detached-duplex" },
  { id: "bedrooms", group: "interiors", title: "Bedrooms", meta: "First floor", badge: "", soon: true },
];

export const GROUPS = [
  { id: "estate", title: "The estate", sub: "Arrive, drive in and look around" },
  { id: "homes", title: "The homes", sub: "Orbit each building, then go inside" },
  { id: "interiors", title: "Inside the duplex", sub: "Room by room, ground floor to first floor" },
] as const;

/** Stops on the estate map, as fractions of the layout drawing */
export const MAP_STOPS = [
  { n: 1, title: "Gate and mall", sub: "Drive-through · 1 min", tour: "gate", x: 0.47, y: 0.38 },
  { n: 2, title: "Main boulevard", sub: "Walk · 1 min", tour: "street", x: 0.62, y: 0.45 },
  { n: 3, title: "Duplexes", sub: "Orbit and interiors · 3D", tour: "duplex", x: 0.79, y: 0.56 },
  { n: 4, title: "Flats and terraces", sub: "Orbit · 3D", tour: "apartments", x: 0.72, y: 0.7 },
  { n: 5, title: "Serviced plots", sub: "853 plots · see what's available", tour: "plots", x: 0.35, y: 0.4 },
];
