import {mountSvg} from './player.mjs';

export function boot(provider) {
  const root=document.documentElement;
  try {
    const config=JSON.parse(root.querySelector('#md-config').textContent);
    mountSvg(root,config,provider);
  } catch(error) {
    root.setAttribute('data-md-error',String(error.message||error));
    console.error('Math Diagrams interactive SVG:',error);
  }
}
