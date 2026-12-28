// Shared by the test page's shaders. Colours are written straight to the screen, as in today's Starsector.
export const noiseShader = `
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 e=vec2(0,1);
  return mix(mix(mix(hash3(i),hash3(i+e.yxx),f.x),mix(hash3(i+e.xyx),hash3(i+e.yyx),f.x),f.y),
    mix(mix(hash3(i+e.xxy),hash3(i+e.yxy),f.x),mix(hash3(i+e.xyy),hash3(i+e.yyy),f.x),f.y),f.z);}
float clouds(vec2 p){float s=0.,a=.54;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.68,1.25,-1.25,1.68)*p+9.1;a*=.5;}return s;}
float clouds3(vec3 p){float s=0.,a=.54;for(int i=0;i<5;i++){s+=a*noise3(p);p=p*2.03+7.3;p.xz=turn(.6)*p.xz;a*=.5;}return s;}
// Stars on a direction, laid on the faces of a cube so none stretch.
float starLayer(vec3 d,float n,float threshold){
  vec3 a=abs(d);vec2 q;float face;
  if(a.x>a.y&&a.x>a.z){q=d.yz/a.x;face=sign(d.x);}else if(a.y>a.z){q=d.xz/a.y;face=2.+sign(d.y);}else{q=d.xy/a.z;face=5.+sign(d.z);}
  q=q*n+face*37.;vec2 id=floor(q);float h=hash(id);
  vec2 o=fract(q)-.2-.6*vec2(hash(id+41.),hash(id-7.));
  float r=length(o)*150./n;
  return step(threshold,h)*exp(-r*r*(18.+40.*hash(id+9.)))*(.35+.65*hash(id+3.));
}
vec3 stars(vec3 d){
  vec3 tint=mix(vec3(.5,.76,1.),vec3(1.,.86,.7),noise3(d*40.));
  return tint*(starLayer(d,95.,.82)*.55+starLayer(d.zxy,48.,.86)*.8+starLayer(d.yzx,20.,.9));
}`

export const screenVertex = `
varying vec2 at;
void main(){at=position.xy;gl_Position=vec4(position.xy,1.,1.);}`
