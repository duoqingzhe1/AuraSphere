import { W, H, newPondBuffer, pondFrame } from './pond.mjs';

// Draw the small footprint of each event once, in photo space. The packed
// field is sampled by the scene shader, so two wakes can reinforce or cancel
// one another before the reflected light is evaluated.
const VS = `#version 300 es
layout(location=0) in vec4 shape;
layout(location=1) in vec4 signal;
out vec2 d;
flat out vec4 wave;
flat out float radius;
flat out float shapeRatio;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  wave = signal;
  radius = shape.z;
  shapeRatio = shape.w/radius;
  vec2 offset;
  if (signal.x < 0.0) {
    d = vec2(q.x*2.0-1.0, q.y);
    offset = vec2(d.x*shape.z + d.y*shape.w*signal.y, -d.y*shape.w);
  } else {
    d = (q*2.0-1.0)*(radius+1.65*signal.y);
    offset = vec2(d.x, d.y*shapeRatio);
    if (signal.x < 0.15 && q.y == 0.0) {
      offset.y -= 4.0;
      d.y = offset.y/shapeRatio;
    }
  }
  gl_Position = vec4((shape.xy+offset)/vec2(${W}.0,${H}.0)*2.0-1.0,0.0,1.0);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 d;
flat in vec4 wave;
flat in float radius;
flat in float shapeRatio;
out vec4 field;
void main() {
  float a = wave.x;
  if (a < -1.5) {
    // The closest defocused droplets have a bright edge facing the sky,
    // a heavier head and a softer trail as they accelerate.
    float lobe = exp(-(d.y-0.31)*(d.y-0.31)*10.89);
    float edge = smoothstep(0.0,0.13,d.y)*(1.0-smoothstep(0.38,1.0,d.y));
    float body = 1.0-smoothstep(0.0,0.55+0.42*lobe,abs(d.x+0.04));
    float rim = exp(-(d.x+0.38)*(d.x+0.38)*12.96);
    field = vec4(0.0,0.0,edge*body*(0.45+0.36*rim+0.4*lobe)*wave.z,0.0);
    return;
  }
  if (a < 0.0) {
    // A short photographic exposure. Both ends fall off, with a soft
    // trailing edge and more defocus in the near field.
    float streak = smoothstep(0.0,0.14,d.y)*(1.0-smoothstep(0.25,1.0,d.y));
    float gradient = exp(-d.x*d.x*4.2);
    field = vec4(0.0,0.0,streak*gradient*wave.z,0.0);
    return;
  }
  float dist = length(d);
  float v = d.y / max(dist,0.8);
  float width = wave.y;
  float phase = 6.28*wave.w + a*2.1;
  // A short, dispersive packet with a leading crest and a weaker trough.
  // Its normal is steepest facing the observer and almost flat at the sides.
  float jitter = sin(d.x*0.42+phase) + 0.6*sin(d.y*0.56-phase);
  float r = (dist-radius)/width + jitter*0.078;
  float crest = exp(-2.3*r*r) * cos(r*(4.4-0.85*a) + a*0.55);
  float facing = v / (0.68+0.32*abs(v));
  float slope = crest * facing * wave.z * (0.88+0.12*sin(phase+d.x*0.65-d.y*0.25));
  float jump = clamp(a*6.8,0.0,1.0);
  vec2 splash = d*vec2(1.0,shapeRatio) - vec2((wave.w-0.5)*6.0*jump,-13.0*jump*(1.0-jump));
  float kick = exp(-dot(splash,splash)*1.08)*(1.0-jump)*wave.z*smoothstep(0.39,0.79,wave.z);
  field = vec4(max(slope,0.0),max(-slope,0.0),0.0,kick);
}`;

export function createPondPass(gl, compileShader) {
  const program = gl.createProgram();
  for (const [kind,source] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]) {
    const shader = compileShader(gl,kind,source);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message);
  }

  const data = newPondBuffer();
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for (let i=0; i<2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
    gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,null);
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  // Extra vertical resolution retains both faces of subpixel, distant waves.
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,W,H*2);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  const ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE0);
  const pass = {
    render(t,frame,ripples,blooms,garden) {
      const used = pondFrame(data,t,frame,ripples,blooms,garden);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,W,H*2);
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,used);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,used/8);
      gl.disable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    },
    destroy() {
      gl.deleteFramebuffer(target);
      gl.deleteTexture(texture);
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
  if (!ready) {
    pass.destroy();
    throw new Error('Incomplete pond framebuffer');
  }
  return pass;
}
