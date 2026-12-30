import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync,copyFileSync,unlinkSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {androidDistributions} from '../src/core-domains/build/toolchain/kits/toolchain-provision-kit/android-host.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const [archive,dest]=process.argv.slice(2);
if(!archive||!dest)throw Error('Expected a pinned Node distribution and a new output directory');
const [,expected,url]=androidDistributions().node;
const bytes=readFileSync(archive);
if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Expected matching Node archive from '+url);
const directory=path.resolve(dest);
const relative=path.relative(root,directory);
if(!relative.startsWith('..'+path.sep))throw Error('Choose a destination outside the checkout');
mkdirSync(directory);
const node=path.join(directory,'node'),engine=path.join(directory,'engine');
mkdirSync(node);mkdirSync(engine);
execFileSync('tar',['-xzf','-','--strip-components=1','-C',node],{input:bytes});
const env={...process.env,PATH:path.join(node,'bin')+path.delimiter+process.env.PATH};
const npm=path.join(node,'bin','npm');
const packed=JSON.parse(execFileSync(npm,['pack','--json','--offline','--ignore-scripts','--pack-destination',directory],{cwd:root,env,maxBuffer:128<<20}))[0];
const tar=path.join(directory,packed.filename);
execFileSync('tar',['-xzf',tar,'--strip-components=1','-C',engine]);
unlinkSync(tar);
copyFileSync(path.join(root,'package-lock.json'),path.join(engine,'package-lock.json'));
execFileSync(npm,['ci','--omit=dev','--offline','--ignore-scripts','--no-audit','--no-fund'],{cwd:engine,env,stdio:'inherit'});
writeFileSync(path.join(directory,'nexusengine'),[
  '#!/bin/sh','set -eu','root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)',
  'export PATH="$root/node/bin:$PATH"',
  'exec "$root/node/bin/node" "$root/engine/bin/nexusengine.mjs" "$@"',''
].join('\n'),{mode:0o755});
writeFileSync(path.join(directory,'distribution.json'),JSON.stringify({node:{url,sha256:expected},engine:packed.integrity},null,2)+'\n');
