// Tiny spreadsheet evaluator (SPEC.md); plain JS, errors thrown as codes.
import{mkdirSync,readdirSync,readFileSync,writeFileSync}from'node:fs';
const{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env;
const RX=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?\d+(?::\$?[A-Z]\$?\d+)?)|([A-Za-z]+)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const err=i=>{throw['#DIV/0!','#VALUE!','#REF!','#NAME?','#N/A','#NUM!','#CIRC!'][i]};
const fin=x=>isFinite(x)?x:err(5);
const NR=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const N=v=>{if(typeof v==='number')return v;if(v===null)return 0;if(typeof v==='boolean')return v?1:0;const m=NR.exec(v);if(!m)err(1);return m[2]?+m[1]/100:+m[1];};
const T=v=>typeof v==='string'?v:v===null?'':typeof v==='boolean'?(v?'TRUE':'FALSE'):String(Number(v.toPrecision(15)));
const B=v=>{if(typeof v==='boolean')return v;if(v===null)return false;if(typeof v==='number')return v!==0;const u=v.toUpperCase();return u==='TRUE'?true:u==='FALSE'?false:err(1);};
const Q=v=>typeof v==='number'?0:typeof v==='string'?1:2;
const C=(a,b)=>{if(a===null)a=[0,'',false][Q(b)];if(b===null)b=[0,'',false][Q(a)];const x=Q(a),y=Q(b);if(x!==y)return x<y?-1:1;if(x===1){const u=a.toLowerCase(),w=b.toLowerCase();return u<w?-1:u>w?1:0;}return a<b?-1:a>b?1:0;};
const K=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(x===null||Q(x)!==Q(v))continue;const o=C(x,v);if(!t){if(!o)return k;}else if((t>0)===(o<=0))f=k;else break;}return f;};
function parse(s){
const t=[];let m;RX.lastIndex=0;
while(RX.lastIndex<s.length&&(m=RX.exec(s)))t.push(m);
let p=0;
const at=v=>t[p]?.[5]===v;
const prim=()=>{
const m=t[p++];
if(m[1])return[0,+m[1]];
if(m[2])return[0,m[2].slice(1,-1).replaceAll('""','"')];
if(m[3]){const[a,b=a]=m[3].replaceAll('$','').split(':').map(w=>[w.charCodeAt(0)-64,+w.slice(1)]);return[1,Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];}
if(m[4]){const w=m[4].toUpperCase(),a=[];if(!at('('))return w==='TRUE'||w==='FALSE'?[0,w==='TRUE']:[6];for(p++;!at(')');at(',')&&p++)a.push(cmp());p++;return[2,w,a];}
const e=cmp();p++;return e;};
const un=()=>at('-')||at('+')?[3,t[p++][5],un()]:prim();
const pc=()=>{let a=un();for(;at('%');p++)a=[4,a];return a;};
const pw=()=>{let a=pc();while(at('^')){p++;a=[5,'^',a,pc()];}return a;};
const ml=()=>{let a=pw();while(at('*')||at('/')){const o=t[p++][5];a=[5,o,a,pw()];}return a;};
const ad=()=>{let a=ml();while(at('+')||at('-')){const o=t[p++][5];a=[5,o,a,ml()];}return a;};
const cc=()=>{let a=ad();while(at('&')){p++;a=[5,'&',a,ad()];}return a;};
const cmp=()=>{let a=cc(),o;while(['=','<>','<','>','<=','>='].includes(o=t[p]?.[5])){p++;a=[5,o,a,cc()];}return a;};
return cmp();}
const EP=Date.UTC(1899,11,30);
function wb(text){
const H={},ord=[],G=[];
for(const ln of text.split('\n')){
if(!ln)continue;
const[ref,s]=ln.split('\t'),c=ref.charCodeAt(0)-64,r=+ref.slice(1),x={ref,c,r};
if(s[0]==='='){x.a=parse(s.slice(1));x.f=1;ord.push(x);G.push(x);}
else x.v=s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
H[r*32+c]=x;}
for(const f of G){
const d=new Set();
const w=n=>{
if(n[0]===1){for(const z of G)if(z.c>=n[1]&&z.c<=n[3]&&z.r>=n[2]&&z.r<=n[4])d.add(z);return;}
for(const y of n)if(Array.isArray(y))w(y);};
w(f.a);f.d=[...d];}
const Z=new Set();
for(const f of G){
const s=new Set(),t=[...f.d];
while(t.length){const v=t.pop();if(v===f){Z.add(f);break;}if(!s.has(v)){s.add(v);t.push(...v.d);}}}
const get=(c,r)=>{const x=H[r*32+c];if(!x)return null;if(!x.f)return x.v;if(Z.has(x))err(6);if(x.v==null)x.v=ev(x.a)??0;return x.v;};
const got=(c,r)=>{try{return get(c,r)}catch(e){if(e[0]==='#')return null;throw e;}};
const R=(q,f)=>{const o=[];for(let r=q[2];r<=q[4];r++)for(let c=q[1];c<=q[3];c++)o.push(f(c,r));return o;};
const U=a=>{const o=[];for(const n of a){if(n[0]===1){for(const v of R(n,get))if(typeof v==='number')o.push(v);}else o.push(N(ev(n)));}return o;};
const tot=x=>x.reduce((s,y)=>s+y,0);
const A=n=>Math.trunc(N(ev(n)));
const Y=(a,k)=>{const n=Math.floor(N(ev(a[0])));const d=new Date(EP+n*864e5);return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()][k];};
const F={
SUM:a=>fin(tot(U(a))),
AVERAGE:a=>{const x=U(a);return x.length?fin(tot(x)/x.length):err(0);},
MIN:a=>{const x=U(a);return x.length?Math.min(...x):0;},
MAX:a=>{const x=U(a);return x.length?Math.max(...x):0;},
COUNT:a=>{let n=0;for(const x of a){if(x[0]===1){for(const v of R(x,got))if(typeof v==='number')n++;continue;}let v;try{v=ev(x)}catch(e){if(e[0]==='#')v=null;else throw e;}if(typeof v==='number')n++;else if(typeof v==='boolean'||typeof v==='string'&&NR.test(v))n++;}return n;},
IF:a=>B(ev(a[0]))?ev(a[1]):a.length===3?ev(a[2]):false,
VLOOKUP:a=>{const v=ev(a[0]);if(v===null)err(4);const q=a[1],c=A(a[2]),p=a.length===4?B(ev(a[3])):true;if(c>q[3]-q[1]+1)err(2);const k=K(v,R([1,q[1],q[2],q[1],q[4]],got),p?1:0);if(k<0)err(4);return get(q[1]+c-1,q[2]+k);},
INDEX:a=>{const q=a[0];let r=A(a[1]),c=1;if(a.length===3)c=A(a[2]);else if(q[2]===q[4]&&q[3]>q[1]){c=r;r=1;}if(r<1||c<1)err(1);if(r>q[4]-q[2]+1||c>q[3]-q[1]+1)err(2);return get(q[1]+c-1,q[2]+r-1);},
MATCH:a=>{const v=ev(a[0]);if(v===null)err(4);const q=a[1];let t=1;if(a.length===3)t=A(a[2]);const k=K(v,R(q,got),t);return k<0?err(4):k+1;},
CONCAT:a=>{let s='';for(const n of a){if(n[0]===1){for(const v of R(n,get))s+=T(v);}else s+=T(ev(n));}return s;},
LEFT:a=>T(ev(a[0])).slice(0,a.length===2?A(a[1]):1),
RIGHT:a=>{const t=T(ev(a[0]));const n=a.length===2?A(a[1]):1;return n===0?'':t.slice(-n);},
LEN:a=>T(ev(a[0])).length,
DATE:a=>{const y=A(a[0]),m=A(a[1]),d=A(a[2]);if(y<1900||y>9999)err(5);const s=(Date.UTC(y,m-1,d)-EP)/864e5;if(s<61||s>2958465)err(5);return s;},
YEAR:a=>Y(a,0),
MONTH:a=>Y(a,1),
DAY:a=>Y(a,2)};
function ev(n){
const k=n[0];
if(k===0)return n[1];
if(k===1)return n[1]===n[3]&&n[2]===n[4]?get(n[1],n[2]):err(1);
if(k===2){const f=F[n[1]];if(!f)err(3);return f(n[2]);}
if(k===3){const v=ev(n[2]);if(n[1]==='+')return v;const x=N(v);return x===0?0:-x;}
if(k===4)return N(ev(n[1]))/100;
if(k===5){
const w=n[1],a=ev(n[2]);
if(w==='&')return T(a)+T(ev(n[3]));
if('<=>'.includes(w[0])){const o=C(a,ev(n[3]));return w==='='?o===0:w==='<>'?o!==0:w==='<'?o<0:w==='>'?o>0:w==='<='?o<=0:o>=0;}
const x=N(a),y=N(ev(n[3]));
if(w==='+')return fin(x+y);
if(w==='-')return fin(x-y);
if(w==='*')return fin(x*y);
if(w==='/')return y===0?err(0):fin(x/y);
if(!x)y===0?err(5):y<0&&err(0);
const p=x**y;
return p!==p?err(5):fin(p);}
err(3);}
const fmt=v=>typeof v==='boolean'?(v?'TRUE':'FALSE'):typeof v==='string'?JSON.stringify(v):v===null?'0':String(v||0);
return ord.map(x=>{let v;try{v=fmt(get(x.c,x.r));}catch(e){v=e[0]==='#'?e:'#VALUE!';}return x.ref+'\t'+v+'\n';}).join('');}
for(const id of readdirSync(I).sort()){mkdirSync(O+'/'+id,{recursive:true});writeFileSync(O+'/'+id+'/values.txt',wb(readFileSync(I+'/'+id+'/workbook.txt','utf8')));}
