// Canvas-only equivalent for browsers without WebGL2. Work in the photo's
// coordinates to keep the pond and window sill aligned in portrait mode.
import { W as photoW, H as photoH, newPondBuffer, pondFrame } from './pond.mjs';

const fract = n => n - Math.floor(n);
const seed = i => fract(Math.sin(i*17.17 + 4.3)*31415.9);
const drops = Array.from({ length: 44 }, (_,i) => [seed(i),seed(i+374),seed(i+824)]);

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

function paintPond(ctx,t,frame,photo,ripples,blooms,opacity) {
  const end = pondFrame(field,t,frame,ripples,blooms);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0,757);
  ctx.lineTo(493,707);
  ctx.lineTo(493,574);
  ctx.lineTo(1110,562);
  ctx.lineTo(photoW,584);
  ctx.lineTo(photoW,photoH);
  ctx.lineTo(0,photoH);
  ctx.clip();
  if (photo) reflect(ctx,photo,t,opacity);
  for (let k=0; k<end; k+=8) {
    if (field[k+4]<0) continue;
    const x = field[k], y = field[k+1], rx = field[k+2], ry = field[k+3];
    const phase = field[k+7]*6.28 + t*1.1;
    const lit = x>1100 && x<1560;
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
  ctx.strokeStyle = '#bfd1e0';
  for (let k=0; k<end; k+=8) {
    if (field[k+4]>=0) continue;
    const x = field[k], y = field[k+1], len = field[k+3], dx = field[k+5]*len;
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
  ctx.rect(0,0,W,H*(scene === 'kyoto-rain' ? 1 : 0.83));
  ctx.clip();
  const opacity = ctx.globalAlpha;
  if (scene === 'kyoto-rain') {
    ctx.scale(W/photoW,H/photoH);
    paintPond(ctx,t,frame,photo,ripples,blooms,opacity);
  } else {
    for (let i=0; i<44; i++) {
      const [a,b,c] = drops[i];
      const phase = fract(a+t*(0.06+c*0.082))*5;
      const pos = fract(phase);
      const v = ((Math.floor(phase)+pos*pos*(3-2*pos))*0.24-0.11)*H;
      const path = dy => W*b + 0.003*H*Math.sin(dy/H*32+c*20);
      const u = path(v);
      const r = (0.0045+0.006*c)*H;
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
