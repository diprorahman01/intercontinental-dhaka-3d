import * as T from "three";
// World-space grain keeps repeated elements at the same scale.
export function finish(m: T.MeshStandardMaterial) {
  const hex = m.color.getHexString();
  const wood = ["493028", "b8987e", "b99474"].includes(hex);
  const window = hex === "91bbce",
    water = hex === "168caa",
    glass = ["376179", "29465a", "578397"].includes(hex);
  const grain = hex === "eee2cd" || hex === "b8b6af";
  if (window) m.emissive.set(0x000000);
  if (hex === "c39550" || grain) m.roughness = 0.28;
  m.customProgramCacheKey = () => hex;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 sitePoint;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nsitePoint=(modelMatrix*vec4(transformed,1.)).xyz;",
      );
    shader.fragmentShader =
      `
 varying vec3 sitePoint;
 float h2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float field(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+1.),u.x),u.y);}
 ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 vec3 wp=sitePoint;
 vec2 uvp=vec2(wp.x+wp.z,wp.y+wp.z*.16);
 float fiber=field(uvp*170.);
 diffuseColor.rgb*=.91+.13*fiber;
 ${wood ? "float curl=field(uvp*vec2(3.,.7));diffuseColor.rgb*=.68+.45*field(vec2(uvp.x*63.+curl*11.,wp.y*1.8))+.16*sin(uvp.x*96.+curl*19.);" : ""}
 ${grain ? "float vein=field(wp.xz*1.2+field(wp.xz*3.)*.32+wp.y);diffuseColor.rgb*=.86+.17*vein-.22*exp(-140.*abs(vein-.52));" : ""}
 ${water ? "float wave=field(wp.xz*vec2(4.,16.));diffuseColor.rgb*=.72+wave*.62;diffuseColor.rgb+=vec3(.24,.38,.4)*pow(wave,5.);" : ""}
 `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 ${window ? `vec2 view=vec2(wp.z,wp.y);float tower=floor(view.x*3.);float high=.35+1.32*h2(vec2(tower,7.));vec3 sky=mix(vec3(1.,.78,.51),vec3(.25,.59,.91),smoothstep(.5,3.6,wp.y));if(wp.y<high)sky=mix(vec3(.16,.25,.3),vec3(.55,.58,.55),high*.41)+.3*step(.46,fract(wp.y*11.))*step(.5,fract(wp.z*15.));outgoingLight=sky;` : ""}
 ${glass ? `float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);outgoingLight+=vec3(.32,.49,.65)*(.12+f+.22*field(wp.xy*.16));` : ""}
 #include <opaque_fragment>`,
        );
  };
}
