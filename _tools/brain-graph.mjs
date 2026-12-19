#!/usr/bin/env node
// Draws the blog's brain art: a knowledge graph in the shape of a brain (side view, facing left), as a
// low-poly mesh (Delaunay triangles inside a brain outline, a fan of lines for the stem).
//
// Writes the two files the blog uses (no other output):
//   blog/assets/brain-edges.svg  the lines, a still image
//   blog/assets/brain-art.js     only its `var DOTS = [...]` line: one dot per point [x %, y %, size %, colour]
// The dots are separate elements so their blink runs on the compositor (see .claude/rules/site.md).
//
// Usage:  node _tools/brain-graph.mjs [seed]     (seed 23 is the published picture; try others for variants)
// Same seed, same picture: re-running with 23 must leave both files unchanged.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let seed = Number(process.argv[2] || 23);
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const outline = [[40,330],[50,252],[92,182],[150,138],[218,98],[300,70],[390,60],[472,70],[548,98],[612,142],[662,198],[702,266],[722,340],[716,412],[690,470],[642,510],[588,522],
  [566,646], // stem tip
  [506,528],[432,544],[352,556],[272,562],[218,524],[196,474],[132,458],[76,424]];
const inPoly=(x,y,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if(((yi>y)!=(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;};
const pts=[];
// outline points: corners plus midpoints on long sides (not on the stem sides)
outline.forEach((p,i)=>{ pts.push([...p]); const q=outline[(i+1)%outline.length]; const L=Math.hypot(q[0]-p[0],q[1]-p[1]);
  const stem = i===16||i===17; const k = stem?1:Math.round(L/70); for(let s=1;s<k;s++) pts.push([p[0]+(q[0]-p[0])*s/k, p[1]+(q[1]-p[1])*s/k]); });
// interior: dart-throwing with a minimum spacing, kept off the stem
for(let tries=0;tries<6000;tries++){ const x=60+rnd()*650, y=70+rnd()*480; if(!inPoly(x,y,outline)||y>530) continue;
  if(pts.every(([a,b])=>(a-x)**2+(b-y)**2>78**2)) pts.push([x,y]); }
// Bowyer-Watson Delaunay
const tri=[[ -1e4,-1e4],[1e4,-1e4],[0,1e4]]; const P=[...pts,...tri]; const n=pts.length;
let T=[[n,n+1,n+2]];
const circ=(a,b,c)=>{const[ax,ay]=P[a],[bx,by]=P[b],[cx,cy]=P[c];const d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));
  const ux=((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/d, uy=((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax))/d;
  return [ux,uy,(ax-ux)**2+(ay-uy)**2];};
for(let i=0;i<n;i++){ const [x,y]=P[i]; const bad=[],good=[]; for(const t of T){const[ux,uy,r]=circ(...t);((x-ux)**2+(y-uy)**2<r?bad:good).push(t);}
  const cnt=new Map(); for(const t of bad) for(const [a,b] of [[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]]){const k=a<b?`${a},${b}`:`${b},${a}`;cnt.set(k,(cnt.get(k)||0)+1);}
  T=good; for(const [k,c] of cnt) if(c===1){const[a,b]=k.split(',').map(Number);T.push([a,b,i]);} }
// keep triangles inside the silhouette
const edges=new Set();
for(const t of T){ if(t.some(v=>v>=n)) continue; const [a,b,c]=t.map(v=>P[v]);
  const inside=[[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3],[(a[0]+b[0])/2,(a[1]+b[1])/2],[(b[0]+c[0])/2,(b[1]+c[1])/2],[(c[0]+a[0])/2,(c[1]+a[1])/2]]
    .every(([x,y])=>inPoly(x,y,outline)||outline.some(([ox,oy],j)=>{const q=outline[(j+1)%outline.length];const L=Math.hypot(q[0]-ox,q[1]-oy);return Math.abs(Math.hypot(x-ox,y-oy)+Math.hypot(x-q[0],y-q[1])-L)<0.5;}));
  if(!inside) continue; for(const [u,v] of [[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]]) edges.add(u<v?`${u},${v}`:`${v},${u}`); }
// brain stem: fan from the tip to the lowest nodes above it, like a stem narrowing to a point
const tipI = pts.findIndex(([x,y])=>x===566&&y===646);
pts.map(([x,y],i)=>[i,x,y]).filter(([i,x,y])=>i!==tipI&&y>440&&x>470&&x<650).sort((a,b)=>Math.abs(a[1]-566)-Math.abs(b[1]-566)).slice(0,5)
  .forEach(([i])=>edges.add(i<tipI?`${i},${tipI}`:`${tipI},${i}`));

// ---- write the files: coordinates are in a 744 x 644 box whose top-left is (8, 18)
const VX = 8, VY = 18, VW = 744, VH = 644;
const f = v => v.toFixed(0);
const lines = [...edges].map(e => { const [a, b] = e.split(',').map(Number);
  return `<line x1="${f(P[a][0])}" y1="${f(P[a][1])}" x2="${f(P[b][0])}" y2="${f(P[b][1])}"/>`; });
writeFileSync(join(ROOT, 'blog/assets/brain-edges.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 18 744 644" width="744" height="644" fill="none">
<!-- WizzBox blog art: the lines of a knowledge graph in the shape of a brain. The dots are drawn by brain-art.js. -->
<g stroke="#f6ede2" stroke-width="2" opacity=".42">
${lines.join('\n')}
</g>
</svg>
`);
// colours: h sky, w teal, a amber, c cream; about 3 in 10 dots are large
const kinds = ['h', 'w', 'a', 'c'];
const dots = pts.map(([x, y]) => {
  const c = kinds[Math.floor(rnd() * 4)]; const big = rnd() < .28; const r = big ? 9 + rnd() * 4 : 5 + rnd() * 2.5;
  rnd(); // the published picture also drew a third number per dot (an old animation delay); kept so seed 23 matches
  const x2 = Number(f(x)), y2 = Number(f(y)), r2 = Number(r.toFixed(1));
  return [+((x2 - VX) / VW * 100).toFixed(2), +((y2 - VY) / VH * 100).toFixed(2), +(r2 * 2 / VW * 100).toFixed(2), c];
});
const artPath = join(ROOT, 'blog/assets/brain-art.js');
const art = readFileSync(artPath, 'utf8');
const next = art.replace(/var DOTS = \[.*\];/, `var DOTS = ${JSON.stringify(dots)};`);
if (next === art && !art.includes(JSON.stringify(dots))) throw new Error('no `var DOTS = [...]` line in brain-art.js');
writeFileSync(artPath, next);
console.log(`${pts.length} dots, ${edges.size} lines (seed ${process.argv[2] || 23})`);
