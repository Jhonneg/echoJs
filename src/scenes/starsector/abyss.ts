// Stylized thin disc. Project the near side directly and wrap the far side
// over the shadow. Both images sample the same orbiting bands of hot gas.
export const blackHole = `
vec3 hotGas(float orbit, float x, float side) {
  float angle=acos(clamp(x/orbit,-1.,1.))*side;
  float phi=angle-clockTime*1.45/pow(orbit,1.35);
  vec2 flow=vec2(cos(phi),sin(phi));
  float fold=noise(flow*3.7+orbit*3.);
  float band=orbit+.038*fold;
  // The nearly edge-on foreground has fewer pixels across each orbit.
  float frequency=(side>0.?13.:5.)*clamp(resolution/720.,.48,1.);
  float grain=noise(flow*17.+band*frequency*2.7);
  float stream=.51*noise(vec2(band*frequency,4.))+.34*noise(flow*4.+band*frequency*1.7)+.15*grain;
  float heat=(.48+stream)*(.8+.2*fold);
  heat*=1.07-.34*x/orbit;
  heat*=1.-.77*smoothstep(1.24,4.2,orbit);
  heat*=.91+.14*bass+.15*bassPulse;
  vec3 color=mix(vec3(.45,.035,.045),vec3(1.12,.31,.045),smoothstep(.14,.63,heat));
  color=mix(color,vec3(1.18,.86,.42),smoothstep(.54,1.13,heat));
  color+=vec3(.17,.22,.36)*smoothstep(1.,1.52,heat);
  color*=.67+.33*min(heat,1.);
  float flare=discFlare(orbit,angle);
  return color*(1.+.3*flare)+flare*(.5+.9*stream)*vec3(1.05,1.08,1.3);
}
vec3 abyssSky(vec2 p) {
  float wide=smoothstep(.54,1.54,aspect);
  float scale=mix(.105,.16,wide)*(1.+.22*(region==3.?passage:0.));
  vec2 center=vec2(min(.22*aspect,.246)*wide,.194-.076*wide)-.62*parallax;
  vec2 q=turn(.16)*(p-center)/scale;
  float r=length(q);
  float lens=(1.06+.42*intensity)/max(.95,r*r);
  vec2 ray=center+.11*parallax+turn(-.16)*q*scale*(1.-lens);
  vec3 sky=backdrop(ray,.32)*vec3(.58,.23,.38)+stars(ray)*vec3(1.,.76,.64);
  float lane=clouds(ray*vec2(3.,7.)+vec2(8.,1.));
  float gas=exp(-abs(ray.y-center.y+.22*(ray.x-center.x)+.3*(lane-.5))*8.);
  sky+=vec3(.62,.094,.027)*gas*lane*(.9+mids);
  sky+=vec3(.64,.142,.018)*exp(-abs(r-1.)*2.4)*(.72+.24*bassPulse);
  // A compressed secondary image below the equator, a broader arc above.
  float stretch=q.y>0.?.32:.113;
  float farOrbit=1.17+(r-1.044)/stretch;
  float shadow=1.-smoothstep(.986,1.004,r);
  if(farOrbit>1.17 && farOrbit<4.2) {
    float mask=smoothstep(1.17,1.35,farOrbit)*(1.-smoothstep(2.,4.2,farOrbit));
    mask*=smoothstep(.03,.37,abs(q.y));
    vec3 arc=hotGas(farOrbit,q.x,1.)*(q.y>0.?.95:.56);
    sky=mix(sky,arc,mask);
  }
  sky=mix(sky,vec3(.003,.002,.014),shadow);
  sky+=vec3(1.,.48,.11)*exp(-abs(r-1.)*113.)*(1.23+.45*bassPulse);
  sky+=vec3(.91,.18,.036)*exp(-abs(r-1.)*26.)*.45;
  // The foreground ribbon crosses in front of the dark silhouette.
  float tilt=.112;
  float y=q.y+.024;
  float orbit=length(vec2(q.x,y/tilt));
  float start=-tilt*sqrt(max(0.,1.36*1.36-q.x*q.x));
  float edge=abs(y-start);
  sky+=vec3(1.,.22,.037)*exp(-edge*10.)*(.42+.25*bassPulse)*exp(-abs(q.x)*.34);
  if(orbit<4.2 && orbit>1.17) {
    float mask=smoothstep(1.17,1.36,orbit)*(1.-smoothstep(2.,4.2,orbit));
    mask*=1.-smoothstep(0.,.096,y);
    sky=mix(sky,hotGas(orbit,q.x,-1.),mask);
  }
  sky+=vec3(1.,.66,.26)*exp(-edge*100.)*exp(-abs(q.x)*.58)*(.8+.5*bassPulse);
  sky+=flareGlare(q,tilt);
  vec4 ship=wreck(q,1./(scale*resolution));
  sky=sky*(1.-ship.a)+ship.rgb;
  return sky;
}
`
