import { TIMELINE_START } from './journey.js';

// Measured FFT bands, grouped logarithmically from bass to treble.
export function frequencyLevel(bins, column, columns = 96) {
  if (!bins.length) return 0;
  const start = Math.floor(Math.pow(bins.length, column / columns)) - 1;
  const end = Math.min(bins.length, Math.max(start + 1, Math.floor(Math.pow(bins.length, (column + 1) / columns))));
  let total = 0;
  for (let i = Math.max(0, start); i < end; i++) total += bins[i] * bins[i];
  return Math.sqrt(total / Math.max(1, end - Math.max(0, start))) / 255;
}

export function entranceProgress(elapsed, delay = 0, duration = 1.8) {
  const t = Math.max(0, Math.min(1, (elapsed - delay) / duration));
  return t * t * (3 - 2 * t);
}

export function daylightState(progress, finalScreen, transition) {
  if(transition&&transition.from!==transition.to&&transition.blend<1){
    const from=daylightState(transition.from,finalScreen),to=daylightState(transition.to,finalScreen);
    return Object.fromEntries(Object.keys(from).map(key=>[key,from[key]+(to[key]-from[key])*transition.blend]));
  }
  const sunset=entranceProgress(progress,0,1),night=entranceProgress(progress,1,1);
  return {
    sunset,
    sun:(1-night)*(1-sunset*.55),
    moon:night*(1-entranceProgress(progress,TIMELINE_START-1,1)),
    dew:entranceProgress(progress,TIMELINE_START-1,1)*(1-entranceProgress(progress,finalScreen-1,1)),
    honor:entranceProgress(progress,finalScreen-1,1),
  };
}
