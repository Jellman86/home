// Plating for the ship's exterior, drawn in metres so scale survives a close pass.
import * as THREE from "three";

export function plateHull(root: THREE.Object3D, toShip: { value: THREE.Matrix4 }) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const material = o.material as THREE.MeshStandardMaterial;
    if (material.userData.plated || material.emissive?.getHex()) return;
    material.userData.plated = true;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.toShip = toShip;
      shader.vertexShader =
        "uniform mat4 toShip;varying vec3 vShip;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvShip=(toShip*modelMatrix*vec4(transformed,1.)).xyz*24.73;",
        );
      shader.fragmentShader =
        `varying vec3 vShip;
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
// Returns tone, seam and rivets for one plate size, fading before it aliases.
vec3 plates(vec2 p,vec2 size,float gap){
  vec2 q=p/size;
  vec2 id=floor(q),d=min(fract(q),1.-fract(q))*size;
  float px=max(fwidth(p.x),fwidth(p.y)),fade=1.-smoothstep(.12,.55,px/min(size.x,size.y));
  float seam=(1.-smoothstep(gap,gap+px*1.4,min(d.x,d.y)))*fade;
  vec2 r=abs(fract(p/.42)-.5)*.42;
  float edge=step(min(d.x,d.y),gap*6.)*step(gap*2.2,min(d.x,d.y));
  float rivet=edge*(1.-smoothstep(.012,.02,length(r)))*(1.-smoothstep(.008,.03,px));
  return vec3((hash2(id)-.5)*fade,seam,rivet);
}
` +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
vec3 facet=abs(normalize(cross(dFdx(vShip),dFdy(vShip))));
vec2 face=facet.z>facet.y&&facet.z>facet.x?vShip.xy:facet.y>facet.x?vShip.xz:vShip.zy;
vec3 large=plates(face,vec2(6.2,4.3),.03),fine=plates(face,vec2(1.55,2.15),.012);
fine*=step(.62,hash2(floor(face/vec2(6.2,4.3))+9.));
float grime=soft(face*.35)*.5+soft(face*vec2(2.6,.5))*.3+soft(face*4.)*.2;
diffuseColor.rgb=diffuseColor.rgb*(1.+large.x*.5+fine.x*.3)*(.52+.42*grime)+.012*(.5+grime);
diffuseColor.rgb*=(1.-.62*large.y)*(1.-.4*fine.y);
diffuseColor.rgb+=.05*fine.z;`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(grime-.5)*.45+large.x*.18,.2,1.);",
          );
    };
    material.customProgramCacheKey = () => "hull-plating";
    material.needsUpdate = true;
  });
}
