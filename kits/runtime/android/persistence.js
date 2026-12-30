export const globals={localStorage:'save'};
export function install(N){
  if(!N.main)return;
  const op=(...a)=>nxPlatform('storage',JSON.stringify(a));
  N.save=N.app.localStorage={
    get length(){return JSON.parse(op('list')).length},
    getItem:key=>op('get',String(key)),setItem:(key,val)=>op('set',String(key),String(val)),
    removeItem:key=>op('remove',String(key)),clear:()=>op('clear'),
    key:index=>JSON.parse(op('list'))[index]??null
  };
}
