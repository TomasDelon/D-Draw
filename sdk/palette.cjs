// Shared between the portable browser compiler and profile validation.
// No Node crypto or document globals are needed to resolve a color.
'use strict'
const tokens = ['primary','secondary','tertiary','quaternary','warning','ink','paper','muted','grid'];
const palette = (a,b,c,d,e,f,g,h,i) => Object.fromEntries(tokens.map((k,j)=>[k,[a,b,c,d,e,f,g,h,i][j]]));
const defaults = {
    light:palette('#346ea5','#1c7969','#bd7431','#7959a1','#b34f42','#223238','#fcfcfc','#647478','#d9e2e1'),
    dark:palette('#82b7e5','#73c6af','#e4ae72','#b8a0e3','#e78d80','#e3e9e7','#101010','#a2b3b4','#344247')
  };
module.exports={tokens,defaults};
