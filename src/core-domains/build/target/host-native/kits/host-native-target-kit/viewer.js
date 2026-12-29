// Presentation stays independent of the CLI transport. Hosts can also
// import this entry and render a stream of live Sequence outputs.
import {createEngine} from 'nexusengine';
import {compileGraphicsScene,installGraphicsLanguage,renderGraphicsViews} from 'nexusengine/domains/render/graphics-language';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

export function createViewer({backend='auto',nativeWindow=false}={}) {
  const scene=compileGraphicsScene(sceneData.graphics,sceneData.playback);
  const session=installGraphicsLanguage(createEngine(),{backend,nativeWindow});
  return {session,render:(outputs,options)=>renderGraphicsViews(session,scene.frame({...options,outputs}))};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const inputs=JSON.parse(process.argv[2]??'{}');
  const binary=fileURLToPath(new URL('./'+(compiled?'nexus-native':'nexus-host'),import.meta.url));
  const args=compiled?Object.entries(inputs).map(([k,v])=>k+'='+v):
    [fileURLToPath(new URL('./app/nexus-start.mjs',import.meta.url)),JSON.stringify(inputs)];
  const {stdout}=await promisify(execFile)(binary,args,{maxBuffer:16_000_000});
  const outputs=JSON.parse(stdout);
  const windowed=process.argv[3]==='--window';
  const {session,render}=createViewer({nativeWindow:windowed});
  try{
    const [frame]=await render(outputs);
    if(windowed){
      while(!session.getSurfaceState().closed)await new Promise(resolve=>setTimeout(resolve,16));
    }else{
      await writeFile(process.argv[3]??'scene.rgba',frame.pixels);
      console.log(JSON.stringify({width:frame.width,height:frame.height,format:'rgba8',outputs}));
    }
  }finally{await session.dispose();}
}
