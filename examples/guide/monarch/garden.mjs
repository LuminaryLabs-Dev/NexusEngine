import {postHost,source} from "./080.mjs";
const ref = "post.nexus";
const parent = {
  id:"garden",version:"1",imports:[{ref,version:"1"}],
  inputs:{near:"number",far:"number"},
  steps:["near","far"].map(id=>({
    id,use:"post",version:"1",bind:{height:"input."+id}
  })),
  outputs:{near:"near.eye",far:"far.eye"}
};
const plan = postHost().prepare(parent,{
  documents:new Map([[ref,source()]])
});
console.log(await plan.run({near:1.25,far:2.75}));
