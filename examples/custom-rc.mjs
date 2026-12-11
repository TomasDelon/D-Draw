// A 5 V step is applied at t=0 to an initially uncharged capacitor.
// SI units: ohms, farads, seconds, volts.
import {Curve,Figure2D,MathLabel,Point,palette2D as ink} from '../components/planar.mjs';
import {arrow,plane,polyline} from '../engine/src/geometry.js';
import {line,rect} from '../engine/src/core.js';
import {parameter,numberTemplate} from '../interactive/definition.mjs';

const readout=numberTemplate(['U_C\\approx ','\\,\\mathrm{V}\\quad(','\\%)'],[{decimals:2},{integerDigits:2,decimals:1}]);

const R=1000,C=.001,U=5;
export const tau=R*C;
export const timeline={duration:5,tracks:{time:[0,5]}};
export function voltage(time){
  if(!Number.isFinite(time)||time<0)throw RangeError('Expected a nonnegative time');
  return -U*Math.expm1(-time/tau);
}

const id='rc-charging',title='Charging an RC circuit';
const description='Drag the point on the voltage curve. The capacitor reaches about 63.2 percent of the supply voltage after one time constant.';
export default {
  labelMode:'numeric',numericLabels:[readout.spec],
  id,title,description,props:{time:parameter('Time (s)',tau,0,5,.01)},
  build({time}){
    const volts=voltage(time),P=plane([239,221],46,28),tip=P([time,volts]);
    const scene=Figure2D({id,title,description,formula:'U_C(t)=U_0\\bigl(1-e^{-t/(RC)}\\bigr)'},marker=>[
      polyline([[50,145],[50,93],[91,93]]),rect(91,84,46,18),
      polyline([[137,93],[176,93],[176,146]]),
      polyline([[176,159],[176,218],[50,218],[50,160]]),
      line(32,145,68,145,{'stroke-width':2}),line(41,160,59,160,{'stroke-width':2}),
      MathLabel('+',30,135,15),MathLabel('-',30,175,15),MathLabel(U+'\\,\\mathrm{V}',92,158,16),
      MathLabel('R='+R/1000+'\\,\\mathrm{k}\\Omega',114,70,16),
      MathLabel('C='+C*1000+'\\,\\mathrm{mF}',114,248,16),
      ...[146,159].map(y=>line(151,y,201,y,{...ink.blue,'stroke-width':2+3*volts/U})),
      MathLabel('+',157,136,16,{opacity:volts/U}),MathLabel('-',157,180,16,{opacity:volts/U}),
      arrow(P([0,0]),P([5.55,0]),marker,ink.axis),arrow(P([0,0]),P([0,5.65]),marker,ink.axis),
      line(...P([0,U]),...P([5,U]),ink.dash),line(...P([tau,0]),...P([tau,U]),ink.faint),
      MathLabel('U_0',218,86,15),MathLabel('0',229,239,14),MathLabel('\\tau',P([tau,0])[0],239,16),
      MathLabel('t\\,(\\mathrm{s})',501,239,15),
      ...[2,3,4,5].flatMap(t=>[line(...P([t,0]),...P([t,-.1]),ink.axis),MathLabel(String(t),P([t,0])[0],238,13)]),
      Curve(voltage,[0,5],P,ink.blue),
      polyline([P([time,0]),tip,P([0,volts])],false,{...ink.orange,'stroke-width':1.5,'stroke-dasharray':'4 4'}),
      Point(tip,4,{fill:ink.orange.stroke,stroke:'none'}),
      MathLabel('\\tau=RC='+tau+'\\,\\mathrm{s}',114,284,17),
      MathLabel(readout(volts.toFixed(2),(100*volts/U).toFixed(1)),366,284,17)
    ]);
    scene.handles=[{parameter:'time',at:tip,fromPoint:([x])=>(x-239)/46}];
    return scene;
  }
};
