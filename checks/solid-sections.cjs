// Editable numeric examples for the retired speed GC12 and GC17 criteria.
const {boxPlaneSection,cylinderHorizontalSection}=require('../sdk/solid-sections.cjs');
const radius=3, bottom=0, top=4, h=4; // GC12: edit radius and height
const disk=cylinderHorizontalSection(radius,bottom,top,h);
const box=[[0,0,0],[2,2,3]], offset=3.5; // GC17: edit upper z bound and offset
const polygon=boxPlaneSection(box,[1,1,1,offset]);
console.log({disk,polygon});
