// The two signed regions share the same linear function and exact integral.
import {Plot2D,palette2D as ink} from '../components/planar.mjs';
import {parameter,numberTemplate} from '../interactive/definition.mjs';

const exact=numberTemplate(['\\int_{a}^{b}x\\,dx=',''],[{decimals:3,signed:true}]);
const approx=numberTemplate(['\\int_{a}^{b}x\\,dx\\approx',''],[{decimals:3,signed:true}]);

export const integral=(a,b)=>(b*b-a*a)/2;
export default {
  labelMode:'numeric',numericLabels:[exact.spec,approx.spec],
  id:'signed-integral-custom',title:'Signed integral',
  description:'Drag either bound to compare the negative and positive contributions to the integral.',
  props:{a:parameter('Lower bound',-1.5,-2.5,-.25,.05),b:parameter('Upper bound',2,.25,2.5,.05)},
  build({a,b}){
    let handles;
    const scene=Plot2D({id:'signed-integral-custom',x:[-3,3],y:[-3,3],
      formula:(Math.abs(Number(integral(a,b).toFixed(3))-integral(a,b))<1e-12?exact:approx)(integral(a,b).toFixed(3))},g=>{
      handles=[{parameter:'a',at:g.p([a,0]),fromPoint:p=>g.unproject(p)[0]},
        {parameter:'b',at:g.p([b,0]),fromPoint:p=>g.unproject(p)[0]}];
      return [g.area(x=>x,[a,0],{fill:'#cd9256','fill-opacity':.32,stroke:'none'}),
        g.area(x=>x,[0,b]),g.curve(x=>x),g.guide([a,0],[a,a]),g.guide([b,0],[b,b]),
        g.label('a',[a,0],{dx:-10,dy:-12}),g.label('b',[b,0],{dx:10,dy:18}),
        ...(a<=-1?[g.label('-',[a*.6,a*.25],{dx:0,dy:0})]:[]),
        ...(b>=1?[g.label('+',[b*.6,b*.25],{dx:0,dy:0})]:[])];
    });
    return {...scene,handles};
  }
};
