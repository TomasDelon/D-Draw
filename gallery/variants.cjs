'use strict'
// Separate concepts that happen to have the same name. An alternate
// presentation keeps its permalink and editable source under the main study.
const studies={
 'world-gear-pair':'Gear ratio and angular velocity',
 'world-resonance':'Resonance of a forced oscillator',
 'discipline-47':'Charge distribution in ozone',
 'world-standing-wave':'Standing wave on a string',
 'studio-wave-surface':'Standing wave surface',
 'world-cauchy':'Bounding the diameter of a sequence tail',
 'M02-B':'Comparing two terms beyond a Cauchy threshold',
 'scene-salts':'Flame test',
 'scene-caustic':'Reflection caustic',
 'scene-membrane':'Vibrating membrane',
 'scene-drop':'Drop formation',
 'scene-lorenz':'Lorenz attractor',
 'scene-disk':'Triangle angles in the Poincaré disk',
 'discipline-41':'Geodesics of the Poincaré disk',
 'machine-03':'Epsilon closure of a set of initial states',
 'epsilon-closure':'Epsilon closure through a cycle',
 'triangle-altitude':'Altitude beyond the opposite side',
 'studio-altitude':'Foot of an altitude inside the base',
 'studio-oblique-sphere':'Recover a cutting plane from a circle',
 'rolling-contact':'Cycloid traced by a rolling wheel',
 'discipline-5':'Instantaneous contact of a rolling wheel',
 'studio-light':'Mirror reflection by point symmetry',
 'discipline-51':'Fused rings in three linked views',
 'secant-limit':'Limiting slope of sine at the origin',
 'example-lessons150-secant-limit':'Limiting slope of a parabola at one',
 'M18-C':'Euler approximation to exponential decay',
 'example--euler':'Euler line of a triangle',
 'discipline-12':'A ray beyond the critical angle',
 'lab-critical-angle':'Reflected power near the critical angle',
 'discipline-45':'Identifying opposite edges to form a torus',
 'studio-torus':'Meridian and parallel on a torus',
 'studio-chord-slope':'Moving a symmetric chord along a parabola',
 'studio-symmetric':'Shrinking a symmetric chord on sine'
}
const alternatives={
 'studio-varignon':['varignon-s-parallelogram','Varignon construction with only the movable vertex named'],
 'studio-chord':['bisecting-a-chord','Chord bisection without a midpoint label'],
 'studio-shear':['area-preserving-shear','Shear with only the moving pair named'],
 'studio-case-12':['pythagorean-squares','Pythagorean squares from explicit vertices'],
 'studio-secant-contact':['from-a-chord-to-tangency','Secant contact with only the intersections named'],
 'studio-flatten':['rank-one-map','Rank one trace without point labels'],
 'studio-saddle-surface':['saddle','Saddle without section guides'],
 'studio-catenoid':['catenoid','Catenoid without radius construction'],
 'studio-helix-3d':['circular-helix','Circular helix without pitch guides'],
 'studio-viviani':['viviani-s-curve','Viviani curve without the supporting sphere'],
 'studio-case-35':['oblique-sphere-section','Static oblique section with radius'],
 'studio-case-41':['spatial-projection','Static projection onto a plane'],
 'studio-case-47':['tilted-cutting-plane','Tilted cut without center guides'],
 'studio-ring-section':['two-circles-in-a-torus','Torus section without symbols'],
 'studio-screw-section':['horizontal-section-of-a-helicoid','Helicoid section without symbols'],
 'studio-physicslab-pendulum':['pendulum-and-phase-portrait','Phase portrait from a 42 degree release'],
 'studio-physicslab-damped-pendulum':['damped-pendulum','Damped motion from a 42 degree release'],
 'studio-cycle-science-circular-motion':['velocity-and-acceleration-in-circular-motion','Circular velocity and acceleration constructed by rotation'],
 'studio-physicslab-critical-angle':['critical-angle','Critical angle starting at 25 degrees of incidence'],
 'studio-physicslab-reversed-media':['refraction-into-the-denser-medium','Denser medium starting at 25 degrees of incidence'],
 'discipline-23':['meshing-gears','Meshing gears with a prescribed cycle'],
 'discipline-24':['slider-crank','Slider crank with a prescribed cycle'],
 'studio-cycle-level-between':['signed-area-between-crossing-curves','Signed region without symbols'],
 'studio-cycle-local-helix':['frenet-frame-on-a-helix','Helical frame without symbols'],
 'studio-cycle-local-saddle':['which-way-is-steepest-on-a-saddle-','Directional section without symbols'],
 'spatial-trefoil':['example-topology150-trefoil','Trefoil centerline without tube thickness']
}
module.exports=rows=>rows.map(row=>{
 const [variantOf,title]=alternatives[row.id]||[]
 if(variantOf)return {...row,variantOf,title}
 return studies[row.id]?{...row,title:studies[row.id]}:row
})
