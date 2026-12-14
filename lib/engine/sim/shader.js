// Post-process shader: blurs/distorts the 3D scene by depth to illustrate each lens.
// Left half = lens A position, right half = lens B; outside the frame = uncorrected eye (A uniforms).
// Values are relative and illustrative only — not real optics.

export const VERTEX_SHADER = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

export const FRAGMENT_SHADER = `
precision highp float;varying vec2 v;uniform sampler2D tC,tD;uniform vec2 lc,lr;uniform float lp,cn,cf,perA,perB,glA,glB,dmA,dmB,kBlur,kCon,kDist,kInt,fx,night,sun,asp;uniform vec3 zA,zB;
float lin(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*cn*cf/(cf+cn-z*(cf-cn));}
float zone(vec3 z,float d){return mix(mix(z.x,z.y,smoothstep(.55,1.1,d)),z.z,smoothstep(1.6,4.,d));}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec2 sv=vec2(v.x,1.-v.y);
 vec2 cA=vec2(lc.x,lc.y),cB=vec2(1.-lc.x,lc.y);bool sideB=sv.x>.5;vec2 cc=sideB?cB:cA;
 vec2 q=(sv-cc)/lr;
 vec2 qa=max(abs((sv-cA)/lr),vec2(1e-4)),qb=max(abs((sv-cB)/lr),vec2(1e-4));
 float la=pow(pow(qa.x,lp)+pow(qa.y,lp),1./lp),lb=pow(pow(qb.x,lp)+pow(qb.y,lp),1./lp);
 float ld=min(min(la,lb),max(abs(sv.x-.5)/.1,abs(sv.y-lc.y)/(lr.y*.85)));
 bool lens=ld<1.;
 vec3 z=lens?zB:zA;float per=lens?perB:0.,gl=lens?glB:glA,dm=lens?dmB:dmA;
 vec2 u=v;float k=fx*kInt;
 if(lens){float ew=smoothstep(.72,1.,ld)*.035*kDist*k;vec2 gc=vec2(.5,lc.y);vec2 sw2=gc+(sv-gc)*(1.-ew);u=vec2(sw2.x,1.-sw2.y);}
 float m=smoothstep(.18,.62,abs(q.x))*smoothstep(-.05,.55,q.y);
 float pm=per*m;
 u.x+=sin(v.y*28.)*.006*pm*kDist*k;u.y+=(v.x-.5)*.03*pm*kDist*k;
 float d=lin(u);
 float b=(zone(z,d)*1.+pm*.8)*kBlur*k;
 float r=b*.011;
 vec3 c=texture2D(tC,u).rgb;float w=1.;
 for(int i=0;i<16;i++){float a=float(i)*2.39996;float rr=r*sqrt(float(i+1)/16.);vec2 o=vec2(cos(a)/asp,sin(a))*rr;c+=texture2D(tC,u+o).rgb;w+=1.;}
 c/=w;
 if(night>.5){vec3 h=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 o=vec2(cos(a)/asp,sin(a))*.035;vec3 s=texture2D(tC,u+o).rgb;h+=max(s-vec3(.7),0.);
   vec2 o2=o*.5;s=texture2D(tC,u+o2).rgb;h+=max(s-vec3(.7),0.)*1.5;}c+=h*.35*gl*(.4+k*.6);}
 if(sun>.5)c=mix(c,c*dm,k);
 float cs=mix(1.,kCon,fx);float loss=b*.25;c=(c-.5)*cs*(1.-loss)+.5;
 if(lens){float e=smoothstep(.75,1.,ld);c=c*mix(vec3(1.),vec3(.95,.98,1.),.6)+e*.035;
}
 else{c*=.82;}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
