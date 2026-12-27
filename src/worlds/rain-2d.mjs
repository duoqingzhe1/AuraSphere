// Canvas-only equivalent for browsers without WebGL2. Work in the photo's
// coordinates to keep the pond and window sill aligned in portrait mode.
const fract = n => n - Math.floor(n);
const seed = i => fract(Math.sin(i*17.17 + 4.3)*31415.9);
const drops = Array.from({ length: 340 }, (_,i) => [seed(i),seed(i+374),seed(i+824)]);

export function paintRain(ctx, scene, t, width, height, [x,y,w,h]) {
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
    ctx.strokeStyle = 'rgba(202,229,255,.21)';
    ctx.lineWidth = Math.max(0.75,H*0.001);
    ctx.beginPath();
    for (const [a,b,c] of drops) {
      const v = fract(b + t*(0.7+c*0.64));
      const u = fract(a - v*0.055);
      const len = (0.012+c*0.023)*H;
      ctx.moveTo(u*W,v*H);
      ctx.lineTo(u*W+len*0.093,v*H-len);
    }
    ctx.stroke();
    ctx.strokeStyle = '#c9e5ff';
    for (let i=0; i<72; i++) {
      const [a,b,c] = drops[i];
      const age = fract(a+t*(0.72+b*0.41));
      const r = (0.002+0.03*Math.sqrt(age))*H;
      ctx.globalAlpha = opacity * 0.26*(1-age);
      ctx.beginPath();
      ctx.ellipse((0.23+b*0.77)*W,(0.61+c*0.37)*H,r,r*0.28,0,0,2*Math.PI);
      ctx.stroke();
    }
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
