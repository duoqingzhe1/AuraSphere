// Rain runs in the coordinate system of the embedded photograph.
// A slot owns one drop from its flight through the last capillary wave.
// Sampling the same clock at different frame rates gives identical contacts.
export const W = 1672, H = 941;
const COUNT = 1890;
// Wet lip positions are measured on the garden photograph. The last two
// outlets belong to leaves outside the covered walkway.
export const EAVES = [
  [1003,59,1.92], [1131,103,1.31], [1238,142,1.68], [1330,175,0.98],
  [1420,208,1.22], [1494,228,1.57], [1545,247,1.82], [1597,266,1.04],
  [1640,279,1.43], [586,181,3.44], [849,367,4.17]
];
// Highlights on the original wet tiles. In motion each is replaced by
// the growing bead, so the same speck doesn't hang after it has fallen.
export const WET_TIPS = [
  [1002,64,7,61], [1131,107,8.5,104], [1238,147,5.5,143], [1330,176,4.6,175],
  [1420,210,5.2,209], [1493,231,3.4,231], [1597,269,4.4,268],
];
export const newPondBuffer = () => new Float32Array((COUNT + EAVES.length*2 + 8 + 6) * 8);
const saturate = x => Math.min(1, Math.max(0, x));
function random(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Keep impact centres beyond the foreground stones. The shader separately
// lets reflected light reach the shallow inlet behind the stones.
export function shore(x) {
  if (x < 493) return 757 - x * 0.103;
  return 554 + 11 * Math.cos(x * 0.0038) + 12 * saturate((x-1540)/100);
}

export function gardenShore(x) {
  return 667 + 27*saturate((420-x)/310) + 36*saturate((x-970)/500);
}

// Drops hang at the tip before releasing. Each release has independent
// jitter, but neighbouring samples always use the same launch time.
export function eaveDrop(out, k, i, t) {
  const [x,y,period] = EAVES[i];
  const slot = Math.floor((t+period*random(i+148))/period);
  const key = slot*37 + i + 1104;
  const phase = t + period*random(i+148) - slot*period;
  const release = 0.27 + (period-0.81)*random(key);
  const age = phase-release;
  const scale = (0.62+0.36*random(key+68)) * (i>8 ? 0.45 : 1);
  const wind = 10 + 27*random(key+23);
  const elapsed = Math.max(age,0);
  const rise = saturate(1+age/Math.min(0.64,release));
  // Constant gravitational acceleration in a near camera plane, with
  // exposure proportional to velocity. These drops fall past the lens.
  const distance = 3790*elapsed*elapsed;
  const tail = 13*rise + elapsed*124;
  if (rise<=0 || y+distance-tail>H) return false;
  out[k] = x-wind*elapsed;
  out[k+1] = y + distance + (age<0 ? 8*rise*rise : 8);
  out[k+2] = (2.3+4.8*rise)*scale*(i>8 ? 1 : 1.45-0.081*i);
  out[k+3] = tail;
  out[k+4] = -2;
  out[k+5] = wind/(200+7580*elapsed);
  out[k+6] = scale*rise*(0.85-0.57*saturate(elapsed*6));
  out[k+7] = elapsed;
  return true;
}

export function depthAt(y) {
  return saturate((y - 550) / 400);
}

const slots = Array.from({length: COUNT}, (_,i) => {
  const period = 1.94 + random(i+2401)*0.75;
  return [period, random(i+7503)*period];
});

// First four entries are position and projected size in pixels. For rain,
// the remaining entries hold a negative flag, drift, exposure and seed.
// For a wave they hold progress, packet width, energy and seed.
export function sampleDrop(out, k, slot, t, garden=false) {
  const [period,phase] = slots[slot];
  const cycle = (t+phase)/period;
  const key = Math.imul(Math.floor(cycle), 0x9e3779b1) + slot*17;
  const age = (cycle-Math.floor(cycle))*period - 0.96;
  const size = random(key+1);
  // Distant rain falls behind the far shore. Near-lens rain continues
  // below the frame. Only mid-ground drops actually strike visible water.
  const plane = random(key+2);
  const bank = garden ? 660 : 550;
  const y = plane < 0.22 ? bank-10+50*random(key+3)
          : plane > 0.79 ? 955+160*random(key+3)
          : bank+3+(940-bank)*random(key+3);
  const x = random(key+4)*(W+150)-115;
  const depth = depthAt(y);
  const light = random(key+5);
  const speed = (740 + 805*depth) * (0.86 + 0.46*size);
  const tilt = (0.047 + random(key+6)*0.049 + 0.032*Math.sin(1.14*(t-age) + x*0.0017)) * (garden ? 0.44 : 1);
  if (age < 0) {
    const v = y + age*speed;
    if (v < 0 || v > H+60) return false;
    const u = x + (y-v)*tilt;
    const near = y>H ? 1 : 0;
    out[k] = u;
    out[k+1] = v;
    out[k+2] = 1.06 + depth*0.56 + near*(0.45+size);
    out[k+3] = speed * (0.013+0.012*size+0.004*near);
    out[k+4] = -1;
    out[k+5] = tilt;
    out[k+6] = (0.105 + 0.19*light*light) * (0.5+0.5*size) * (0.82+depth*0.42-near*(0.45+0.26*size));
    if (garden) out[k+6] *= 0.81;
    out[k+7] = size;
    return true;
  }
  if (y < (garden ? gardenShore(x) : shore(x)) || y>H+8) return false;
  const life = (0.44+0.31*size+0.19*light)*(garden ? 0.8 : 1);
  const a = age/life;
  if (a>=1) return false;
  const reach = (0.58+depth*0.88)*(15+42*size*size)*(garden ? 0.54 : 1);
  const force = (0.36+0.48*size+0.24*light)*(0.55+depth*0.55);
  return wave(out,k,x,y,a,reach,force,light);
}

function wave(out,k,x,y,a,reach,force,seed) {
  const depth = depthAt(y);
  const radius = 0.8 + reach*a*(1.38-0.38*a);
  out[k] = x;
  out[k+1] = y;
  out[k+2] = radius;
  out[k+3] = radius*(0.085+0.091*depth);
  out[k+4] = a;
  out[k+5] = (6.8+2.4*depth+seed*2.6)*(0.82+0.48*a) + 0.022*reach;
  out[k+6] = force*(1-a*a)*(1-0.57*a);
  out[k+7] = seed;
  return true;
}

export function pondFrame(out, t, frame, ripples=[], blooms=[], garden=false) {
  let k = 0;
  for (let i=0; i<COUNT; i++) {
    if (sampleDrop(out,k,i,t,garden)) k += 8;
  }
  if (garden) {
    for (let i=0; i<EAVES.length; i++) {
      if (eaveDrop(out,k,i,t)) k += 8;
      // When a large drop necks down a small satellite can break away
      // just behind it. It shares the same release and wind as its parent.
      if (i<9 && eaveDrop(out,k,i,t-0.058) && out[k+7]>0 && out[k+2]>6.4) {
        out[k] += 1.3;
        out[k+2] *= 0.41;
        out[k+3] *= 0.56;
        out[k+6] *= 0.64;
        k += 8;
      }
    }
  }
  // Pointer and note impulses use the same projected wave as the rain.
  for (const events of [ripples,blooms]) {
    for (const e of events) {
      const x = (frame[0]+e.x*frame[2])*W;
      const y = Math.max((garden ? gardenShore(x) : shore(x))+18,(frame[1]+e.y*frame[3])*H);
      const a = e.ageSec / (events===blooms ? 1.55 : 1.95);
      if (a>=0 && a<1 && k<out.length) {
        wave(out,k,x,y,a,80+depthAt(y)*53,e.strength*1.14,0.68);
        k += 8;
      }
    }
  }
  return k;
}
