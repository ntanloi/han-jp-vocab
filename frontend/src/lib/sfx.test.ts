import { beforeEach, describe, expect, it } from 'vitest';
import { isSfxMuted, playCorrectSfx, playWrongSfx, setSfxMuted, toggleSfxMuted } from './sfx';

describe('sfx mute preference', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('mặc định bật âm và lưu trạng thái tắt/bật vào localStorage', () => {
    expect(isSfxMuted()).toBe(false);
    expect(toggleSfxMuted()).toBe(true);
    expect(isSfxMuted()).toBe(true);
    expect(window.localStorage.getItem('kana_sfx_muted')).toBe('true');

    setSfxMuted(false);
    expect(isSfxMuted()).toBe(false);
  });

  it('không báo lỗi khi jsdom không có AudioContext', () => {
    expect(() => playCorrectSfx()).not.toThrow();
    expect(() => playWrongSfx()).not.toThrow();
  });
});
