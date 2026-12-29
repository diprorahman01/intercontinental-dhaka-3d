"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { finish } from "./materials";
import { useGLTF, Sky } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState, Component } from "react";
import * as T from "three";
import gsap from "gsap";
import {
  Maximize,
  RotateCcw,
  Plus,
  Minus,
  HelpCircle,
  MapPin,
} from "lucide-react";
import { places, copy } from "./data";
type Spot = [string, number, number, number, number, number, number, string];
function spots(i: number): Spot[] {
  const l = [0, 0, 4, 4.5, 5, 6, 7][i],
    x = i >= 5 ? -2 : -0.55;
  if (!i)
    return [
      [
        "Arrival",
        26,
        13,
        43,
        0,
        12,
        -3,
        "Orbit the façade and follow the entrance marker.",
      ],
      [
        "Driveway",
        -9,
        2.7,
        19,
        0,
        3,
        1,
        "The covered arrival leads to reception.",
      ],
      [
        "Entrance",
        0,
        1.7,
        7,
        0,
        1.7,
        0,
        "Enter the lobby through the glass doors.",
      ],
    ];
  if (i === 1)
    return [
      ["Lobby", 0, 2.25, 8, 0, 2, -4, copy[i]],
      [
        "Reception",
        0,
        1.64,
        -1.3,
        0,
        1.55,
        -5,
        "Three reception counters face the arrival hall.",
      ],
      [
        "Lounge",
        2.7,
        1.55,
        5.9,
        5,
        1,
        2.4,
        "A quiet place to wait beside reception.",
      ],
    ];
  if (i <= 6)
    return [
      ["Bedroom", x + 1.61, 1.66, 0.52, x, 1.17, -3.55, copy[i]],
      [
        "Bed",
        x - 1.48,
        1.48,
        -0.42,
        x,
        1.12,
        -3.4,
        "King bed with a padded headboard and bedside lamps.",
      ],
      [
        "Window",
        l - 2.65,
        1.55,
        -1.33,
        l,
        1.57,
        -1.5,
        "Daylight and curtain detail. The outdoor view is illustrative.",
      ],
      [
        "Desk",
        l - 2.43,
        1.68,
        -0.96,
        l - 0.6,
        0.85,
        0.17,
        "A work surface and reading light.",
      ],
      ["TV", x, 1.61, -2.46, x, 1.5, 1, "Media wall opposite the bed."],
      [
        "Lounge",
        i >= 4 ? l - 3.47 : l - 2.75,
        1.62,
        i >= 4 ? 4.44 : -1.55,
        l - 1.72,
        0.85,
        i >= 4 ? 2 : -3.8,
        "Explore the seating area.",
      ],
      [
        "Bathroom",
        -l + 3.38,
        1.66,
        2.02,
        -l + 1.4,
        1,
        3.9,
        "Bath, shower and vanity.",
      ],
      [
        "Vanity",
        -l + 1.75,
        1.65,
        2.44,
        -l + 2.63,
        1.38,
        4.6,
        "Illuminated mirror and basin.",
      ],
    ];
  const outside = i === 7;
  return [
    ["Overview", outside ? 6 : 0, outside ? 3.6 : 2.6, 8.5, 0, 1, -2, copy[i]],
    ["Left side", -7.85, 1.8, 2, 0, 1.22, -2, copy[i]],
    ["Far side", 0, 2.2, -7.9, 1, 1, 3, copy[i]],
    ["Right side", 7.86, 1.8, -1, 0, 1, 0, copy[i]],
  ];
}
class Guard extends Component<any, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function Model({
  i,
  p,
  zoom,
  enter,
  visit,
  select,
  reset,
  marker,
  onLoad,
}: any) {
  const path = "/" + i + ".glb",
    { scene } = useGLTF(path, false, true);
  const { camera, gl, invalidate } = useThree(),
    cam = camera as T.PerspectiveCamera;
  const state = useRef({
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    r: 1,
    door: 0,
  }).current;
  const doors = useRef<T.Group>(null);
  useEffect(() => {
    const el = gl.domElement;
    function walk(e: MouseEvent) {
      if (!i || enter) return;
      const rect = el.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((e.clientY - rect.top) / rect.height) * 2,
        ),
        cam,
      );
      const hit = ray.intersectObject(scene, true)[0];
      if (!hit || hit.point.y > 0.14 || hit.point.y < -0.1) return;
      const { x, z } = hit.point,
        limit = [0, 9, 3.6, 4.1, 4.6, 5.6, 6.6][i] || 9;
      if (
        Math.abs(x) > limit ||
        Math.abs(z) > (i > 1 && i <= 6 ? 4.6 : 9) ||
        (i === 7 && Math.abs(x) < 4.52 && Math.abs(z) < 7.52)
      )
        return;
      const diff = new T.Vector3(x - state.x, 0, z - state.z);
      ray.set(new T.Vector3(state.x, 1.25, state.z), diff.clone().normalize());
      ray.far = diff.length() + 0.18;
      if (ray.intersectObject(scene, true).length) return;
      gsap.to(state, {
        x,
        y: 1.62,
        z,
        duration: 0.7,
        ease: "power2.inOut",
        onUpdate: invalidate,
        overwrite: true,
      });
    }
    el.addEventListener("dblclick", walk);
    return () => el.removeEventListener("dblclick", walk);
  }, [i, enter]);
  const [ready, set] = useState(false);
  useEffect(() => {
    scene.traverse((c) => {
      if (c instanceof T.Mesh) {
        finish(c.material);
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    onLoad(true);
    set(true);
    invalidate();
    return () => {
      useGLTF.clear(path);
      scene.traverse((c) => {
        if (c instanceof T.Mesh) {
          c.geometry.dispose();
          c.material.dispose();
        }
      });
    };
  }, [path, scene]);
  useEffect(() => {
    const [, x, y, z, a, h, b] = spots(i)[p],
      d = new T.Vector3(x - a, y - h, z - b);
    const target = {
      x: !i && !p ? a : x,
      y: !i && !p ? h : y,
      z: !i && !p ? b : z,
      r: d.length(),
      yaw: Math.atan2(d.x, d.z),
      pitch: Math.asin(d.y / d.length()),
    };
    if (!ready) Object.assign(state, target);
    if (ready && !i) {
      const pos = cam.position.clone();
      if (!p) {
        pos.sub(
          new T.Vector3().setFromSphericalCoords(
            state.r,
            Math.PI / 2 - state.pitch,
            state.yaw,
          ),
        );
      }
      Object.assign(state, { x: pos.x, y: pos.y, z: pos.z });
    }
    invalidate();
    const tw = gsap.to(state, {
      ...target,
      duration: ready ? 0.85 : 0,
      ease: "power2.inOut",
      onUpdate: invalidate,
      overwrite: true,
    });
    return () => {
      tw.kill();
    };
  }, [i, p, reset]);
  useEffect(() => {
    if (!enter) return;
    if (!p) {
      const pos = cam.position;
      Object.assign(state, { x: pos.x, y: pos.y, z: pos.z });
    }
    let tl = gsap.timeline({
      onUpdate: invalidate,
      onComplete: () => visit(1),
    });
    tl.to(state, {
      x: 0,
      y: 1.64,
      z: 6,
      r: 6,
      pitch: 0,
      yaw: 0,
      duration: 1.3,
      ease: "power2.inOut",
      onUpdate: invalidate,
      overwrite: true,
    })
      .to(state, { door: 1, duration: 0.55 })
      .to(state, { z: 0.46, r: 0.46, duration: 0.75, ease: "power2.in" });
    return () => {
      tl.kill();
    };
  }, [enter]);
  useEffect(() => {
    const el = gl.domElement;
    function drag(e: PointerEvent) {
      if (!el.hasPointerCapture(e.pointerId) || enter) return;
      invalidate();
      const sign = !i && !p ? -1 : 1;
      state.yaw += sign * e.movementX * 0.005;
      state.pitch = T.MathUtils.clamp(
        state.pitch + sign * e.movementY * 0.005,
        !i && !p ? -0.2 : -1.32,
        1.32,
      );
    }
    el.onpointerdown = (e) => el.setPointerCapture(e.pointerId);
    el.onpointermove = drag;
    return () => {
      el.onpointerdown = el.onpointermove = null;
    };
  }, [enter, i, p]);
  useEffect(() => invalidate(), [zoom]);
  useFrame(() => {
    const { x, y, z, r, yaw, pitch, door } = state;
    const v = new T.Vector3().setFromSphericalCoords(
      r,
      Math.PI / 2 - pitch,
      yaw,
    );
    if (!i && !p && !enter) {
      cam.position.set(x, y, z).add(v);
      cam.lookAt(x, y, z);
    } else {
      cam.position.set(x, y, z);
      cam.lookAt(cam.position.clone().sub(v));
    }
    const f = Math.min(100, (cam.aspect < 1 ? 90 : 65) / zoom);
    cam.fov = T.MathUtils.lerp(cam.fov, f, 0.28);
    if (Math.abs(f - cam.fov) > 0.1) invalidate();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (marker.current) {
      const a = (
        !i
          ? new T.Vector3(0, 1.6, 1)
          : i === 1
            ? new T.Vector3(0, 1.6, -4.2)
            : new T.Vector3(i >= 5 ? -2 : -0.55, 1.27, -3)
      ).project(cam);
      Object.assign(marker.current.style, {
        left: (a.x + 1) * 50 + "%",
        top: (1 - a.y) * 50 + "%",
        visibility: a.z > 1 || a.z < 0 ? "hidden" : "visible",
      });
    }
    doors.current?.children.forEach(
      (o, j) => (o.position.x = (j ? 1 : -1) * (1 + door * 1.86)),
    );
  });
  return (
    <>
      <primitive object={scene} />
      {[0, 7, 11].includes(i) && (
        <>
          <Sky
            distance={180}
            sunPosition={[14, 6, 12]}
            turbidity={6}
            rayleigh={1.6}
          />
          <fog attach="fog" args={["#dad7c6", 38, 103]} />
        </>
      )}
      {i >= 2 &&
        i <= 6 &&
        [-1, 1].map((side) => (
          <pointLight
            key={side}
            position={[(i > 4 ? -2 : -0.55) + side * 1.7, 1.31, -3.99]}
            intensity={1.75}
            color="#ffb35a"
            distance={2.8}
          />
        ))}
      <hemisphereLight args={[0xfff3df, 0xc2a389, i === 0 ? 1.32 : 1.06]} />
      <directionalLight
        position={[12, 23, 18]}
        intensity={i === 0 ? 2.25 : 1.05}
        castShadow={[0, 7, 11].includes(i)}
        shadow-bias={-0.0002}
        shadow-normalBias={0.04}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-camera-far={100}
      />
      {i > 0 &&
        [1, -1].map((k) => (
          <pointLight
            castShadow={k === -1 && ![7, 11].includes(i)}
            shadow-mapSize={[512, 512]}
            shadow-normalBias={0.025}
            shadow-bias={-0.0008}
            key={k}
            position={[0, i > 1 && i < 7 ? 2.98 : 4, k * 2.6]}
            color="#ffdda6"
            intensity={i > 1 && i < 7 ? 10 : 38}
            distance={11}
          />
        ))}
      {!i && (
        <group ref={doors}>
          {[-1, 1].map((k) => (
            <group key={k} position={[k, 1.56, 0.45]}>
              <mesh>
                <boxGeometry args={[2, 3, 0.09]} />
                <meshStandardMaterial color="#32505b" />
              </mesh>
              <mesh position={[-k * 0.84, 0, 0.1]}>
                <boxGeometry args={[0.05, 1.37, 0.08]} />
                <meshStandardMaterial color="#f6c57c" />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </>
  );
}
export default function Tour({ i, visit, book, menu }: any) {
  const [p, set] = useState(0),
    [zoom, Z] = useState(1),
    [reset, R] = useState(0),
    [enter, E] = useState(false),
    [help, H] = useState(false);
  const list = spots(i);
  const marker = useRef<HTMLButtonElement>(null),
    [loaded, onLoad] = useState(false);
  const [webgl] = useState(
    () => !!document.createElement("canvas").getContext("webgl2"),
  );

  const select = (k: number) => {
    if (k < 0) {
      if (!loaded) visit(1);
      else E(true);
      return;
    }
    set(k);
    Z(1);
    R((v) => v + 1);
  };
  const fallback = (
    <div
      className="still"
      style={{ backgroundImage: "url(/view" + i + ".jpg)" }}
    >
      <span>Still view · 3D unavailable</span>
    </div>
  );
  return (
    <div
      className={"tour " + (enter ? "arriving" : "")}
      onWheel={(e) =>
        Z((v) => T.MathUtils.clamp(v - e.deltaY * 0.001, 0.8, 2.1))
      }
    >
      {webgl ? (
        <Guard fallback={fallback}>
          <Canvas
            frameloop="demand"
            shadows
            dpr={[1, 1.5]}
            fallback={fallback}
            camera={{ near: 0.035, far: 500 }}
          >
            <color attach="background" args={["#94bfd6"]} />
            <Suspense fallback={null}>
              <Model
                {...{ i, p, zoom, reset, enter, visit, select, marker, onLoad }}
              />
            </Suspense>
          </Canvas>
        </Guard>
      ) : (
        fallback
      )}
      {webgl && !loaded && <div className="loading">Loading 3D…</div>}
      {loaded && !enter && (i < 2 || (i < 7 && !p)) && (
        <button
          ref={marker}
          className={i < 2 ? "spot" : "pin"}
          aria-label={i < 2 ? undefined : "Inspect bed"}
          onClick={() => (!i ? select(-1) : i === 1 ? visit(2) : select(1))}
        >
          {i < 2 ? (
            <>
              <MapPin size={16} />
              {i ? "Guest rooms" : "Enter hotel"}
            </>
          ) : (
            "+"
          )}
        </button>
      )}
      <div className="tools">
        {[
          [Plus, () => Z(Math.min(2.1, zoom + 0.2)), "Zoom in"],
          [Minus, () => Z(Math.max(0.8, zoom - 0.2)), "Zoom out"],
          [RotateCcw, () => select(0), "Reset"],
          [
            Maximize,
            () =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen?.(),
            "Fullscreen",
          ],
          [HelpCircle, () => H(!help), "Help"],
        ].map(([Icon, fn, label]: any) => (
          <button key={label} title={label} onClick={fn}>
            <Icon size={19} />
          </button>
        ))}
      </div>
      <div className="hud">
        <small>3D VISUALIZATION · {places[i]}</small>
        <h2>{list[p][0]}</h2>
        <p>
          {help
            ? "Drag to look around. Double-click an open floor to move inside. Use + or − to zoom."
            : list[p][7]}
        </p>
        <div className="rail">
          {list.map(([name], k) => (
            <button
              className={k === p ? "active" : ""}
              key={name}
              onClick={() => select(k)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="row">
          <button className="line" onClick={menu}>
            All areas
          </button>
          <button
            className="gold"
            onClick={() =>
              !i
                ? select(-1)
                : i === 1
                  ? visit(2)
                  : i <= 6
                    ? book(i - 2)
                    : visit(1)
            }
          >
            {!i
              ? "Enter hotel"
              : i === 1
                ? "Visit Classic King"
                : i <= 6
                  ? "Book this room"
                  : "Return to lobby"}{" "}
            →
          </button>
        </div>
      </div>
    </div>
  );
}
