// Quiet rooms share the app's original, display-referred photographs.
// All masks and outlet positions are in the unscaled 1672 by 941 frame.
import { WET_TIPS } from './pond.mjs';

const wetTips = WET_TIPS.map(([x,y,r,lip]) =>
  `    if (abs(q.x-${x}.0)<${(r*2).toFixed(1)}) tip = vec4(${x}.0,${y}.0,${r.toFixed(2)},${lip}.0);`
).join('\n');

export const GARDEN_GLSL = `
#define LOCAL_TOUCH
uniform highp sampler2D u_pond;
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  // A plucked string stirs the pool in the pond pass. Light also spills
  // briefly from the two lattice windows, without a screen-space ring.
  vec2 p = u_frame.xy + vec2(uv.x,1.0-uv.y)*u_frame.zw;
  float glow = 0.0;
  for (int i=0; i<u_bloomEnd; i++) {
    vec4 note = u_blooms[i];
    vec2 lamp = vec2(mix(0.613,0.849,step(0.5,note.x)),0.475);
    vec2 r = (p-lamp)*vec2(15.0,9.0);
    glow += exp(-dot(r,r)-max(0.0,note.z)*2.2)*max(0.0,note.w);
  }
  return vec3(0.21,0.12,0.04)*min(1.0,glow);
}

vec3 renderScene(vec2 p, vec3 base, float t) {
  if (p.y<0.0 || p.y>1.0) return base;
  vec2 dims = vec2(1672.0,941.0);
  vec2 q = p*dims;
  vec4 field = texture(u_pond,p);
  float bank = 667.0 + 27.0*clamp((420.0-q.x)/310.0,0.0,1.0)
                     + 36.0*clamp((q.x-970.0)/500.0,0.0,1.0);
  float water = smoothstep(bank,bank+13.0,q.y);
  if (water>0.0) {
    // A light wind travels across the opening between the trees. The wide
    // sky reflection and the amber pencil reflections break differently.
    float z = clamp((q.y-bank)/255.0,0.0,1.0);
    float breeze = noise2(q*vec2(0.012,0.135)+vec2(-0.65,0.68)*t)-0.5;
    float chop = noise2(q*vec2(0.065,0.49)+vec2(1.12*t,breeze*1.36-t*1.12))-0.5;
    float cap = noise2(q*vec2(0.245,0.91)-vec2(t*0.85,t*1.81))-0.5;
    vec2 drift = vec2(1.8*breeze,0.58*chop+0.91*breeze);
    vec4 hit = texture(u_pond,p+drift/dims);
    float slope = (hit.r-hit.g)*(0.94+cap+0.59*chop);
    float wind = (0.69*breeze+0.68*chop+0.34*cap)*(0.65+0.45*z);
    vec2 d = vec2(1.54*wind+1.57*slope,3.05*wind+7.6*slope);
    vec2 r = p+d*water/dims;
    vec3 reflection = textureLod(u_photo,r,0.6).rgb;
    vec3 soft = textureLod(u_photo,r,2.44).rgb;
    // Suppress stationary pinpoints belonging to the still photograph.
    reflection = mix(soft,min(reflection,soft+0.084),0.72);
    float amber = smoothstep(0.015,0.12,reflection.r-reflection.b);
    float sky = exp(-pow(abs(p.x-0.336)*9.1,2.0));
    float facet = max(0.0,breeze*0.55+chop+cap*0.74);
    float glint = (max(slope,0.0)+0.43*max(-slope,0.0)) * (0.44+1.1*facet);
    vec3 tint = mix(vec3(0.68,0.79,0.82),vec3(1.0,0.66,0.25),amber);
    float light = 0.22*glint + 0.37*hit.a + 0.028*wind
                + (0.038+0.113*sky)*facet*facet;
    base = mix(base,reflection*(1.0+0.22*wind-0.26*slope)+tint*light,water);
  } else {
    // Cloud shadow belongs to the remote canopy. The dark shelter remains dry.
    float air = smoothstep(0.13,0.45,base.g)*(1.0-smoothstep(0.42,0.55,p.y));
    float veil = noise2(p*vec2(7.3,6.7)+vec2(t*0.061,-t*0.022))-0.5;
    base += vec3(0.069,0.074,0.072)*veil*air;
  }
  // Reconstruct the defocused curved edge beneath each stationary
  // highlight. The aperture falls off across the wet lip. A circular
  // patch here would leave a glassy outline when the moving bead departs.
  if (q.x>982.0 && q.y<282.0) {
    vec4 tip = vec4(0.0);
${wetTips}
    if (tip.z>0.0 && abs(q.y-tip.y)<2.0*tip.z) {
      vec2 d = q-tip.xy;
      vec2 mask = 1.0-smoothstep(vec2(0.87),vec2(1.88),abs(d)/tip.z);
      float edge = tip.w-0.009*d.x*d.x;
      vec3 tile = textureLod(u_photo,vec2(q.x,edge-9.0)/dims,1.15).rgb;
      vec3 air = textureLod(u_photo,vec2(q.x,max(tip.y+1.61*tip.z,q.y))/dims,1.7).rgb;
      vec3 clean = mix(tile,air,smoothstep(edge-3.4,edge+3.4,q.y));
      base = mix(base,clean,mask.x*mask.y);
    }
  }
  float eave = (q.x-1006.0)*0.357+56.0;
  float cover = smoothstep(942.0,997.0,q.x)*(1.0-smoothstep(eave-18.0,eave+3.0,q.y));
  float drops = field.b*(1.0-cover)*(0.85+0.21*smoothstep(0.08,0.29,base.g));
  // A near droplet inherits the light behind it. Reduce its opacity as
  // it passes the dark wall, or a streak reads like a white thread.
  vec3 daylight = mix(vec3(0.52,0.60,0.61),vec3(0.93,0.96,0.97),smoothstep(0.05,0.31,base.g));
  return mix(base,daylight,min(0.88,drops));
}
`;

// Metal and oak stay still. Only the air beyond the pane and the small
// amount of rain on the outside of the glass respond to the weather.
export const WINDOW_GLIDE = `
// An integral of positive speed: drops can cling and then run, never climb.
// Each track gets its own contact points and a new wet path on the next pass.
float glassTravel(float u, vec2 seed, float cycle) {
  float a = 6.2831853 * (3.5 + seed.x*3.8);
  float b = 6.2831853 * (1.3 + seed.y*1.6);
  float v = 6.2831853 * fract(seed.y*7.34 + cycle*0.36);
  float l = 6.2831853 * fract(seed.x*6.71 + cycle*0.63);
  return u-0.61*(sin(a*u+v)-sin(v))/a-0.38*(sin(b*u+l)-sin(l))/b;
}
`;

export const MOUNTAIN_GLSL = `
${WINDOW_GLIDE}
#define LOCAL_TOUCH
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec2 p = u_frame.xy + vec2(uv.x,1.0-uv.y)*u_frame.zw;
  vec2 d = (p-vec2(0.769,0.501))*vec2(11.2,7.0);
  float energy = 0.0;
  for (int i=0;i<u_bloomEnd;i++) {
    vec4 n = u_blooms[i];
    energy += max(0.0,n.w)*exp(-max(0.0,n.z)*1.7);
  }
  return vec3(0.22,0.125,0.035)*exp(-dot(d,d))*min(1.0,energy);
}

float glassPane(vec2 q, vec3 base) {
  float pane = smoothstep(101.0,105.0,q.x)*(1.0-smoothstep(1571.0,1576.0,q.x))
             *(1.0-smoothstep(695.0,704.0,q.y))*step(0.0,q.y);
  // Reserve the cat's silhouette including both ears. Near the edge the
  // negative luminance matte follows individual tufts of fur.
  float cat = (1.0-smoothstep(51.0,64.0,abs(q.x-998.0)))*smoothstep(496.0,504.0,q.y);
  pane *= 1.0-cat*(1.0-smoothstep(0.11,0.24,base.g));
  float lamp = (1.0-smoothstep(39.0,43.0,abs(q.x-1286.0)))*smoothstep(418.0,426.0,q.y);
  float table = smoothstep(1136.0,1144.0,q.x)*smoothstep(527.0,545.0,q.y);
  float chair = smoothstep(1344.0,1356.0,q.x)*smoothstep(501.0,520.0,q.y);
  float throwEdge = 478.0-0.63*(q.x-1481.0);
  float blanket = smoothstep(1470.0,1480.0,q.x)*smoothstep(throwEdge-13.0,throwEdge,q.y);
  return pane*(1.0-max(max(lamp,table),max(chair,blanket)));
}

float cloudWisp(vec2 p, float t) {
  vec2 drift = vec2(-0.062*t,0.026*t);
  float a = noise2(p+drift);
  float b = noise2(p*2.23+drift*1.37+vec2(a,a*1.65));
  float c = noise2(p*5.71+drift*3.12+b);
  return 0.52*a + 0.31*b + 0.17*c;
}

float bend(float h, float seed) {
  return 0.0021*sin(h*28.0+seed) + 0.00061*sin(h*75.0-seed*6.0);
}

vec3 forestBead(vec2 p, vec3 color, float t, float lanes) {
  float lane = floor(p.x*lanes);
  vec2 salt = hash22(vec2(lane,lanes));
  float phase = t*(0.036+0.057*salt.x)+salt.y*5.3;
  float seed = hash12(vec2(floor(phase)+lane*2.3,lanes));
  if (seed<0.20) return color;
  // Gravity wins over adhesion in uneven bursts. The varying phase remains
  // monotone, and both ends are beyond the glass before the lane resets.
  float u = fract(phase);
  float travel = glassTravel(u,salt,floor(phase));
  float y = -0.11 + travel*1.20;
  float x = (lane+0.25+seed*0.50)/lanes;
  float lag = y-p.y;
  if (lag < -0.013 || lag > 0.128) return color;
  float radius = (0.0016+0.0034*salt.y*salt.y)*(0.92+0.31*seed);
  float dx = (p.x-x-bend(p.y,lane))*1.777;
  float run = (1.0-smoothstep(0.0,radius*0.63,abs(dx)))
            * smoothstep(0.0,0.007,lag)*(1.0-smoothstep(0.008,0.092,lag));
  vec2 d = vec2(dx,-lag*(0.83-0.21*seed))/radius;
  d.x *= 1.0 - 0.24*clamp(d.y,-1.0,1.0);
  float r = length(d);
  if (r>1.22 && run<0.01) return color;
  // Daylight in the lower half, the dark ridge inverted above it. Very
  // small fragments of water are left in the trail as the drop runs down.
  float drop = 1.0-smoothstep(0.54,1.22,r);
  float spec = 1.0-smoothstep(0.06,0.45,length(d-vec2(-0.17,0.46)));
  vec2 refraction = vec2(0.009,0.035)*d*drop + vec2(dx*run*1.6,0.0);
  vec3 behind = texture(u_photo,clamp(p-refraction,vec2(0.063,0.002),vec2(0.94,0.741))).rgb;
  float film = noise2(vec2(lane*6.72,p.y*96.6));
  float shade = 0.78+0.26*clamp(d.y,-1.0,1.0)-0.13*smoothstep(0.53,0.96,r);
  vec3 bead = behind*shade + spec*vec3(0.34,0.37,0.39);
  color = mix(color,behind*0.83+0.044,run*(0.11+0.58*film*film));
  return mix(color,bead,drop*0.79);
}

// Rain on the forest side of the glass, seen out of focus. It shows up
// mostly against the trees, not against the bright mist.
float drizzle(vec2 p, float t) {
  vec2 coords = vec2((p.x+0.046*p.y)*306.0, p.y*7.8);
  float lane = floor(coords.x);
  coords.y -= t*(4.4+2.8*hash12(vec2(1.1,lane)));
  vec2 n = hash22(floor(coords));
  vec2 d = fract(coords) - (0.26+0.48*n);
  return smoothstep(0.69,0.97,n.y)*exp(-dot(d*d, vec2(31.0,206.0)));
}

vec3 renderScene(vec2 p, vec3 base, float t) {
  vec2 q = p*vec2(1672.0,941.0);
  float pane = glassPane(q,base);
  if (pane<=0.0) return base;
  // Two wind speeds and a luminance-dependent depth cue let banks of
  // vapour move between the ridges without translating the landscape.
  vec2 a = vec2(p.x,p.y-p.x*0.31);
  float ridge = cloudWisp(a*vec2(5.9,11.7),t);
  float near = cloudWisp(a*vec2(9.2,20.5)+12.0,t*1.98);
  float depth = smoothstep(0.175,0.58,base.g);
  float vapor = (ridge-0.49)*0.51*depth + (near-0.5)*0.17;
  vapor *= smoothstep(0.08,0.24,base.g)*(1.0-smoothstep(0.55,0.75,p.y));
  vec3 sky = vec3(0.84,0.89,0.91);
  vec3 fog = base+(sky-base+0.132)*vapor;
  fog += (sky-fog)*drizzle(p,t)*0.151;
  vec3 damp = forestBead(p,fog,t,36.0);
  damp = forestBead(p,damp,t*0.70+16.2,62.0);
  return mix(base,damp,pane);
}
`;
