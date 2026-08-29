// AI Game Master service - connects to backend Edge Functions
const API_BASE = import.meta.env.VITE_API_URL;

export const aiService = {
  async generateMission(params: {
    players: string[];
    difficulty: string;
    environment: string;
    preferences: string[];
  }) {
    const response = await fetch(`${API_BASE}/ai/generate-mission`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return response.json();
  },

  async getNarrative(gameState: unknown) {
    const response = await fetch(`${API_BASE}/ai/narrative`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(gameState),
    });
    return response.json();
  },

  async processVote(voteData: unknown) {
    const response = await fetch(`${API_BASE}/ai/process-vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(voteData),
    });
    return response.json();
  },
};
