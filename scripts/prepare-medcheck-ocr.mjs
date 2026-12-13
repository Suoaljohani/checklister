import {mkdir,copyFile,readdir} from "node:fs/promises";
const dir="public/medcheck-ocr";
await mkdir(dir+"/core",{recursive:true});
await copyFile("node_modules/tesseract.js/dist/worker.min.js",dir+"/worker.min.js");
for(const name of await readdir("node_modules/tesseract.js-core")){
 if(/^tesseract-core.*\.wasm(?:\.js)?$/.test(name))await copyFile("node_modules/tesseract.js-core/"+name,dir+"/core/"+name);
}
