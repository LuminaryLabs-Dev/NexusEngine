import * as THREE from "three";
// Optional Three.js host adapter. No authoring UI, OrbitControls or transform gizmos.
import {resolveScenePresentation} from "../presentation.js";
import {applyAssemblyCamera,attachAssemblyLights,configureView,fitSceneCamera,meshGeometry,releaseSceneResources,rgb,surfaceLibrary} from "./presentation.js";
export function createView(container, onSelect = () => {}, settings={}) {
 const appearance=resolveScenePresentation(settings);
 appearance.lightingHost={cache:settings.lightingCache,provider:settings.lightingProvider,records:settings.lightingRecords};
 const scene=new THREE.Scene();
 const {fov,near,far}=appearance.camera;
 const camera=new THREE.PerspectiveCamera(fov,1,near,far);
 const renderer=new THREE.WebGLRenderer({antialias:appearance.quality.antialias,preserveDrawingBuffer:true});
 const view=configureView(renderer,scene,appearance);
 container.append(renderer.domElement);
 let library,refit;
 const group=new THREE.Group(),effects=new THREE.Group();scene.add(group,effects);let packet,frame;
 const click=e=>{const r=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hit=ray.intersectObjects(group.children,false).find(h=>h.object.visible&&h.object.userData.meshId);if(hit)onSelect(hit.object.userData.id);};
 renderer.domElement.addEventListener("click",click);
 function clear(){view.hybrid?.reset();for(const o of [...group.children]){group.remove(o);o.geometry.dispose();if(!o.userData.meshId)o.material.dispose();}library?.dispose();}
  function load(data) {
    packet = data;
    clear();
    library=surfaceLibrary(appearance,{...appearance.textures,...Object.fromEntries((packet.images??[]).map(i=>[i.id,i.raster]))});
    for (const n of packet.assembly.nodes.filter(
      (n) => n.included && n.visible,
    )) {
      let geo, materials;
      if (n.meshId) {
        const source = packet.meshes.find((m) => m.id === n.meshId);
        geo=meshGeometry(source);
        const patch=settings.bindings?.[n.id]?.render?.material;
        materials=(n.materials.length?n.materials:[null]).map(id=>
          library.surface(packet.materials.find(m=>m.id===id)?.pbr,patch,geo.hasAttribute("color"),id,n.id));
      } else {
        geo = new THREE.OctahedronGeometry(0.22);
        materials = [
          new THREE.MeshBasicMaterial({ color: 0x8bdcff, wireframe: true }),
        ];
      }
      const object = new THREE.Mesh(
        geo,
        materials.length === 1 ? materials[0] : materials,
      );
      const options=settings.bindings?.[n.id]?.render;
      object.castShadow=options?.castShadow??!!n.meshId;
      object.receiveShadow=options?.receiveShadow??!!n.meshId;
      object.applyMatrix4(new THREE.Matrix4().fromArray(n.worldMatrix));
      object.userData = { id: n.id, meshId: n.meshId, lightingId:n.meshId?n.id:undefined };
      group.add(object);
    }
    const nodes=new Map(group.children.map(object=>[object.userData.id,object]));
    attachAssemblyLights(packet.assembly,nodes);
    const bounds=new THREE.Box3().setFromObject(group);
    const center=bounds.getCenter(new THREE.Vector3()), radius=bounds.getSize(new THREE.Vector3()).length()*0.5;
    view.fit(center,Math.max(.5,radius*1.08));
    const lens=packet.assembly.cameras?.[0];
    refit=null;
    if(!applyAssemblyCamera(camera,lens,nodes.get(lens?.nodeId))){
      const fit=()=>fitSceneCamera(camera,appearance.camera,settings,center,radius);
      fit();
      const position=camera.position.clone(), rotation=camera.quaternion.clone();
      let {near,far}=camera;
      refit=()=>{
        // A player controller or a host can take over the camera after load.
        if(!camera.position.equals(position) || !camera.quaternion.equals(rotation) ||
           camera.fov!==appearance.camera.fov || camera.near!==near || camera.far!==far){refit=null;return;}
        fit();
        position.copy(camera.position);rotation.copy(camera.quaternion);
        ({near,far}=camera);
      };
    }
  }

 function resize(){
   const r=container.getBoundingClientRect();
   renderer.setSize(r.width,r.height);
   const aspect=Math.max(1,r.width)/Math.max(1,r.height);
   if(camera.aspect===aspect)return;
   camera.aspect=aspect;
   refit?.();
   camera.updateProjectionMatrix();
 }
 const releaseResources=()=>releaseSceneResources(scene);
 renderer.domElement.addEventListener("webglcontextlost",releaseResources);
 const observer=new ResizeObserver(resize);observer.observe(container);resize();
 let tick=0;
 function render(){view.draw(camera,tick);frame=requestAnimationFrame(render);}render();
 return {load,objects:group.children,camera,effects,lighting:view.hybrid,setLightingTick(value){tick=value;},
 reflections:view.reflections,setReflections:view.setReflections,
 play(){for(const o of group.children)if(!o.userData.meshId)o.material.visible=false;},
    environment(ocean = false) {
      const color=rgb(settings.backgroundColor??(ocean?"#9dc5e0":appearance.background));
      renderer.setClearColor(color);
      if(settings.fog===undefined && !settings.weather)
        scene.fog=ocean?new THREE.Fog(color,130,400):null;

      if (ocean && !scene.getObjectByName("scene-sea")) {
        const sea = new THREE.Mesh(
          new THREE.PlaneGeometry(2000, 2000),
          new THREE.MeshStandardMaterial({
            color: 0x247eb3,
            roughness: 0.32,
            metalness: 0.25,
          }),
        );
        sea.rotation.x = -Math.PI / 2;
        sea.position.y = -2;
        sea.name = "scene-sea";
        scene.add(sea);
      }
      const sea = scene.getObjectByName("scene-sea");
      if (sea && !sea.material.normalMap) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext("2d"),
          pixels = ctx.createImageData(128, 128);
        for (let y = 0; y < 128; y++)
          for (let x = 0; x < 128; x++) {
            const u = (x / 128) * Math.PI * 2,
              v = (y / 128) * Math.PI * 2;
            const n = new THREE.Vector3(
                0.22 * Math.cos(3 * u + 2 * v) + 0.1 * Math.cos(7 * u - v),
                0.2 * Math.cos(2 * v + u) + 0.08 * Math.cos(5 * v - 3 * u),
                1,
              ).normalize(),
              i = (y * 128 + x) * 4;
            pixels.data[i] = (n.x * 0.5 + 0.5) * 255;
            pixels.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
            pixels.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
            pixels.data[i + 3] = 255;
          }
        ctx.putImageData(pixels, 0, 0);
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(160, 160);
        sea.material.normalMap = texture;
        sea.material.normalScale.set(0.45, 0.45);
        sea.material.needsUpdate = true;
      }
      if (sea) sea.visible = ocean;
    },

 dispose(){cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener("webglcontextlost",releaseResources);renderer.domElement.removeEventListener("click",click);clear();const sea=scene.getObjectByName("scene-sea");if(sea){sea.geometry.dispose();sea.material.normalMap?.dispose();sea.material.dispose();}view.dispose();renderer.dispose();renderer.domElement.remove();}
 };
}
