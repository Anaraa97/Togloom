// LiveKit integration placeholder
// import { Room } from 'livekit-client';

export class VoiceService {
  async connect(url: string, token: string) {
    void url;
    void token;
    // this.room = new Room();
    // await this.room.connect(url, token);
    console.log('Voice connected (LiveKit placeholder)');
  }

  async disconnect() {
    // await this.room?.disconnect();
  }

  setMicrophoneEnabled(enabled: boolean) {
    void enabled;
    // this.room?.localParticipant.setMicrophoneEnabled(enabled);
  }

  setSpeakerEnabled(enabled: boolean) {
    void enabled;
    // Implementation depends on LiveKit setup
  }
}

export const voiceService = new VoiceService();
