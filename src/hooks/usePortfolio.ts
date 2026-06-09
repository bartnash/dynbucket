import { useState, useCallback, useEffect } from "react";
import type { PortfolioState, InitParams } from "../logic";
import { initialize, yearly, applyActualYear } from "../logic";
import { db, type Profile } from "../db";

const EMPTY_STATE: PortfolioState = {
  growth_bucket: 0,
  safety_buffer: 0,
  spend_bucket: 0,
  low_rail: 0,
  high_rail: 0,
  return_history: [],
  growth_history: [],
  safety_buffer_history: [],
  average_return: 0,
  year_count: 0,
  last_update: null,
  wRate: 0.06,
  current_return: 0,
  cumulative_inflation: 1,
  cumulative_inflation_history: [],
  last_ratio: 0,
  initial_total: 0,
  spend_history: [],
};

export function usePortfolio() {
  const [state, setState] = useState<PortfolioState>(EMPTY_STATE);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [profilesLoading, setProfilesLoading] = useState(true);

  const refreshProfiles = useCallback(async () => {
    setProfilesLoading(true);
    try {
      const all = await db.profiles.orderBy("created_at").reverse().toArray();
      setProfiles(all);
    } catch (err) {
      console.error("Failed to refresh profiles:", err);
    }
    setProfilesLoading(false);
  }, []);

  useEffect(() => {
    refreshProfiles();
  }, [refreshProfiles]);

  const createProfile = useCallback(async (name: string, params?: InitParams) => {
    const s = initialize(params);
    try {
      const id = await db.profiles.add({
        name,
        state: s,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      setState(s);
      setActiveId(id);
      await refreshProfiles();
      return id;
    } catch (err) {
      console.error("Failed to create profile:", err);
      return undefined;
    }
  }, [refreshProfiles]);

  const loadProfile = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const profile = await db.profiles.get(id);
      if (profile) {
        setState({ ...EMPTY_STATE, ...profile.state });
        setActiveId(id);
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
    }
    setLoading(false);
  }, []);

  const deleteProfile = useCallback(async (id: number) => {
    try {
      await db.profiles.delete(id);
      if (activeId === id) {
        setState(EMPTY_STATE);
        setActiveId(null);
      }
      await refreshProfiles();
    } catch (err) {
      console.error("Failed to delete profile:", err);
    }
  }, [activeId, refreshProfiles]);

  const updateProfileState = useCallback(async (s: PortfolioState) => {
    if (activeId === null) return;
    setState(s);
    try {
      await db.profiles.update(activeId, {
        state: s,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Failed to update profile state:", err);
    }
  }, [activeId]);

  const runYearly = useCallback(async (marketReturn: number) => {
    const next = yearly(state, marketReturn);
    await updateProfileState(next);
  }, [state, updateProfileState]);

  const runActualYear = useCallback(async (endingGb: number, endingSb: number, endingSpendBucket: number) => {
    const next = applyActualYear(state, endingGb, endingSb, endingSpendBucket);
    await updateProfileState(next);
  }, [state, updateProfileState]);

  const setManualState = useCallback(async (partial: Partial<PortfolioState>) => {
    const next = { ...state, ...partial, last_update: new Date().toISOString() };
    await updateProfileState(next);
  }, [state, updateProfileState]);

  const isInitialized = state.growth_bucket > 0 || state.safety_buffer > 0;

  return {
    state,
    setState,
    loading,
    profiles,
    profilesLoading,
    activeId,
    createProfile,
    loadProfile,
    deleteProfile,
    runYearly,
    runActualYear,
    setManualState,
    isInitialized,
  };
}
