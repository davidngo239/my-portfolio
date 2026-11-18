export type MascotState = 'IDLE' | 'WALKING_LEFT' | 'WALKING_RIGHT' | 'RUNNING' | 'JUMPING' | 'FALLING' | 'CLIMBING' | 'HANGING' | 'CRAWLING' | 'SITTING' | 'SLEEPING' | 'DRAGGING' | 'HOVERED' | 'SPEAKING' | 'CHATTING' | 'HIDDEN';
import type { TrickId } from './commands.ts';
export interface MascotConfig {
  enabled: boolean;
  character: { name: string; atlas: string; mirroredAtlas: string; frames: Record<MascotState, number[]>; tricks: Partial<Record<TrickId,number[]>> };
  movement: { speed: number; gravity: number; jumpSpeed: number; maxFps: number };
  platforms: { allowedSelectors: string[]; excludedSelectors: string[]; enableTextClimbing: boolean; enableElementClimbing: boolean; enableEdgeHanging: boolean };
  navigation: { allowedRoutes: string[]; excludedRoutes: string[]; allowedChapters: number[]; autoNavigateBetweenRoutes: boolean; interval: number };
  hoverMessage: string;
}
export const mascotConfig: MascotConfig = {
  enabled: true,
  character: { name: 'Bii', atlas: '/mascot/bii-atlas.svg?v=chest-bii-3', mirroredAtlas:'/mascot/bii-atlas-left.svg?v=chest-bii-1', frames: {
    IDLE: [0], WALKING_LEFT: [1, 2, 3, 2], WALKING_RIGHT: [1, 2, 3, 2], RUNNING: [1, 3],
    JUMPING: [4], FALLING: [5], CLIMBING: [6, 7, 8, 7], HANGING: [9, 10, 11],
    CRAWLING: [12, 13], SITTING: [14], SLEEPING: [15], DRAGGING: [5, 4], HOVERED: [16, 17],
    SPEAKING: [16, 0], CHATTING: [0, 16], HIDDEN: [0],
  }, tricks:{handstand:[18],shy:[19],laugh:[20],tantrum:[21],wave:[22,23],high_five:[22,23],celebrate:[24]} },
  movement: { speed: 65, gravity: 900, jumpSpeed: 540, maxFps: 30 },
  platforms: {
    allowedSelectors: ['h1', 'h2', 'h3', 'p', 'button', 'a', 'img', 'canvas[data-mascot-title]', '[data-mascot-title-fallback]', '[data-mascot-platform]'],
    excludedSelectors: ['[data-mascot-root]', 'dialog', 'form', '.music-player', '[inert]', '[aria-hidden="true"]', '.accessible-title', '[data-mascot-exclude]'],
    enableTextClimbing: true, enableElementClimbing: true, enableEdgeHanging: true,
  },
  // This app has one URL and a chapter controller, not a URL router.
  navigation: { allowedRoutes: ['/'], excludedRoutes: [], allowedChapters: [...VISIBLE_SCREENS], autoNavigateBetweenRoutes: false, interval: 60000 },
  hoverMessage: 'Bạn muốn gì? Click đi!',
};
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export function routeAllowed(path: string, config = mascotConfig.navigation) {
  return config.allowedRoutes.includes(path) && !config.excludedRoutes.includes(path);
}
export function canExplore(document: Document, chatOpen: boolean, lastInteraction: number, now: number) {
  return !chatOpen && !document.hidden && now - lastInteraction > 15000 &&
    !document.querySelector('dialog[open],[aria-modal="true"],form:focus-within,input:focus,textarea:focus,select:focus,[contenteditable="true"]:focus,[data-mascot-busy]');
}
import { VISIBLE_SCREENS } from '../journey.js';

