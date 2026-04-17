import { CyclePhase } from '../types/cycle';
import { CyclePhaseColors } from '../themes/colors';

export interface PhaseInfo {
  key: CyclePhase;
  label: string;
  color: string;
  icon: string;
}

export const CYCLE_PHASES: Record<CyclePhase, PhaseInfo> = {
  menstrual: {
    key: 'menstrual',
    label: 'phases.menstrual',
    color: CyclePhaseColors.period,
    icon: 'water',
  },
  follicular: {
    key: 'follicular',
    label: 'phases.follicular',
    color: CyclePhaseColors.luteal,
    icon: 'leaf',
  },
  ovulation: {
    key: 'ovulation',
    label: 'phases.ovulation',
    color: CyclePhaseColors.ovulation,
    icon: 'heart-pulse',
  },
  luteal: {
    key: 'luteal',
    label: 'phases.luteal',
    color: CyclePhaseColors.luteal,
    icon: 'flower',
  },
};
