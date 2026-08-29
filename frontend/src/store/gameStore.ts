import { create } from 'zustand';
import type { GameGroup, Player, MafiaGameState, AIMessage, AIMission } from '@/types';

interface GameStore {
  currentGroup: GameGroup | null;
  players: Player[];
  mafiaState: MafiaGameState | null;
  aiMessages: AIMessage[];
  currentMission: AIMission | null;
  
  // Actions
  setCurrentGroup: (group: GameGroup | null) => void;
  setPlayers: (players: Player[]) => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
  setMafiaState: (state: MafiaGameState | null) => void;
  addAIMessage: (message: AIMessage) => void;
  setCurrentMission: (mission: AIMission | null) => void;
  reset: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  currentGroup: null,
  players: [],
  mafiaState: null,
  aiMessages: [],
  currentMission: null,

  setCurrentGroup: (group) => set({ currentGroup: group }),
  setPlayers: (players) => set({ players }),
  updatePlayer: (playerId, updates) =>
    set((state) => ({
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, ...updates } : p
      ),
    })),
  setMafiaState: (state) => set({ mafiaState: state }),
  addAIMessage: (message) =>
    set((state) => ({ aiMessages: [...state.aiMessages, message] })),
  setCurrentMission: (mission) => set({ currentMission: mission }),
  reset: () =>
    set({
      currentGroup: null,
      players: [],
      mafiaState: null,
      aiMessages: [],
      currentMission: null,
    }),
}));
