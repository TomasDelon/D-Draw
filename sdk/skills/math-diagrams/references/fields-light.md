# Fields, light and quantum states

## Electric fields

```text
model()
box(-2,2,-2,2,-3,3,24)
P=dot(-1,0)
Q=dot(1,0)
V=electrostatic(.25,1,P,-1,Q)
E=electric(V,7)
C=levels(V,-.7,0,.7)
show(C,E,P,Q)
label(P,+)
label(Q,-)
```

electrostatic(softening,q,x,y,z,...) uses one to sixteen softened point charges. Each charge can use a named point in place of its three coordinates. Moving the point updates the potential and field. electric(V,n) draws direction arrows on an n by n grid on z=0. Each sample records [x,y,potential] and the unscaled planar field. Exact zeros have no arrow. levels(surface,height,...) projects up to sixteen horizontal mesh cuts into the xy plane. Facets interpolate linearly. Coarse grids can miss small components and ambiguous or coplanar faces.

## Parallel interfaces

```text
model()
u=parameter(30,-55,55)
R=refraction(u,1,1,1.5,2,1)
I=interfaces(R)
K=directionMarks(R)
show(I,R,K)
```

refraction(angle,n0,width1,n1,...) accepts up to sixteen interfaces. The initial ray travels toward positive x. Angles in the source are degrees from the normal, positive toward positive y. The events array reports signed angles in radians. Each width is the horizontal distance to the next interface. The transmitted direction follows Snell’s law. The drawn exit length along x equals the first width.

## Total internal reflection

```text
model()
R=refraction(45,1.5,1,1.6,2,1)
I=interfaces(R)
K=directionMarks(R)
show(I,R,K)
```

At total reflection the ray travels back through the earlier layers. At the critical ratio within 1e-12 the ray terminates along the interface. These geometric rays omit Fresnel amplitudes and partial reflections. directionMarks(path) adds a short directed arrow at each straight segment, up to 256.

## Virtual image

```text
model()
L=thinLens(2,1,1,6)
B=bench(L)
V=virtualRays(L)
O=imageArrow(L)
material(D,teal,1.5,.4,dash)
use(V,D)
show(B,L,V,O)
```

virtualRays draws backward extensions only for virtual images. Use a dashed material to separate the extensions from physical rays. Negative focal lengths represent diverging lenses.

## Converging lens

```text
model()
L=thinLens(2,4,1,6)
B=bench(L)
V=virtualRays(L)
O=imageArrow(L)
material(D,teal,1.5,.4,dash)
use(V,D)
show(B,L,V,O)
```

thinLens(f,d,h,extent) uses a signed focal length, positive object distance, nonzero signed height and positive horizontal ray extent. The lens sits at x=0. bench draws the axis, lens, foci and object. imageArrow draws the paraxial image. At d=f the rays are parallel and the image is at infinity. Choose an extent reaching the image for a real crossing.

## Finite double slit

```text
model()
F=fringes(.01,.1,.4,10,1)
show(F)
```

fringes(wavelength,width,separation,distance,extent) uses consistent lengths and the small-angle Fraunhofer approximation. Separation is center to center. The normalized profile multiplies the squared single-slit sinc envelope by the squared two-source cosine. The solver samples 513 screen positions with at most 64 carrier periods per half-screen.

## Events and frames

```text
model()
X=dot(-2,0)
Y=dot(2,0)
O=dot(0,-2)
U=dot(0,2)
H=vector(X,Y)
J=vector(O,U)
A=dot(-1,0)
B=dot(1,0)
C=boost(A,.6)
D=boost(B,.6)
K=segment(C,D)
show(H,J,A,B)
panel(H,J,K,C,D)
label(A,A)
label(B,B)
label(C,A)
label(D,B)
```

boost(event,beta) uses x and ct with speed beta times c. Both panels explicitly attach the same event symbols to their transformed coordinates. Coordinates in each panel are measured in that panel’s own inertial frame.

## Complex amplitude and density

```text
model()
W=wavefunction(exp(-x^2/4)*cos(5*x),exp(-x^2/4)*sin(5*x),-3,3)
D=density(W)
show(W)
panel(D)
```

wavefunction(real,imaginary,left,right) draws [x,Re,Im] normalized on the stated finite interval by a 256-step trapezoid rule. density(W) draws squared magnitude. The norm in observations precedes normalization. Refine the chosen interval for narrow peaks and rapid oscillations. This view does not solve a time evolution equation.

## Pure states

```text
model()
S=spinor(1,0,0,1)
T=pauli(S,x)
G=globe(1)
show(G,S,T)
material(M,blue,1,.08,glass)
use(G,M)
```

spinor(a,b,c,d) normalizes amplitudes a+ib and c+id and draws their Bloch vector. pauli(S,x), pauli(S,y) and pauli(S,z) apply the respective matrices. Global phase has no effect. Only pure two-component states are represented.

## Emission as an authored construction

A downward arrow joins two energy levels. Put the photon relation beside the outgoing wave. Use a single pair of parameters for the selected heights, arrow endpoints and wave. For example, with the lower level at a and the upper at b, a sinusoid with phase (b-a)*pi*t/3 has spatial frequency proportional to the gap. This is a schematic scale. It assumes constant propagation speed and does not specify SI units, intensity or selection rules.

Earlier drawings may use energyLevels, transition and spectralLine. They retain their original presentation for recovery. A one-line spectrum in that format scales to its own maximum, so its horizontal position cannot communicate a change in frequency across drawings. For comparisons use a shared fixed scale.

## Signed orbital surfaces

```text
model()
box(-2,2,-2,2,-2,2,12)
W=solid(x*exp(-x^2-y^2-z^2))
A=isovalue(W,.2)
B=isovalue(W,-.2)
N=isovalue(W,0)
show(A,B,N)
```

isovalue(field,level) samples a level of a named scalar solid. Here the positive and negative lobes of an illustrative signed amplitude are separated by the node x=0. The grid in box determines resolution. Mesh interpolation is approximate and can miss sub-grid nodes.

## Lattices and dispersion

```text
model()
L=lattice(1,.2,.3,1,2)
G=reciprocal(L)
B=band(G,1,.4,0)
show(L)
panel(G)
panel(B)
```

reciprocal(L) computes reciprocal basis vectors with direct-reciprocal dot products 2π times the identity. band(G,axis,hopping,center) plots a nearest-neighbor cosine band along reciprocal direction 1 or 2 over one reciprocal period. This is a one-direction model.

## Sky projection and light curve

```text
model()
u=parameter(1.570796326795,.8,2.4)
B=binary(4,0,63,1,u)
S=sky(B,pi/2,0)
T=transit(S,1,.25)
F=brightness(T)
show(B)
panel(T)
panel(F)
```

sky(B,inclination,node) rotates a binary orbit about x then z using radians. Positive z points toward the observer. transit(S,r1,r2) draws the second disk relative to the first and computes the unobscured fraction of a uniformly bright first disk. brightness(T) links that fraction to orbital time. A dark second disk behind the first produces no deficit. Use a time interval resolving the contacts. Grazing events may lie between frames.
