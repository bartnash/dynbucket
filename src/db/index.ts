import Dexie, { type Table } from "dexie";
import type { PortfolioState } from "../logic";

export interface Profile {
  id?: number;
  name: string;
  state: PortfolioState;
  created_at: string;
  updated_at: string;
}

export interface SimulationRun {
  id?: number;
  profile_id?: number;
  type: "monte_carlo" | "historical" | "trajectory";
  params: Record<string, unknown>;
  result: unknown;
  summary: string;
  created_at: string;
}

class RetireDB extends Dexie {
  profiles!: Table<Profile, number>;
  simulations!: Table<SimulationRun, number>;

  constructor() {
    super("RetireDB");
    this.version(2).stores({
      profiles: "++id, name, created_at",
      simulations: "++id, profile_id, type, created_at",
    });
  }
}

export const db = new RetireDB();
