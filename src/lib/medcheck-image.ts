// Browser-only image preprocessing. No network requests or permanent storage.
export type Crop={x:number;y:number;w:number;h:number};
export const FULL:Crop={x:0,y:0,w:1,h:1};
export function cropPixels(w:number,h:number,c:Crop){
 const x=Math.max(0,Math.min(w-1,Math.round(c.x*w))),y=Math.max(0,Math.min(h-1,Math.round(c.y*h)));
 return {x,y,w:Math.max(1,Math.min(w-x,Math.round(c.w*w))),h:Math.max(1,Math.min(h-y,Math.round(c.h*h)))};
}
export function enhancePixels(data:Uint8ClampedArray){
 // Percentile contrast stretch reduces influence of isolated highlights.
 const histogram=new Uint32Array(256);
 for(let i=0;i<data.length;i+=4){const v=Math.round(.299*data[i]+.587*data[i+1]+.114*data[i+2]);histogram[v]++}
 const count=data.length/4;let lo=0,hi=255,n=0;
 for(;lo<255;lo++){n+=histogram[lo];if(n>=count*.02)break}
 n=0;for(;hi>0;hi--){n+=histogram[hi];if(n>=count*.02)break}
 if(hi-lo<12)return;
 for(let i=0;i<data.length;i+=4){const v=Math.max(0,Math.min(255,(.299*data[i]+.587*data[i+1]+.114*data[i+2]-lo)*255/(hi-lo)));data[i]=data[i+1]=data[i+2]=v}
}
export async function imageVariant(img:HTMLImageElement,crop:Crop,enhance:boolean,rotation=0):Promise<File>{
 const p=cropPixels(img.naturalWidth,img.naturalHeight,crop);
 const scale=Math.min(2,1600/Math.max(p.w,p.h));
 const w=Math.max(1,Math.round(p.w*scale)),h=Math.max(1,Math.round(p.h*scale));
 const pad=20,canvas=document.createElement("canvas");
 canvas.width=(rotation%180?h:w)+pad*2;canvas.height=(rotation%180?w:h)+pad*2;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");
 ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(rotation*Math.PI/180);
 ctx.drawImage(img,p.x,p.y,p.w,p.h,-w/2,-h/2,w,h);
 if(enhance){const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);enhancePixels(pixels.data);ctx.putImageData(pixels,0,0)}
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image conversion failed")),"image/png"));
 return new File([blob],"barcode-crop.png",{type:"image/png"});
}

export function scanRegions():Crop[]{
 const out:Crop[]=[FULL,{x:.15,y:.15,w:.7,h:.7}];
 for(const y of [0,.36])for(const x of [0,.36])out.push({x,y,w:.64,h:.64});
 return out;
}
