import * as T from "three";
// Project each architectural view onto a three-dimensional room shell.
// The eye starts at the projector and moves towards the far wall.
// Coordinates use positive Z into the scene, half frame width/height at Z=1.
const shader = `
uniform sampler2D firstView, secondView;
uniform float shot, aspect, progress, clockTime;
uniform vec2 pointer;
varying vec2 screen;
vec2 trace(float i,float p){
 vec2 fit=min(vec2(aspect,1./aspect),vec2(1.));
 vec2 axis=vec2(0.);
 vec2 wall=vec2(.53,.48);
 float truck=.07;
 float travel=.18;
 if(i==0.){wall=vec2(.89,.49);axis.y=.05;truck=-.04;}
 if(i==1.){wall=vec2(.94,.55);axis=vec2(-.12,-.26);truck=-.085;travel=.26;}
 if(i==2.){wall=vec2(.54,.52);axis.y=-.01;truck=0.;travel=.38;}
 if(i==3.){wall=vec2(.49,.54);axis.x=.07;}
 if(i==4.)truck=-.09;
 if(i==5.){truck=.07;wall=vec2(.98,.25);axis.y=.13;}
 if(i==6.){truck=.055;wall=vec2(.62,.67);}
 vec3 eye=vec3(axis*p*.28,p*travel);
 eye.xy+=vec2(truck*(p-.45),-.018*p)+pointer*.012;
 vec3 ray=vec3(screen*fit*.915+axis*.32*p,1.);
 // Intersect floor, ceiling, side walls and rear wall.
 vec2 d=(axis+sign(ray.xy)*wall-eye.xy)/(ray.xy+vec2(.000001));
 float t=min(1.-eye.z,min(d.x,d.y));
 vec3 hit=eye+t*ray;
 vec2 uv=hit.xy/hit.z*.5+.5;
 if(i==5.){
 float water=1.-smoothstep(.12,.42,uv.y);
 uv.y+=water*(.0016*sin(uv.y*299.+clockTime*2.3+uv.x*22.)+.001*sin(uv.x*64.-clockTime*2.+uv.y*121.));
 }
 return uv;
}
void main(){
 vec2 a=trace(shot,progress);
 vec2 b=trace(shot+1.,0.);
 float fade=shot==6.?0.:smoothstep(.74,1.,progress);
 if(shot==2.){
 float opening=smoothstep(.42,.93,progress)*.10;
 if(a.y>.24&&a.y<.63&&abs(a.x-.5)<.1){
 if(abs(a.x-.5)<opening)fade=1.;
 else a.x-=sign(a.x-.5)*opening;
 }
 }
 vec3 rgb=mix(texture2D(firstView,a).rgb,texture2D(secondView,b).rgb,fade);
 gl_FragColor=vec4(rgb,1.);
}
`;
export function stage(
  el: HTMLCanvasElement,
  files: string[],
  read: () => number,
) {
  const renderer = new T.WebGLRenderer({
    canvas: el,
    alpha: false,
    antialias: false,
  });
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  cam.position.z = 1;
  const uniforms = {
    firstView: { value: null as T.Texture | null },
    secondView: { value: null as T.Texture | null },
    aspect: { value: 1 },
    progress: { value: 0 },
    shot: { value: 0 },
    clockTime: { value: 0 },
    pointer: { value: new T.Vector2() },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader:
      "varying vec2 screen;void main(){screen=position.xy;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: shader,
  });
  const geo = new T.PlaneGeometry(2, 2);
  scene.add(new T.Mesh(geo, mat));
  let closed = false,
    id = 0,
    pos = read(),
    dirty = true,
    prev = performance.now();
  const views: T.Texture[] = [];
  const loader = new T.TextureLoader();
  files.forEach((f, i) =>
    loader.load("/" + f + ".webp", (v) => {
      if (closed) {
        v.dispose();
        return;
      }
      v.anisotropy = 4;
      views[i] = v;
      dirty = true;
    }),
  );
  const target = new T.Vector2();
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse")
      target.set(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      );
  };
  const resize = () => {
    let w = el.clientWidth,
      h = el.clientHeight;
    renderer.setPixelRatio(
      Math.min(2, devicePixelRatio, 3000 / Math.max(w, h)),
    );
    renderer.setSize(w, h, false);
    uniforms.aspect.value = w / h / (16 / 9);
    dirty = true;
  };
  resize();
  addEventListener("resize", resize);
  addEventListener("pointermove", move);
  function draw(now: number) {
    id = requestAnimationFrame(draw);
    const dt = Math.min(90, now - prev);
    prev = now;
    if (scrollY > el.clientHeight * 7.9 || document.hidden) return;
    const diff = read() - pos,
      u = uniforms;
    if (
      Math.abs(diff) < 0.0001 &&
      u.pointer.value.distanceTo(target) < 0.001 &&
      !dirty &&
      Math.floor(pos) !== 5
    )
      return;
    const gain = 1 - Math.exp(-dt / 95);
    pos += Math.abs(diff) > 1.3 ? diff : diff * gain;
    u.pointer.value.lerp(target, gain);
    const k = Math.floor(pos);
    if (!views[k]) {
      el.style.opacity = "0";
      return;
    }
    el.style.opacity = "1";
    dirty = false;
    u.shot.value = k;
    u.progress.value = pos - k;
    u.clockTime.value = now * 0.001;
    u.firstView.value = views[k];
    u.secondView.value = views[k + 1] || views[k];
    renderer.render(scene, cam);
  }
  id = requestAnimationFrame(draw);
  return () => {
    closed = true;
    cancelAnimationFrame(id);
    removeEventListener("resize", resize);
    removeEventListener("pointermove", move);
    views.forEach((v) => v.dispose());
    geo.dispose();
    mat.dispose();
    renderer.dispose();
  };
}
