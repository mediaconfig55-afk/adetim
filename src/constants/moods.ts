// ADETİM — Merkezi Ruh Hali Sabitleri
import { MoodType } from '../types/cycle';

export const MOOD_EMOJIS: Record<MoodType, string> = {
  happy: '😊',
  calm: '😌',
  energetic: '⚡',
  playful: '🤗',
  grateful: '🙏',
  sad: '😢',
  anxious: '😰',
  irritable: '😤',
  moody: '😑',
  sensitive: '🥺',
  stressed: '😫',
  tired: '😴',
  confused: '😵‍💫',
  angry: '😡',
  hopeful: '🌟',
};

export const MOOD_COLORS: Record<MoodType, string> = {
  happy: '#26D9B0',
  calm: '#5B8DEF',
  energetic: '#D4A76A',
  playful: '#E8446A',
  grateful: '#B47AEA',
  sad: '#6B6580',
  anxious: '#9890A5',
  irritable: '#E8446A',
  moody: '#F5A623',
  sensitive: '#E8446A',
  stressed: '#E8446A',
  tired: '#B47AEA',
  confused: '#6B6580',
  angry: '#E8446A',
  hopeful: '#26D9B0',
};

export const MOODS: { key: MoodType; emoji: string }[] = [
  { key: 'happy', emoji: MOOD_EMOJIS.happy },
  { key: 'calm', emoji: MOOD_EMOJIS.calm },
  { key: 'energetic', emoji: MOOD_EMOJIS.energetic },
  { key: 'playful', emoji: MOOD_EMOJIS.playful },
  { key: 'grateful', emoji: MOOD_EMOJIS.grateful },
  { key: 'sad', emoji: MOOD_EMOJIS.sad },
  { key: 'anxious', emoji: MOOD_EMOJIS.anxious },
  { key: 'irritable', emoji: MOOD_EMOJIS.irritable },
  { key: 'moody', emoji: MOOD_EMOJIS.moody },
  { key: 'sensitive', emoji: MOOD_EMOJIS.sensitive },
  { key: 'stressed', emoji: MOOD_EMOJIS.stressed },
  { key: 'tired', emoji: MOOD_EMOJIS.tired },
  { key: 'confused', emoji: MOOD_EMOJIS.confused },
  { key: 'angry', emoji: MOOD_EMOJIS.angry },
  { key: 'hopeful', emoji: MOOD_EMOJIS.hopeful },
];
