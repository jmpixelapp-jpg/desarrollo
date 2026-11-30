import test from 'node:test';
import assert from 'node:assert/strict';
import { Sha256 } from '../dist/sha256.js';
import {
  buildLocalPdfRasterizationPlan, mapPdfPointToRaster, mapPdfRectToRaster,
  rasterizePdfPagesLocally, MAX_LOCAL_PDF_RASTER_PAGES,
  DEFAULT_LOCAL_PDF_RASTER_DPI, DEFAULT_LOCAL_PDF_RASTER_MAX_WORKING_BYTES
} from '../dist/local-pdf-rasterizer.js';

const enc = s => new TextEncoder().encode(s);
const pdfBytes = enc('%PDF-1.7\n% local raster test\n');
const pdfHash = new Sha256().update(pdfBytes).digestHex();
const pdfBytesOriginal = pdfBytes.slice();
const box = (xMin=0, yMin=0, xMax=2, yMax=2) => ({ xMin, yMin, xMax, yMax });
const page = (pageNumber, rotation=0, cropBox=box()) => ({ pageNumber, rotation, cropBox });

function concat(parts) {
  const output = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}
function be32(n) { return Uint8Array.of(n>>>24&255,n>>>16&255,n>>>8&255,n&255); }
function le16(n) { return Uint8Array.of(n&255,n>>>8&255); }
function crc32(bytes) {
  let crc=0xffffffff;
  for(const byte of bytes) {
    crc ^= byte;
    for(let i=0;i<8;i++) crc=(crc&1)?(0xedb88320^(crc>>>1)):(crc>>>1);
  }
  return (crc^0xffffffff)>>>0;
}
function pngChunk(type,data) {
  const body=concat([enc(type),data]);
  return concat([be32(data.length),body,be32(crc32(body))]);
}
function zlibStored(raw) {
  let a=1,b=0;
  for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}
  const adler=((b<<16)|a)>>>0;
  return concat([Uint8Array.of(0x78,0x01,0x01),le16(raw.length),le16((~raw.length)&65535),raw,be32(adler)]);
}
function pngWithZlib(width,height,zlib,{bitDepth=8,colorType=6,interlace=0,splitAt=0,palette}={}) {
  const ihdr=concat([be32(width),be32(height),Uint8Array.of(bitDepth,colorType,0,0,interlace)]);
  const chunks=[Uint8Array.of(137,80,78,71,13,10,26,10),pngChunk('IHDR',ihdr)];
  if(palette) chunks.push(pngChunk('PLTE',palette));
  const idatParts=splitAt>0&&splitAt<zlib.length?[zlib.subarray(0,splitAt),zlib.subarray(splitAt)]:[zlib];
  for(const part of idatParts) chunks.push(pngChunk('IDAT',part));
  chunks.push(pngChunk('IEND',new Uint8Array()));
  return concat(chunks);
}
function pngWithRaw(width,height,raw,options={}) {
  return pngWithZlib(width,height,zlibStored(raw),options);
}
function png(width,height) {
  return pngWithRaw(width,height,new Uint8Array(height*(1+width*4)));
}
function adam7Raw(width,height,channels,bitDepth) {
  const passes=[[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]];
  let length=0;
  for(const [sx,sy,dx,dy] of passes) {
    const passWidth=width>sx?Math.ceil((width-sx)/dx):0;
    const passHeight=height>sy?Math.ceil((height-sy)/dy):0;
    if(passWidth&&passHeight) length+=(1+Math.ceil(passWidth*channels*bitDepth/8))*passHeight;
  }
  return new Uint8Array(length);
}
function planInput(overrides={}) {
  return {
    projectId:'p-raster',documentId:'d-raster',revision:4,
    sourcePdf:{fileName:'scan.pdf',byteLength:pdfBytes.length,sha256:pdfHash},
    pages:[page(1)],
    budgets:{dpi:36,maxPagePixels:100,maxTotalPixels:100,maxPageBytes:4096,maxTotalBytes:8192,maxWorkingBytes:1_000_000},
    ...overrides
  };
}
function runInput(overrides={}) {
  return {
    ...planInput(),
    sourcePdf:{fileName:'scan.pdf',byteLength:pdfBytes.length,sha256:pdfHash,bytes:pdfBytes},
    renderer:{
      id:'local-test-renderer',version:'1.0.0',execution:'local',
      async openDocument() {
        return {async renderPage({page}){return png(page.widthPixels,page.heightPixels);},async close(){}};
      }
    },
    async consumeRasterPage(){},
    ...overrides
  };
}
function rendererForPng(image) {
  return {id:'png-fixture-renderer',version:'1.0.0',execution:'local',
    async openDocument(){return {async renderPage(){return image;},async close(){}};}};
}

test('planifica dimensiones, DPI, memoria, procedencia y salida inmutable',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput());
  assert.equal(r.status,'complete');
  assert.deepEqual([r.plan.pages[0].widthPixels,r.plan.pages[0].heightPixels],[1,1]);
  assert.equal(r.plan.pages[0].pixelCount,1);
  assert.ok(r.plan.pages[0].estimatedPeakWorkingBytes<=r.plan.budgets.maxWorkingBytes);
  assert.equal(Object.isFrozen(r.plan.pages[0].pdfToRaster),true);
});
test('usa valores predeterminados de 300 DPI y memoria explícita',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput({budgets:undefined}));
  assert.equal(r.status,'complete');
  assert.equal(r.plan.budgets.dpi,DEFAULT_LOCAL_PDF_RASTER_DPI);
  assert.equal(r.plan.budgets.maxWorkingBytes,DEFAULT_LOCAL_PDF_RASTER_MAX_WORKING_BYTES);
});
test('aplica la rotación de página a dimensiones de raster en los cuatro ángulos',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput({pages:[0,90,180,270].map((v,i)=>page(i+1,v,box(0,0,2,4)))}));
  assert.equal(r.status,'complete');
  assert.deepEqual(r.plan.pages.map(p=>[p.widthPixels,p.heightPixels]),[[1,2],[2,1],[1,2],[2,1]]);
});
test('incluye /UserUnit en la escala del raster',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput({pages:[{...page(1),userUnit:2}]}));
  assert.equal(r.status,'complete');
  assert.deepEqual([r.plan.pages[0].widthPixels,r.plan.pages[0].heightPixels],[2,2]);
  assert.equal(r.plan.pages[0].widthPoints,4);
});
test('mapea puntos PDF a píxeles con origen superior izquierdo',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput({pages:[page(1,0,box(10,20,12,22))]}));
  assert.equal(r.status,'complete');
  assert.deepEqual(mapPdfPointToRaster(r.plan.pages[0],{x:10,y:22}),{x:0,y:0});
  assert.deepEqual(mapPdfPointToRaster(r.plan.pages[0],{x:12,y:20}),{x:1,y:1});
});
test('mapea cajas y rotación 90 sin aproximar ni alterar coordenadas de entrada',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput({pages:[page(1,90,box(0,0,2,4))]}));
  assert.equal(r.status,'complete');
  assert.deepEqual(mapPdfRectToRaster(r.plan.pages[0],{xMin:0,yMin:0,xMax:2,yMax:4}),{x:0,y:0,width:2,height:1});
  assert.deepEqual(mapPdfPointToRaster(r.plan.pages[0],{x:2,y:0}),{x:0,y:1});
});
test('mapea correctamente la esquina superior izquierda tras 180 y 270 grados',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput({pages:[page(1,180,box(0,0,2,4)),page(2,270,box(0,0,2,4))]}));
  assert.equal(r.status,'complete');
  assert.deepEqual(mapPdfPointToRaster(r.plan.pages[0],{x:2,y:0}),{x:0,y:0});
  assert.deepEqual(mapPdfPointToRaster(r.plan.pages[1],{x:2,y:4}),{x:0,y:0});
});
test('rechaza identidad, archivo, firma y hash declarados inválidos',()=>{
  assert.equal(buildLocalPdfRasterizationPlan(planInput({projectId:''})).error.code,'invalid-pdf-raster-identity');
  assert.equal(buildLocalPdfRasterizationPlan(planInput({sourcePdf:{fileName:'x.pdf',byteLength:7,sha256:pdfHash}})).error.code,'invalid-pdf-raster-source');
});
test('rechaza páginas vacías, excesivas, con huecos o sin orden explícito',()=>{
  assert.equal(buildLocalPdfRasterizationPlan(planInput({pages:[]})).error.code,'invalid-pdf-raster-pages');
  assert.equal(MAX_LOCAL_PDF_RASTER_PAGES,20_000);
  assert.equal(buildLocalPdfRasterizationPlan(planInput({pages:[page(2)]})).error.code,'invalid-pdf-raster-page');
  assert.equal(buildLocalPdfRasterizationPlan(planInput({pages:[page(1),page(3)]})).error.code,'invalid-pdf-raster-page');
});
test('rechaza CropBox degenerado, coordenadas excesivas, rotación y UserUnit inválidos',()=>{
  assert.equal(buildLocalPdfRasterizationPlan(planInput({pages:[page(1,0,box(1,0,1,2))]})).error.code,'invalid-pdf-raster-crop-box');
  assert.equal(buildLocalPdfRasterizationPlan(planInput({pages:[page(1,0,box(0,0,2,1e9))]})).error.code,'invalid-pdf-raster-crop-box');
  assert.equal(buildLocalPdfRasterizationPlan(planInput({pages:[{...page(1),rotation:45}]})).error.code,'invalid-pdf-raster-page');
  assert.equal(buildLocalPdfRasterizationPlan(planInput({pages:[{...page(1),userUnit:0}]})).error.code,'invalid-pdf-raster-page');
});
test('rechaza presupuestos de DPI, píxeles, bytes o memoria inválidos',()=>{
  for(const budgets of [{dpi:2},{maxPagePixels:0},{maxPageBytes:1},{maxWorkingBytes:3}]) {
    assert.equal(buildLocalPdfRasterizationPlan(planInput({budgets})).error.code,'invalid-pdf-raster-budgets');
  }
});
test('rechaza exceso de píxeles por página y en el total',()=>{
  assert.equal(buildLocalPdfRasterizationPlan(planInput({
    pages:[page(1,0,box(0,0,100,100))],
    budgets:{dpi:72,maxPagePixels:100,maxTotalPixels:100,maxWorkingBytes:256_000_000}
  })).error.code,'pdf-raster-page-budget-exceeded');
  assert.equal(buildLocalPdfRasterizationPlan(planInput({
    pages:[page(1),page(2),page(3)],
    budgets:{dpi:36,maxPagePixels:10,maxTotalPixels:2,maxWorkingBytes:256_000_000}
  })).error.code,'pdf-raster-total-pixel-budget-exceeded');
});
test('rechaza memoria pico estimada antes de abrir el renderer',()=>{
  const r=buildLocalPdfRasterizationPlan(planInput({
    budgets:{dpi:36,maxPagePixels:100,maxTotalPixels:100,maxPageBytes:4096,maxTotalBytes:8192,maxWorkingBytes:100}
  }));
  assert.equal(r.error.code,'pdf-raster-page-budget-exceeded');
});
test('verifica el SHA-256 del PDF real antes de abrir renderer',async()=>{
  let opened=false;
  const altered=pdfBytes.slice();altered[8]^=1;
  const r=await rasterizePdfPagesLocally(runInput({
    sourcePdf:{fileName:'scan.pdf',byteLength:altered.length,sha256:pdfHash,bytes:altered},
    renderer:{id:'r',version:'1',execution:'local',async openDocument(){opened=true;throw Error('unexpected');}}
  }));
  assert.equal(r.status,'rejected');assert.equal(r.error.code,'pdf-raster-source-hash-mismatch');assert.equal(opened,false);
});
test('rechaza la firma PDF antes de invocar al backend',async()=>{
  let opened=false;const bad=enc('NOTPDF---');
  const r=await rasterizePdfPagesLocally(runInput({
    sourcePdf:{fileName:'scan.pdf',byteLength:bad.length,sha256:new Sha256().update(bad).digestHex(),bytes:bad},
    renderer:{id:'r',version:'1',execution:'local',async openDocument(){opened=true;throw Error('unexpected');}}
  }));
  assert.equal(r.status,'rejected');assert.equal(r.error.code,'invalid-pdf-raster-source-bytes');assert.equal(opened,false);
});
test('renderiza secuencialmente, valida PNG y entrega únicamente metadatos en el reporte',async()=>{
  const order=[];let active=0;let maxActive=0;let closed=0;
  const r=await rasterizePdfPagesLocally(runInput({
    pages:[page(1),page(2),page(3)],
    renderer:{id:'r',version:'2',execution:'local',async openDocument({pdfBytes}) {
      assert.notEqual(pdfBytes,pdfBytesOriginal);
      return {
        async renderPage({page}){active++;maxActive=Math.max(maxActive,active);order.push('r'+page.pageNumber);const data=png(page.widthPixels,page.heightPixels);active--;return data;},
        async close(){closed++;}
      };
    }},
    async consumeRasterPage({artifact,bytes}) {
      order.push('c'+artifact.pageNumber);
      assert.equal(artifact.sha256,new Sha256().update(bytes).digestHex());
      await Promise.resolve();
    }
  }));
  assert.equal(r.status,'complete');
  assert.deepEqual(order,['r1','c1','r2','c2','r3','c3']);
  assert.equal(maxActive,1);assert.equal(closed,1);
  assert.equal(r.result.coverage.renderedPages,3);
  assert.equal('bytes' in r.result.pages[0],false);
});
test('rechaza renderer remoto y sesión inválida',async()=>{
  const remote=await rasterizePdfPagesLocally(runInput({renderer:{id:'r',version:'1',execution:'remote',async openDocument(){throw Error('x');}}}));
  assert.equal(remote.status,'rejected');assert.equal(remote.error.code,'invalid-local-pdf-raster-renderer');
  const invalid=await rasterizePdfPagesLocally(runInput({renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {};}}}));
  assert.equal(invalid.status,'rejected');assert.equal(invalid.error.code,'invalid-pdf-raster-session');
});
test('rechaza PNG sin estructura válida, CRC erróneo o dimensiones discordantes',async()=>{
  const badText=await rasterizePdfPagesLocally(runInput({renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {async renderPage(){return enc('not png');},async close(){}};}}}));
  assert.equal(badText.result.pages[0].error.code,'invalid-png-output');
  const corrupt=png(1,1);corrupt[corrupt.length-5]^=1;
  const badCrc=await rasterizePdfPagesLocally(runInput({renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {async renderPage(){return corrupt;},async close(){}};}}}));
  assert.equal(badCrc.result.pages[0].error.code,'invalid-png-output');
  const wrongSize=await rasterizePdfPagesLocally(runInput({renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {async renderPage(){return png(2,2);},async close(){}};}}}));
  assert.equal(wrongSize.result.pages[0].error.code,'png-dimensions-mismatch');
});
test('descomprime IDAT repartido entre chunks y acepta filtros PNG válidos',async()=>{
  const image=pngWithRaw(1,1,Uint8Array.of(4,0,0,0,0),{splitAt:4});
  const result=await rasterizePdfPagesLocally(runInput({renderer:rendererForPng(image)}));
  assert.equal(result.status,'complete');
  assert.equal(result.result.pages[0].status,'rendered');
});

test('rechaza DEFLATE/Adler dañados, scanlines truncadas o excedentes y filtros fuera de rango',async()=>{
  const damaged=zlibStored(new Uint8Array(5));
  damaged[damaged.length-1]^=1;
  const images=[
    pngWithZlib(1,1,damaged),
    pngWithRaw(1,1,Uint8Array.of(0,0,0,0)),
    pngWithRaw(1,1,Uint8Array.of(0,0,0,0,0,0)),
    pngWithRaw(1,1,Uint8Array.of(5,0,0,0,0))
  ];
  for(const image of images) {
    const result=await rasterizePdfPagesLocally(runInput({renderer:rendererForPng(image)}));
    assert.equal(result.status,'partial');
    assert.equal(result.result.pages[0].error.code,'invalid-png-image-data');
    assert.equal(result.result.coverage.renderedPages,0);
  }
});

test('valida scanlines Adam7 y tamaños empaquetados por color y profundidad',async()=>{
  const interlaced=pngWithRaw(9,9,adam7Raw(9,9,4,8),{interlace:1,splitAt:13});
  const adam7Result=await rasterizePdfPagesLocally(runInput({
    pages:[page(1,0,box(0,0,18,18))],
    renderer:rendererForPng(interlaced)
  }));
  assert.equal(adam7Result.status,'complete');

  const gray1=pngWithRaw(5,1,Uint8Array.of(0,0),{bitDepth:1,colorType:0});
  const grayResult=await rasterizePdfPagesLocally(runInput({
    pages:[page(1,0,box(0,0,10,2))],
    renderer:rendererForPng(gray1)
  }));
  assert.equal(grayResult.status,'complete');

  const rgb16=pngWithRaw(1,1,new Uint8Array(7),{bitDepth:16,colorType:2});
  const rgbResult=await rasterizePdfPagesLocally(runInput({renderer:rendererForPng(rgb16)}));
  assert.equal(rgbResult.status,'complete');

  const indexed1=pngWithRaw(1,1,Uint8Array.of(0,0),{
    bitDepth:1,colorType:3,palette:Uint8Array.of(255,0,0)
  });
  const indexedResult=await rasterizePdfPagesLocally(runInput({renderer:rendererForPng(indexed1)}));
  assert.equal(indexedResult.status,'complete');
});

test('rechaza exceso de bytes PNG por página y globalmente',async()=>{
  const image=png(1,1);
  const one=await rasterizePdfPagesLocally(runInput({
    budgets:{dpi:36,maxPagePixels:10,maxTotalPixels:10,maxPageBytes:64,maxTotalBytes:8192,maxWorkingBytes:1_000_000},
    renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {async renderPage(){return image;},async close(){}};}}
  }));
  assert.equal(one.result.pages[0].error.code,'rendered-page-budget-exceeded');
  const total=await rasterizePdfPagesLocally(runInput({
    pages:[page(1),page(2)],
    budgets:{dpi:36,maxPagePixels:10,maxTotalPixels:10,maxPageBytes:4096,maxTotalBytes:image.length+1,maxWorkingBytes:1_000_000},
    renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {async renderPage(){return image;},async close(){}};}}
  }));
  assert.equal(total.result.pages[0].status,'rendered');
  assert.equal(total.result.pages[1].error.code,'rendered-page-budget-exceeded');
});
test('continúa tras una página fallida y refleja partial con cobertura correcta',async()=>{
  const r=await rasterizePdfPagesLocally(runInput({
    pages:[page(1),page(2),page(3)],
    renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {
      async renderPage({page}){if(page.pageNumber===2)throw Error('failed page');return png(page.widthPixels,page.heightPixels);},
      async close(){}
    };}}
  }));
  assert.equal(r.status,'partial');
  assert.deepEqual(r.result.pages.map(p=>p.status),['rendered','failed','rendered']);
  assert.equal(r.result.coverage.failedPages,1);
});
test('cancela antes de abrir y registra todas las páginas sin fingir procesamiento',async()=>{
  const controller=new AbortController();controller.abort();let opened=false;
  const r=await rasterizePdfPagesLocally(runInput({
    pages:[page(1),page(2)],signal:controller.signal,
    renderer:{id:'r',version:'1',execution:'local',async openDocument(){opened=true;return {async renderPage(){return png(1,1);},async close(){}};}}
  }));
  assert.equal(r.status,'cancelled');assert.equal(opened,false);assert.equal(r.result.coverage.cancelledPages,2);
});
test('cancela en el límite entre páginas después de entregar la primera',async()=>{
  const controller=new AbortController();
  const r=await rasterizePdfPagesLocally(runInput({
    pages:[page(1),page(2),page(3)],signal:controller.signal,
    async consumeRasterPage({artifact}){if(artifact.pageNumber===1)controller.abort();}
  }));
  assert.equal(r.status,'cancelled');
  assert.deepEqual(r.result.pages.map(p=>p.status),['rendered','cancelled','cancelled']);
  assert.equal(r.result.coverage.renderedPages,1);assert.equal(r.result.coverage.cancelledPages,2);
});
test('detecta modificación del PNG por el consumidor',async()=>{
  const r=await rasterizePdfPagesLocally(runInput({async consumeRasterPage({bytes}){bytes[bytes.length-5]^=1;}}));
  assert.equal(r.status,'partial');assert.equal(r.result.pages[0].error.code,'raster-consumer-mutated-png');
});
test('entrega al renderer una copia y detecta cambios de bytes PDF en la apertura',async()=>{
  const r=await rasterizePdfPagesLocally(runInput({
    renderer:{id:'r',version:'1',execution:'local',async openDocument({pdfBytes:copy}) {
      copy[10]^=1;
      return {async renderPage(){return png(1,1);},async close(){}};
    }}
  }));
  assert.equal(r.status,'rejected');assert.equal(r.error.code,'renderer-mutated-pdf');
  assert.deepEqual(pdfBytes,pdfBytesOriginal);
});
test('detecta una mutación de la copia PDF que ocurra durante el render posterior',async()=>{
  const r=await rasterizePdfPagesLocally(runInput({
    pages:[page(1),page(2)],
    renderer:{id:'r',version:'1',execution:'local',async openDocument({pdfBytes:copy}) {
      return {
        async renderPage({page}){if(page.pageNumber===1)copy[10]^=1;return png(page.widthPixels,page.heightPixels);},
        async close(){}
      };
    }}
  }));
  assert.equal(r.status,'partial');
  assert.equal(r.result.pages[0].error.code,'renderer-mutated-pdf');
  assert.equal(r.result.coverage.failedPages,2);
});
test('errores de onProgress quedan como advertencia sin interrumpir render',async()=>{
  const r=await rasterizePdfPagesLocally(runInput({async onProgress(){throw Error('callback');}}));
  assert.equal(r.status,'complete');assert.match(r.result.warnings.join(' '),/onProgress/u);
});
test('libera la sesión aun cuando el backend de renderizado falla',async()=>{
  let closed=false;
  const r=await rasterizePdfPagesLocally(runInput({
    renderer:{id:'r',version:'1',execution:'local',async openDocument(){return {async renderPage(){throw Error('crash');},async close(){closed=true;}};}}
  }));
  assert.equal(r.status,'partial');assert.equal(closed,true);
});
test('devuelve reporte JSON estable, inmutable y sin conservar buffers PNG',async()=>{
  const r=await rasterizePdfPagesLocally(runInput());
  assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(JSON.stringify(r))));
  assert.equal(Object.isFrozen(r.result),true);
  assert.equal(Object.isFrozen(r.result.pages),true);
  assert.equal(Object.isFrozen(r.result.pages[0].artifact.pdfToRaster),true);
  assert.equal('bytes' in r.result.pages[0],false);
});
