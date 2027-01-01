// A sheet of silk that carries the light of the day. One grid, swept along a curve in the vertex shader.
import * as THREE from "three";
const vertex = `
attribute vec2 aN;uniform float uT,uW,uPhase,uTwist;varying vec2 vQ;varying vec3 vP;
void main(){float u=uv.x,v=uv.y-.5;
 float a=uPhase+uTwist*u+.28*sin(u*5.+uT*.33)+.16*sin(u*9.-uT*.21)+v*(.9+.4*sin(u*4.+uT*.2));
 float w=uW*(.62+.55*sin(u*3.1416*1.1+.35))*(1.+.08*sin(uT*.27+u*6.));
 vec3 p=vec3(position.xy+aN*cos(a)*v*w,sin(a)*v*w);
 p.xy+=aN*(.05*sin(u*7.-uT*.3)+.035*sin(v*6.+u*5.+uT*.4));
 vQ=vec2(u,v+.5);vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const fragment = `
uniform vec3 uC[5];uniform float uT,uShift;varying vec2 vQ;varying vec3 vP;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 ramp(float x){x=clamp(x,0.,1.)*4.;vec3 c=uC[0];for(int i=0;i<4;i++)c=mix(c,uC[i+1],smoothstep(float(i)+.08,float(i)+.92,x));return c;}
void main(){float u=vQ.x,v=vQ.y;
 vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));n*=sign(n.z+1e-5);
 float warp=.16*sin(u*6.+uShift)+.10*(ns(vec2(u*4.,v*3.)+uT*.05)-.5);
 vec3 c=ramp(v+warp);
 float thread=ns(vec2(v*190.,u*5.))*.6+ns(vec2(v*420.,u*9.))*.4;
 float turn=1.-n.z;
 c*=1.+(thread-.5)*(.07+.28*turn);
 float s=dot(n,normalize(vec3(-.5,.55,.65)));
 c=mix(c,vec3(1.),.42*pow(max(s,0.),7.));
 c*=1.-.24*smoothstep(.35,1.,turn);
 float e=fwidth(v)*1.5;
 float al=smoothstep(0.,.10,v)*smoothstep(0.,e,1.-v);
 gl_FragColor=vec4(c,al);
 #include <colorspace_fragment>
}`;
const HOURS = (
  [
    [480, ["#2f82ff", "#a9d0ff", "#f1f7ff", "#ffd9b8", "#ffb78f"]],
    [720, ["#0b68f7", "#6fb4ff", "#e8f3ff", "#ffe2a6", "#ffc14f"]],
    [930, ["#0b68f7", "#86bcff", "#fff3e0", "#ffc46b", "#ff9447"]],
    [1110, ["#1550d8", "#8fb6ff", "#ffe6d3", "#ff9a5e", "#ff5847"]],
  ] as [number, string[]][]
).map(([t, c]): [number, THREE.Color[]] => [
  t,
  c.map((k) => new THREE.Color(k)),
]);
type Curve = [x: number, y: number][];

export function createRibbon() {
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const colors = HOURS[0][1].map((c) => c.clone()),
    time = { value: 0 };
  const sheets = [
    { uW: 1.25, uPhase: 0.25, uTwist: 3.3, uShift: 0, z: 0 },
    { uW: 0.62, uPhase: 1.5, uTwist: -3.6, uShift: 2.2, z: 1.2 },
  ].map(({ z, ...o }) => {
    const g = new THREE.PlaneGeometry(1, 1, 260, 40);
    g.setAttribute(
      "aN",
      new THREE.BufferAttribute(
        new Float32Array(g.attributes.position.count * 2),
        2,
      ),
    );
    const uniforms: Record<string, THREE.IUniform> = {
      uT: time,
      uC: { value: colors },
    };
    for (const [k, value] of Object.entries(o)) uniforms[k] = { value };
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    );
    m.frustumCulled = false;
    m.position.z = z;
    scene.add(m);
    return m;
  });
  const sweep = (m: (typeof sheets)[number], pts: Curve) => {
    const c = new THREE.CatmullRomCurve3(
      pts.map(([x, y]) => new THREE.Vector3(x, y, 0)),
      false,
      "centripetal",
    );
    const { position: p, uv, aN } = m.geometry.attributes,
      a = new THREE.Vector3(),
      d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i);
      c.getPoint(u, a);
      c.getTangent(u, d);
      p.setXYZ(i, a.x, a.y, 0);
      aN.setXY(i, -d.y, d.x);
    }
    p.needsUpdate = aN.needsUpdate = true;
  };
  return {
    dispose() {
      for (const m of sheets) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
    scene,
    camera,
    sweep: (i: number, pts: Curve) => sweep(sheets[i], pts),
    size(a: number, narrow: boolean) {
      sheets[0].material.uniforms.uW.value = narrow ? 0.62 : 1.25;
      sheets[1].material.uniforms.uW.value = narrow ? 0.36 : 0.62;
      camera.left = -a;
      camera.right = a;
      camera.updateProjectionMatrix();
      if (narrow) {
        sweep(sheets[0], [
          [a + 0.5, 0.06],
          [0.22, -0.22],
          [-0.2, -0.46],
          [0.05, -0.8],
          [-0.25, -1.4],
        ]);
        sweep(sheets[1], [
          [a + 0.4, -0.25],
          [0.2, -0.5],
          [0.25, -0.85],
          [a + 0.4, -1.2],
        ]);
      } else {
        sweep(sheets[0], [
          [a * 0.12, 1.5],
          [a * 0.5, 0.85],
          [a * 0.86, 0.25],
          [a * 0.72, -0.45],
          [a * 0.3, -0.85],
          [a * 0.05, -1.5],
        ]);
        sweep(sheets[1], [
          [a * 0.95, 1.5],
          [a * 0.9, 0.7],
          [a * 0.6, 0.05],
          [a * 0.75, -0.6],
          [a * 1.25, -1.1],
        ]);
      }
    },
    set(t: number, seconds: number) {
      time.value = seconds;
      let i = 0;
      while (i < HOURS.length - 2 && t > HOURS[i + 1][0]) i++;
      const [t0, a] = HOURS[i],
        [t1, b] = HOURS[i + 1],
        k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
      colors.forEach((c, n) => c.lerpColors(a[n], b[n], k));
    },
  };
}
