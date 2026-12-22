import type * as THREE from "three";
import type { Season } from "./almanac";

/** Something in a room a visitor can choose. `id` matches the page's list. */
export type Exhibit = { id: string; at: () => THREE.Vector3; radius: number };
export type Tick = {
  time: number;
  dt: number;
  still: boolean;
  /** 0 at night, 1 in daylight. */
  day: number;
  selected: string | null;
};
export type Lamp = {
  color: number;
  intensity: number;
  at: [number, number, number];
  aim?: [number, number, number];
};
export type Mood = {
  sun: Lamp;
  fill: Lamp;
  back: Lamp;
  sky: number;
  ground: number;
  ambient: number;
  /** Strength of the fixed studio reflections. Rooms that go dark turn it down. */
  reflections?: number;
};
export interface Room {
  title: string;
  group: THREE.Group;
  exhibits: () => Exhibit[];
  mood: (day: number) => Mood;
  step: (tick: Tick) => void;
  /** Hidden things respond when touched. Returns what the ship says. */
  poke?: (id: string) => string | null;
  dispose: () => void;
}
export type RoomOptions = { season: Season };
