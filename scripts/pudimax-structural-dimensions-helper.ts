import * as THREE from 'three';
import type { FurnitureItem } from '$lib/models/types';
import { getCatalogItem } from '$lib/utils/furnitureCatalog';

export const STRUCTURAL_BEAM_IDS = new Set(['concrete_beam', 'sloof_beam', 'ring_beam']);

export function isPudimaxStructuralBeam(item: Pick<FurnitureItem, 'catalogId'>): boolean {
  return STRUCTURAL_BEAM_IDS.has(item.catalogId);
}

export function structuralBeamDimensions(item: FurnitureItem) {
  const catalog = getCatalogItem(item.catalogId);
  return {
    width: (item.width ?? catalog?.width ?? 0) * Math.abs(item.scale?.x ?? 1),
    length: (item.depth ?? catalog?.depth ?? 0) * Math.abs(item.scale?.y ?? 1),
    height: (item.height ?? catalog?.height ?? 0) * Math.abs(item.scale?.z ?? 1),
  };
}

function drawArrowLine(ctx: CanvasRenderingContext2D, a: {x:number;y:number}, b: {x:number;y:number}, label: string) {
  const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy);
  if (len < 2) return;
  const ux=dx/len, uy=dy/len, nx=-uy, ny=ux, head=5;
  ctx.save();
  ctx.strokeStyle='#b45309'; ctx.fillStyle='#fff7ed'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
  for (const p of [a,b]) {
    ctx.beginPath(); ctx.moveTo(p.x-ux*head+nx*head*.55,p.y-uy*head+ny*head*.55);
    ctx.lineTo(p.x,p.y); ctx.lineTo(p.x-ux*head-nx*head*.55,p.y-uy*head-ny*head*.55); ctx.stroke();
  }
  ctx.font='600 11px system-ui, sans-serif';
  const tw=ctx.measureText(label).width, bx=(a.x+b.x)/2, by=(a.y+b.y)/2;
  ctx.fillRect(bx-tw/2-5,by-9,tw+10,18);
  ctx.strokeStyle='#d6a46b'; ctx.lineWidth=.7; ctx.strokeRect(bx-tw/2-5,by-9,tw+10,18);
  ctx.fillStyle='#7c2d12'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(label,bx,by);
  ctx.restore();
}

export function drawPudimaxStructuralDimensions2D(
  ctx: CanvasRenderingContext2D,
  item: FurnitureItem,
  worldToScreen: (x:number,y:number)=>{x:number;y:number},
) {
  if (!isPudimaxStructuralBeam(item)) return;
  const {width,length,height}=structuralBeamDimensions(item);
  if (!(width>0 && length>0 && height>0)) return;
  const angle=item.rotation*Math.PI/180, ux={x:Math.cos(angle),y:Math.sin(angle)}, uy={x:-Math.sin(angle),y:Math.cos(angle)};
  const p=item.position, halfW=width/2, halfL=length/2, offset=20;
  const world=(u:number,v:number)=>({x:p.x+ux.x*u+uy.x*v,y:p.y+ux.y*u+uy.y*v});
  const a=world(-halfW,-halfL-offset), b=world(halfW,-halfL-offset);
  const c=world(halfW+offset,-halfL), d=world(halfW+offset,halfL);
  const wA=worldToScreen(a.x,a.y), wB=worldToScreen(b.x,b.y);
  const lA=worldToScreen(c.x,c.y), lB=worldToScreen(d.x,d.y);
  const center=worldToScreen(p.x,p.y);
  ctx.save();
  drawArrowLine(ctx,wA,wB,'L '+Math.round(width)+' cm');
  drawArrowLine(ctx,lA,lB,'P '+Math.round(length)+' cm');
  const tag='T '+Math.round(height)+' cm';
  ctx.font='600 11px system-ui, sans-serif';
  const tw=ctx.measureText(tag).width;
  ctx.fillStyle='rgba(255,247,237,.96)'; ctx.strokeStyle='#d6a46b'; ctx.lineWidth=.8;
  ctx.fillRect(center.x-tw/2-6,center.y-10,tw+12,20); ctx.strokeRect(center.x-tw/2-6,center.y-10,tw+12,20);
  ctx.fillStyle='#7c2d12'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(tag,center.x,center.y);
  ctx.restore();
}

function makeDimensionSprite(text: string): THREE.Sprite {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='rgba(255,247,237,.96)'; ctx.strokeStyle='#b45309'; ctx.lineWidth=6;
  ctx.beginPath(); ctx.roundRect(4,4,504,120,18); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#7c2d12'; ctx.font='bold 54px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text,256,64,480);
  const texture=new THREE.CanvasTexture(canvas); texture.needsUpdate=true;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false}));
  sprite.scale.set(58,14.5,1); sprite.renderOrder=1000;
  return sprite;
}

export function createPudimaxStructuralDimensionOverlay(item: FurnitureItem): THREE.Group | null {
  if (!isPudimaxStructuralBeam(item)) return null;
  const catalog=getCatalogItem(item.catalogId);
  // The overlay is a child of the already-scaled model, so use unscaled local dimensions here.
  const width=item.width ?? catalog?.width ?? 0;
  const length=item.depth ?? catalog?.depth ?? 0;
  const height=item.height ?? catalog?.height ?? 0;
  if (!(width>0 && length>0 && height>0)) return null;
  const group=new THREE.Group();
  group.name='PUDIMAX structural dimensions';
  group.userData.pudimaxStructuralDimensions=true;
  group.userData.furnitureId=item.id;
  const material=new THREE.LineBasicMaterial({color:0xb45309,depthTest:false,transparent:true,opacity:.98});
  const addLine=(points: THREE.Vector3[])=>{
    const geometry=new THREE.BufferGeometry().setFromPoints(points);
    const line=new THREE.Line(geometry,material); line.renderOrder=999; group.add(line);
  };
  const w=width/2, l=length/2, gap=12, y=height+gap, z=l+gap, tick=4;
  addLine([new THREE.Vector3(-w,y,z),new THREE.Vector3(w,y,z)]);
  addLine([new THREE.Vector3(w+gap,0,-l),new THREE.Vector3(w+gap,0,l)]);
  addLine([new THREE.Vector3(w+gap,0,z),new THREE.Vector3(w+gap,height,z)]);
  addLine([new THREE.Vector3(-w,y,z-tick),new THREE.Vector3(-w,y,z+tick),new THREE.Vector3(w,y,z+tick),new THREE.Vector3(w,y,z-tick)]);
  addLine([new THREE.Vector3(w+gap-tick,0,-l),new THREE.Vector3(w+gap+tick,0,-l),new THREE.Vector3(w+gap+tick,0,l),new THREE.Vector3(w+gap-tick,0,l)]);
  addLine([new THREE.Vector3(w+gap-tick,0,z),new THREE.Vector3(w+gap+tick,0,z),new THREE.Vector3(w+gap+tick,height,z),new THREE.Vector3(w+gap-tick,height,z)]);
  const widthLabel=makeDimensionSprite('L '+Math.round(width)+' cm'); widthLabel.position.set(0,y+5,z);
  const lengthLabel=makeDimensionSprite('P '+Math.round(length)+' cm'); lengthLabel.position.set(w+gap+7,height*.45,0);
  const heightLabel=makeDimensionSprite('T '+Math.round(height)+' cm'); heightLabel.position.set(w+gap+7,height/2,z);
  group.add(widthLabel,lengthLabel,heightLabel);
  group.visible=false;
  return group;
}
