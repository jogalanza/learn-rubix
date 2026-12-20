const E=require('./engine.js'),fs=require('fs');
function svg(scale,pad){ // scale <1 keeps the cube inside the maskable safe zone
  const body=E.renderCube(E.solved(),{yaw:-0.62,pitch:0.5,focal:560});
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-256 -256 512 512"><rect x="-256" y="-256" width="512" height="512" rx="${pad?0:110}" fill="#0f172a"/><g transform="translate(0 6) scale(${scale})">${body}</g></svg>`;
}
fs.writeFileSync('icons/icon.svg',svg(1.02,false));
fs.writeFileSync('icons/icon-maskable.svg',svg(0.8,true));
