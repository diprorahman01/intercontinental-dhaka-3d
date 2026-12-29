import * as T from "three";
// World-space grain keeps repeated elements at the same scale.
export function finish(
  m: T.MeshStandardMaterial,
  i: number,
  city: T.Texture,
  rug: T.Texture,
) {
  const suite = i >= 2 && i <= 6;
  const l = [0, 0, 4, 4.5, 5, 6, 7][i] || 9;
  city.colorSpace = rug.colorSpace = T.SRGBColorSpace;
  rug.wrapS = rug.wrapT = T.RepeatWrapping;
  rug.anisotropy = 4;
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
    shader.uniforms.city = { value: city };
    shader.uniforms.rug = { value: rug };
    shader.vertexShader =
      "varying vec3 sitePoint;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nsitePoint=(modelMatrix*vec4(transformed,1.)).xyz;",
      );
    shader.fragmentShader =
      `
 uniform sampler2D city;
 uniform sampler2D rug;
 varying vec3 sitePoint;
 float contact(vec2 p,vec2 extent){return exp(-8.*length(max(abs(p)-extent,vec2(0.))));}
 float h2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float field(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+1.),u.x),u.y);}
 ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 vec3 wp=sitePoint;
 ${hex === "79594b" ? "diffuseColor.rgb=texture2D(rug,wp.xz*.38).rgb*.65;" : ""}
 ${hex === "fffaf0" ? "diffuseColor.rgb*=.94+.055*sin((wp.x+wp.z*.13)*178.)*exp(-length(cameraPosition-wp)*.21);" : ""}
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
 ${
   window
     ? `vec3 dir=normalize(wp-cameraPosition);
 vec2 coord=vec2(.5+atan(dir.z,abs(dir.x))*.31,.52+asin(dir.y)*.55);
 outgoingLight=texture2D(city,clamp(coord,.001,.999)).rgb*1.75+vec3(.035,.04,.05);`
     : ""
 }
 ${
   suite
     ? `if(cameraPosition.y>3.43&&wp.y>3.34)discard;
 float edge=min(${l.toFixed(2)}-abs(wp.x),5.-abs(wp.z));
 float occ=.24*exp(-6.*max(edge,0.));
 if(wp.y<.10){
 vec2 bed=wp.xz-vec2(${i >= 5 ? "-2.0" : "-.55"},-3.25);
 occ+=.72*contact(bed,vec2(1.23,1.34))+.54*contact(bed-vec2(0.,1.8),vec2(.95,.27))+.6*contact(vec2(abs(bed.x)-1.7,bed.y+.88),vec2(.41,.38));
 occ+=.61*contact(wp.xz-vec2(${(l - 1.52).toFixed(2)},-3.75),vec2(.78,.41));
 }else{occ+=.36*exp(-6.*wp.y);}
 outgoingLight*=1.-min(.82,occ);`
     : ""
 }
 ${glass ? `float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);outgoingLight+=vec3(.32,.49,.65)*(.12+f+.22*field(wp.xy*.16));` : ""}
 #include <opaque_fragment>`,
        );
  };
}
