// Canvas-only equivalent for browsers without WebGL2. Work in the photo's
// coordinates to keep the pond and window sill aligned in portrait mode.
import { W as photoW, H as photoH, newPondBuffer, pondFrame, WET_TIPS } from './pond.mjs';

const fract = n => n - Math.floor(n);
const seed = i => fract(Math.sin(i*17.17 + 4.3)*31415.9);
const drops = Array.from({ length: 44 }, (_,i) => [seed(i),seed(i+374),seed(i+824)]);

const forest = Array.from({ length: 92 }, (_,i) => [seed(i),seed(i+374),seed(i+824)]);

function glassTravel(u,a,b,cycle) {
  const w = 2*Math.PI;
  const p = w*(3.5+a*3.8), q = w*(1.3+b*1.6);
  const v = w*fract(b*7.34+cycle*0.36);
  const l = w*fract(a*6.71+cycle*0.63);
  return u-0.61*(Math.sin(p*u+v)-Math.sin(v))/p-0.38*(Math.sin(q*u+l)-Math.sin(l))/q;
}

const field = newPondBuffer();
const pools = new WeakMap();

// Filter the stationary highlights once. Keep the vertical lamp reflections
// sharper, then refract horizontal strips as the water moves.
function reflect(ctx, photo, t, opacity) {
  let pool = pools.get(photo);
  if (!pool) {
    pool = document.createElement('canvas');
    pool.width = 208;
    pool.height = 56;
    const small = pool.getContext('2d');
    small.imageSmoothingQuality = 'high';
    small.drawImage(photo,0,550,photoW,391,0,0,208,56);
    pools.set(photo,pool);
  }
  ctx.globalAlpha = opacity*0.97;
  ctx.drawImage(pool,0,550,photoW,391);
  for (let y=555; y<photoH; y+=3) {
    const offset = Math.sin(t*2.2+y*0.53) + 0.58*Math.sin(y*1.3-t*3.2);
    const sy = Math.min(photoH-4,y+offset*2.8);
    ctx.globalAlpha = opacity*0.19;
    ctx.drawImage(photo,0,sy,photoW,4,0,y,photoW,3.1);
    ctx.globalAlpha = opacity*0.74;
    ctx.drawImage(photo,1098,Math.min(y+offset,photoH-3),458,3,1098,y,458,3.1);
  }
}

function paintPond(ctx,t,frame,photo,ripples,blooms,opacity,garden) {
  const end = pondFrame(field,t,frame,ripples,blooms,garden);
  ctx.save();
  ctx.beginPath();
  if (garden) {
    ctx.moveTo(0,697);
    ctx.lineTo(420,670);
    ctx.lineTo(970,670);
    ctx.lineTo(1480,704);
    ctx.lineTo(photoW,704);
  } else {
    ctx.moveTo(0,757);
    ctx.lineTo(493,707);
    ctx.lineTo(493,574);
    ctx.lineTo(1110,562);
    ctx.lineTo(photoW,584);
  }
  ctx.lineTo(photoW,photoH);
  ctx.lineTo(0,photoH);
  ctx.clip();
  if (photo && !garden) reflect(ctx,photo,t,opacity);
  if (photo && garden) {
    ctx.globalAlpha = opacity*0.65;
    for (let y=664; y<photoH-3; y+=2) {
      const d = Math.sin(2.2*t+y*0.79) + 0.79*Math.sin(y*0.49-t*3.1);
      ctx.drawImage(photo,0,y+1.1*d,photoW,2,0,y,photoW,2.25);
    }
  }
  for (let k=0; k<end; k+=8) {
    if (field[k+4]<0) continue;
    const x = field[k], y = field[k+1], rx = field[k+2], ry = field[k+3];
    const phase = field[k+7]*6.28 + t*1.1;
    const lit = garden ? Math.abs(x-1025)<35 || Math.abs(x-1417)<38 : x>1100 && x<1560;
    // Short, discontinuous reflections on opposite faces of the wave.
    for (let side=-1; side<=1; side+=2) {
      const bias = Math.sin(phase*side+0.4)*0.29;
      ctx.globalAlpha = opacity * field[k+6] * (side>0 ? 0.5 : 0.30);
      ctx.strokeStyle = lit ? '#ffd18a' : '#a3c4db';
      ctx.lineWidth = 0.83 + field[k+6]*0.6;
      ctx.beginPath();
      for (let j=-5; j<=5; j++) {
        const u = bias+j*0.133;
        const v = y+side*ry*Math.sqrt(1-u*u)+0.21*Math.sin(j*1.35+phase);
        if (j===-5 || Math.sin(phase*3+j*0.79)>0.84) ctx.moveTo(x+rx*u,v);
        else ctx.lineTo(x+rx*u,v);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = garden ? '#c7cfcf' : '#bfd1e0';
  if (garden) {
    ctx.beginPath();
    // Reconstruct the background behind water that has left the lip.
    for (const [x,y,r,lip] of WET_TIPS) {
      const h = y+r*1.48-lip;
      const w = 2.54*r;
      ctx.globalAlpha = opacity;
      ctx.drawImage(photo,x-w/2,lip-10,w,3,x-w/2,lip-r-2,w,r+2);
      ctx.drawImage(photo,x-w/2,y+r*1.48,w,2,x-w/2,lip,w,h);
      const shade = ctx.createLinearGradient(x,lip-3,x,lip+3);
      shade.addColorStop(0,'rgba(13,14,13,0.92)');
      shade.addColorStop(1,'rgba(13,14,13,0)');
      ctx.fillStyle = shade;
      ctx.fillRect(x-w/2,lip-3,w,6);
    }
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.lineTo(932,0);
    ctx.lineTo(1006,49);
    ctx.lineTo(1672,287);
    ctx.lineTo(1672,941);
    ctx.lineTo(0,941);
    ctx.clip();
  }
  for (let k=0; k<end; k+=8) {
    if (field[k+4]>=0) continue;
    const x = field[k], y = field[k+1], len = field[k+3], dx = field[k+5]*len;
    if (field[k+4] === -2) {
      const r = field[k+2];
      if (len < 0.1) continue;
      const bead = ctx.createRadialGradient(0,0,0,0,0,1);
      bead.addColorStop(0,'rgba(247,251,249,.92)');
      bead.addColorStop(0.56,'rgba(220,237,244,.53)');
      bead.addColorStop(1,'rgba(183,201,212,0)');
      ctx.save();
      ctx.translate(x+dx*0.42,y-len*0.35);
      ctx.scale(r,len*0.49);
      ctx.globalAlpha = opacity*field[k+6];
      ctx.fillStyle = bead;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
      continue;
    }
    for (let j=0; j<2; j++) {
      ctx.globalAlpha = opacity*field[k+6]*(j ? 0.42 : 1);
      ctx.lineWidth = field[k+2]*(j ? 0.54 : 0.77);
      ctx.beginPath();
      ctx.moveTo(x+j*dx*0.5,y-j*len*0.5);
      ctx.lineTo(x+(j+1)*dx*0.5,y-(j+1)*len*0.5);
      ctx.stroke();
    }
  }
}

export function paintRain(ctx, scene, t, width, height, frame, photo, ripples, blooms) {
  const [x,y,w,h] = frame;
  if (typeof ctx.translate !== 'function') return;
  ctx.save();
  const W = width/w;
  const H = height/h;
  ctx.translate(-x*W,-y*H);
  ctx.beginPath();
  ctx.rect(0,0,W,H*(scene === 'neotokyo-glass' ? 0.83 : 1));
  ctx.clip();
  const opacity = ctx.globalAlpha;
  if (scene === 'kyoto-rain' || scene === 'garden-eaves') {
    ctx.scale(W/photoW,H/photoH);
    paintPond(ctx,t,frame,photo,ripples,blooms,opacity,scene === 'garden-eaves');
  } else if (scene === 'mountain-cat') {
    ctx.scale(W/photoW,H/photoH);
    // Keep the fog and rain beyond the dark window frame and furniture.
    ctx.beginPath();
    ctx.moveTo(103,0);
    for (const [u,v] of [[1576,0],[1576,348],[1455,470],[1346,507],[1323,507],
      [1323,421],[1244,421],[1244,526],[1138,534],[1138,702],[1055,702],
      [1026,500],[966,500],[934,702],[103,702]]) ctx.lineTo(u,v);
    ctx.clip();
    for (let i=0; i<9; i++) {
      const [a,b,c] = drops[i];
      const cx = 112+1470*a+85*Math.sin(t*0.10+b*9);
      const cy = 52+323*b+35*Math.cos(t*0.16+c*17);
      const mist = ctx.createRadialGradient(cx,cy,0,cx,cy,306);
      mist.addColorStop(0,'rgba(218,230,230,0.16)');
      mist.addColorStop(1,'rgba(218,230,230,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(cx-306,cy-306,612,612);
    }
    ctx.strokeStyle = 'rgba(201,221,231,0.125)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (const [a,b,c] of forest) {
      const y = 790*fract(b+t*(0.54+0.45*c))-38;
      const x = 129+1440*a-0.083*y;
      ctx.moveTo(x,y);
      ctx.lineTo(x+1.6,y-11-16*b);
    }
    ctx.stroke();
    for (const [a,b,c] of forest) {
      const step = a+t*(0.036+c*0.05);
      const cycle = Math.floor(step);
      const y0 = 1150*glassTravel(fract(step),a,b,cycle)-100;
      if (y0 < -10 || y0 > 810) continue;
      const path = v => 103+fract(b+0.34*cycle)*1471+1.8*Math.sin(v*0.026+c*18);
      const x0 = path(y0);
      const r = 1.47+3.28*c*c;
      ctx.lineWidth = r*0.62;
      ctx.beginPath();
      ctx.moveTo(x0,y0);
      for (let j=1; j<7; j++) {
        const v = y0-r*j*2.9;
        ctx.lineTo(path(v),v);
      }
      ctx.strokeStyle = 'rgba(34,60,66,0.107)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(17,31,34,0.30)';
      ctx.beginPath();
      ctx.ellipse(x0,y0,r,r*1.4,0,0,2*Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(236,241,242,0.56)';
      ctx.beginPath();
      ctx.arc(x0-r*0.27,y0+r*0.5,r*0.44,0,2*Math.PI);
      ctx.fill();
    }
  } else {
    for (let i=0; i<44; i++) {
      const [a,b,c] = drops[i];
      const step = a+t*(0.06+c*0.082);
      const cycle = Math.floor(step);
      const v = (1.38*glassTravel(fract(step),a,b,cycle)-0.13)*H;
      const path = dy => W*fract(b+cycle*0.18) + 0.003*H*Math.sin(dy/H*32+c*20);
      const u = path(v);
      const r = (0.0033+0.005*c*c)*H;
      ctx.lineWidth = r*0.44;
      ctx.strokeStyle = 'rgba(185,220,250,0.18)';
      ctx.beginPath();
      ctx.moveTo(u,v);
      for (let j=1; j<10; j++) {
        const sy = v-r*j*1.4;
        ctx.lineTo(path(sy),sy);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(4,19,36,0.46)';
      ctx.beginPath();
      ctx.ellipse(u,v,r,r*1.37,0,0,2*Math.PI);
      ctx.fill();
      ctx.fillStyle = '#e3f2fa';
      ctx.beginPath();
      ctx.arc(u-r*0.32,v-r*0.64,r*0.2,0,2*Math.PI);
      ctx.fill();
    }
  }
  ctx.restore();
}
