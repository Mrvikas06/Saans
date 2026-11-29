import type { ActionCategory, ActionSlot } from '../schemas';

export type ActionId =
  | 'swap_commute_to_metro_carpool'
  | 'swap_biomass_cooking_to_lpg_induction'
  | 'avoid_wood_coal_heating'
  | 'avoid_morning_outdoor_exercise'
  | 'do_fitted_n95_outdoors'
  | 'do_run_hepa_purifier_bedroom'
  | 'do_build_diy_box_fan'
  | 'do_seal_gaps_wet_mop'
  | 'do_shift_wfh_grap_severe'
  | 'avoid_indoor_smoke_incense'
  | 'do_family_safe_indoor_play'
  | 'swap_errands_to_clean_window';

export interface ActionCandidate {
  id: ActionId;
  slot: ActionSlot;
  category: ActionCategory;
  priorityScore: number;
  citationChunkIds: string[];
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  rationaleEn: string;
  rationaleHi: string;
}
