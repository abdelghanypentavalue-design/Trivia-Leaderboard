// ============================================================
// Audio Manager - Handles game sounds
// ============================================================

import type { AudioSoundType } from '../types';

// Default sounds (data URLs for built-in fallbacks using Web Audio API)
class AudioManager {
  private audioContext: AudioContext | null = null;
  private customSounds: Map<AudioSoundType, string> = new Map();
  private enabled = true;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    return this.audioContext;
  }

  setCustomSound(type: AudioSoundType, url: string) {
    this.customSounds.set(type, url);
  }

  clearCustomSounds() {
    this.customSounds.clear();
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  async play(type: AudioSoundType) {
    if (!this.enabled) return;

    const customUrl = this.customSounds.get(type);
    if (customUrl) {
      await this.playFromUrl(customUrl);
    } else {
      await this.playBuiltIn(type);
    }
  }

  private async playFromUrl(url: string) {
    try {
      const audio = new Audio(url);
      audio.volume = 0.7;
      await audio.play();
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  }

  private async playBuiltIn(type: AudioSoundType) {
    try {
      const ctx = this.getContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      switch (type) {
        case 'correct':
          await this.playTone(ctx, [523, 659, 784], 0.15, 'sine');
          break;
        case 'wrong':
          await this.playTone(ctx, [200, 150], 0.2, 'sawtooth');
          break;
        case 'countdown':
          await this.playTone(ctx, [880], 0.1, 'sine', 0.15);
          break;
        case 'leaderboard':
          await this.playTone(ctx, [440, 554, 659, 880], 0.15, 'sine');
          break;
        case 'celebration':
          await this.playCelebration(ctx);
          break;
      }
    } catch (e) {
      console.warn('Built-in audio failed:', e);
    }
  }

  private playTone(
    ctx: AudioContext,
    frequencies: number[],
    duration: number,
    type: OscillatorType = 'sine',
    noteDuration?: number
  ): Promise<void> {
    return new Promise((resolve) => {
      const actualDuration = noteDuration || duration;
      let completed = 0;

      frequencies.forEach((freq, i) => {
        setTimeout(() => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = type;
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + actualDuration);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + actualDuration);
          osc.onended = () => {
            completed++;
            if (completed === frequencies.length) resolve();
          };
        }, i * (actualDuration * 1000 * 0.8));
      });

      // Fallback resolve
      setTimeout(resolve, frequencies.length * actualDuration * 1000 + 500);
    });
  }

  private playCelebration(ctx: AudioContext): Promise<void> {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    return this.playTone(ctx, notes, 0.12, 'sine');
  }
}

export const audioManager = new AudioManager();
export default audioManager;
