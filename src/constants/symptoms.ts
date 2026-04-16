// ADETİM — Merkezi Semptom Sabitleri
import { SymptomType } from '../types/cycle';

export const SYMPTOM_ICONS: Record<SymptomType, string> = {
  cramps: '🤕',
  headache: '🤯',
  backache: '💢',
  bloating: '🫃',
  nausea: '🤢',
  fatigue: '😩',
  acne: '😤',
  breast_tenderness: '💗',
  insomnia: '🌙',
  hot_flashes: '🔥',
  dizziness: '💫',
  constipation: '🚽',
  diarrhea: '💨',
  appetite_change: '🍽️',
  joint_pain: '🦴',
  muscle_pain: '💪',
  hair_loss: '💇‍♀️',
  dry_skin: '🧴',
  abdominal_pain: '😖',
  migraine: '🧠',
  leg_cramps: '🦵',
  swelling: '🫧',
  spotting: '🩸',
  heavy_bleeding: '🩸',
  clots: '🟤',
  pelvic_pain: '😣',
  lower_back_pain: '🔙',
  food_cravings: '🍫',
  weight_gain: '⚖️',
  mood_swings: '🎭',
};

export const SYMPTOM_LIST: SymptomType[] = Object.keys(SYMPTOM_ICONS) as SymptomType[];
