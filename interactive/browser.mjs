import {mountSvg} from './player.mjs';
const root=document.documentElement;
try {mountSvg(root,JSON.parse(root.querySelector('#md-config').textContent))}
catch(error){root.setAttribute('data-md-error',String(error.message||error));console.error('Math Diagrams interactive SVG:',error)}
