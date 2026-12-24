(function(root){
'use strict';
function esc(v){return String(v==null?'':v).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
function build(grid){
 grid=grid||{};
 const nodes=Array.isArray(grid.nodes)?grid.nodes:[];
 const beams=Array.isArray(grid.beams)?grid.beams:[];
 const columns=nodes.map((p,i)=>({id:'KC-'+String(i+1).padStart(2,'0'),nodeId:p.id,x:p.x,y:p.y,role:'candidate-support-or-wall-junction',review:'requires-structural-engineer-review',verified:false}));
 const beamLines=beams.map((b,i)=>({id:'KB-'+String(i+1).padStart(2,'0'),from:b.from,to:b.to,axis:b.axis,spanM:b.spanM,role:'candidate-beam-axis',review:'requires-structural-engineer-review',verified:false}));
 const foundationPoints=columns.map(c=>({id:'KF-'+c.id,nodeId:c.nodeId,x:c.x,y:c.y,role:'foundation-investigation-point',foundationType:null,verified:false,review:'foundation-type-and-size-not-determined'}));
 const limitations=[
 'Daftar ini hanya mengubah grid geometri menjadi register kandidat untuk koordinasi gambar.',
 'Titik kandidat tidak otomatis berarti kolom wajib; insinyur harus menentukan sistem struktur dan jalur beban.',
 'Tidak ada ukuran kolom, balok, sloof, pondasi, mutu beton, diameter/jumlah tulangan, atau kedalaman pondasi yang ditetapkan.',
 'Pondasi harus ditentukan dari investigasi tanah, beban, kondisi tapak, dan desain geoteknik/struktur yang disahkan.'
 ];
 return {version:'0.1.0',status:nodes.length?'candidate-register-only':'no-grid',columns,beamLines,foundationPoints,summary:{candidateSupportPoints:columns.length,candidateBeamAxes:beamLines.length,foundationInvestigationPoints:foundationPoints.length},limitations};
}
function svg(register,grid,bounds){
 if(!register||!grid||!bounds||!grid.axes||!grid.axes.x.length||!grid.axes.y.length)return '';
 const w=Number(bounds.w)||1,h=Number(bounds.h)||1,pad=70,s=Math.min(620/w,430/h),W=w*s+pad*2,H=h*s+pad*2+50;
 const X=v=>pad+(v-Number(bounds.x||0))*s,Y=v=>pad+(v-Number(bounds.y||0))*s,out=[];
 out.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="#fff"/>');
 out.push('<text x="'+pad+'" y="24" font-size="15" font-weight="bold" fill="#24392d">TUKANGKIT · REGISTER ELEMEN STRUKTUR KANDIDAT</text>');
 out.push('<rect x="'+pad+'" y="'+pad+'" width="'+(w*s)+'" height="'+(h*s)+'" fill="#faf9f5" stroke="#263d30" stroke-width="3"/>');
 grid.beams.forEach(b=>{const a=grid.nodes.find(n=>n.id===b.from),z=grid.nodes.find(n=>n.id===b.to);if(a&&z)out.push('<path d="M '+X(a.x)+' '+Y(a.y)+' L '+X(z.x)+' '+Y(z.y)+'" stroke="#3976a5" stroke-width="3" stroke-dasharray="7 4"/>');});
 register.columns.forEach((c,i)=>{out.push('<circle cx="'+X(c.x)+'" cy="'+Y(c.y)+'" r="6" fill="#fff" stroke="#bd7629" stroke-width="3"/>');out.push('<text x="'+(X(c.x)+8)+'" y="'+(Y(c.y)-8)+'" font-size="9" fill="#76501f">'+c.id+'</text>');});
 out.push('<text x="'+pad+'" y="'+(H-28)+'" font-size="10" fill="#765c36">Simbol menunjukkan titik koordinasi kandidat, bukan kolom atau pondasi final.</text>');
 out.push('<text x="'+pad+'" y="'+(H-12)+'" font-size="9" fill="#65736a">Semua dimensi dan detail struktur wajib dihitung serta disahkan tenaga ahli.</text></svg>');
 return out.join('');
}
const api={version:'0.1.0',build,svg};
if(root)root.TukangKitStructuralElements=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
