let last=0,t=0
function art(now){
 requestAnimationFrame(art)
 let c=document.querySelector('canvas')
 if(!c||now-last<40)return
 last=now;modeUI()
 let w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2),r=Math.min(h*.343,w*(w<681?.32:.179))
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=w*d;c.height=h*d}
 let g=c.getContext('2d'),{sin:S,cos:C,PI}=Math
 g.setTransform(d,0,0,d,w*d/2,h*d/2);g.clearRect(-w,-h,w*2,h*2)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)t+=talking?.075:listening?.034:.012
 g.globalCompositeOperation='lighter'
 let gradient=g.createRadialGradient(0,0,0,0,0,r*1.5)
 ;['#00387466','#0069b07a','#0072cc40','#008aff00'].forEach((v,i)=>gradient.addColorStop(i/3,v))
 g.fillStyle=gradient;g.fillRect(-r*2,-r*2,r*4,r*4)
 function arc(a,b,e,f,l=.75){g.beginPath();g.strokeStyle=f;g.lineWidth=l;g.arc(0,0,r*a,b,e);g.stroke()}
 arc(1.18,0,PI*2,'#55cbff49');arc(1.32,0,PI*2,'#60aaff34')
 for(let j=0;j<180;j++){
 let a=j*PI/90,l=j%15===0?.105:j%5===0?.065:.027
 g.beginPath();g.moveTo(C(a)*r*1.215,S(a)*r*1.215);g.lineTo(C(a)*r*(1.215+l),S(a)*r*(1.215+l));g.lineWidth=j%15===0?1.6:.8;g.strokeStyle=j%15===0?'#87edffbb':'#56bef573';g.stroke()
 }
 for(let j=0;j<4;j++){let a=PI*j/2+t*.08;arc(1.32,a-.19,a+.19,'#6ddfff99',1.5);arc(1.18,a+.5,a+.51,'#afffff',4)}
 for(let side of [-1,1]){
 let limit=w<681?w*.5:w*.29
 for(let x=r*1.37;x<limit;x+=4){let k=(x-r*1.37)/(limit-r*1.37),y=(1+Math.pow(S(PI*k),2)*(talking?42:15)*(.5+.5*S(x*.25+t*4))*(.6+.4*C(x*4+t)));g.fillStyle='#4ad7ff70';g.fillRect(side*x,-y,1.4,2*y)}
 }
 for(let i=0;i<86;i++){
 let a=PI*(i+.5)/86,sa=S(a),ca=C(a)
 g.beginPath()
 for(let j=0;j<=174;j++){
 let b=PI*2*j/174+t*.18,x=sa*C(b),z=sa*S(b),y=ca,
 f=1+(.062+.035*talking)*S(4*x+5*y+3*z+t)*C(4*z-3*x+t*.7)+.045*S(7*y-2*z+t),
 Y=y*.91-z*.414,Z=z*.91+y*.414,X=x*.94-Y*.341
 let px=r*f*X,py=r*f*(Y*.94+x*.341),size=(.82+.82*(Z+1)*.53)*Math.min(1,r/115)
 g.lineTo(px,py)
 g.fillStyle=Z<0?'#137dff5e':S(6*y+t+3*x)>.32?'#91ffffdc':'#1fbaffce'
 g.fillRect(px,py,size,size)
 }
 g.strokeStyle='#198bff38';g.lineWidth=.55;g.stroke()
 }
}
requestAnimationFrame(art)
