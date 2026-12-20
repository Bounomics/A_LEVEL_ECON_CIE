function diagram(k){
 const examples={
  w233201:['Chocolate bars',[0,40,55,65,70],[0,20,40,45,40]],
  s243201:['Water bottles',[0,30,40,48,54,58]],
  w223204:['Weekly consumption',[0,4,9,15,20,24,27]],
  w231303:['Bracelets made by Zoe',[20,16,12,8],null,8],
  s251303:['Additional units of Y',[200,185,170],null,10],
 };
 const g=document.getElementById('graph');g.replaceChildren();
 if(['w213305','s233101','s233301','w233301','w243101','w233101','w223304'].includes(k)){
  g.innerHTML='<b>Explore a utility curve</b><p>Illustrative values. Move the slider to compare the height of total utility with its slope.</p><svg class="plot" viewBox="0 0 400 260" role="img" aria-label="Total utility and marginal utility"></svg><label>Quantity<input type="range" min="0" max="8" value="5" step="0.25"></label><output></output>';
  const slide=g.querySelector('input');
  slide.oninput=()=>{
   const n=+slide.value,x=40+40*n,mu=10-2*n,tu=n*(10-n),y=120-3*tu;
   g.querySelector('svg').innerHTML=`<path d="M40 36V120H375M40 160V239M40 210H375" stroke="#91a6ce" fill="none"/>
   <text x="40" y="20">Total utility</text><text x="40" y="150">Marginal utility</text>
   <path d="M40 120 Q200 -120 360 72 M40 210 L360 210" fill="none" stroke="#244ecc" stroke-width="2"/>
   <path d="M40 170 L360 234" stroke="#a14b12" stroke-width="3"/>
   <path d="M${x} 32V238" stroke="#53617b" stroke-dasharray="4 4"/>
   <path d="M${x-30} ${y+2.25*mu}l60 ${-4.5*mu}" stroke="#17223b" stroke-width="2"/>
   <circle cx="${x}" cy="${y}" r="5" fill="#244ecc"/><circle cx="${x}" cy="${210-4*mu}" r="5" fill="#a14b12"/>
   <text x="21" y="215">0</text><text x="240" y="253" text-anchor="middle">5</text>`;
   g.querySelector('output').textContent='At '+n+' units, total utility is '+Number(tu.toFixed(2))+' and marginal utility is '+mu+'. '+(mu>0?'Total utility is rising.':mu<0?'Total utility is falling.':'Total utility is at its maximum.');
  };
  slide.oninput();return;
 }
 if(['w211109','s231312','s231211','w211205','w211212','w211309','s221408','w221209','w241209','w231109','w241308'].includes(k)){
  const a=['w211109','s231312'].includes(k)?-10:['s231211','w231109','w241308'].includes(k)?10:0;
  g.innerHTML='<b>Explore elasticity along a straight supply curve</b><p>Illustration using Q = 10P '+(a===0?'':a>0?'+ 10':'− 10')+'. Move the price slider to see how elasticity changes.</p><svg class="plot" viewBox="0 0 380 240" role="img" aria-label="Supply curve with price and quantity guides"></svg><label>Price<input type="range" min="'+(a<0?1.5:0.5)+'" max="5" step="0.5" value="2"></label><output></output>';
  const slider=g.querySelector('input');
  slider.oninput=()=>{
   const p=Number(slider.value),q=a+10*p,x=40+5*q,y=200-34*p;
   g.querySelector('svg').innerHTML=`<path d="M40 25V200H360" fill="none" stroke="#53617b"/>
    <text x="8" y="16">Price</text><text x="280" y="237">Quantity</text>
    <path d="M${40+5*Math.max(a,0)} ${200+3.4*Math.min(a,0)}L${290+5*a} 30" stroke="#244ecc" stroke-width="3"/>
    <path d="M40 ${y}H${x}V200" fill="none" stroke-dasharray="4" stroke="#53617b"/>
    <circle cx="${x}" cy="${y}" r="5" fill="#244ecc"/><text x="33" y="${y+4}" text-anchor="end">${p}</text>
    <text x="${x}" y="218" text-anchor="middle">${q}</text>`;
   g.querySelector('output').textContent='PES = 10 × '+p+' ÷ '+q+' = '+Number((10*p/q).toFixed(2));
  };
  slider.oninput();return;
 }
 if(!examples[k])return;
 const [name,a,b,step=1]=examples[k],max=a.length-1,peak=Math.max(...a,...(b||[]));
 const label=step===1?'Total utility':step===8?'Rings':'Units of X';
 const x=i=>40+i*325/max,y=v=>172-v/peak*135;
 g.innerHTML='<b>'+(step===10?'Straight-line illustration · ':'')+label+'</b><svg class="plot" viewBox="0 0 400 204" role="img" aria-label="'+label+' by '+name+'"></svg><label>'+name+'<input type="range" min="1" max="'+max+'" value="'+max+'"></label><output></output>';
 const slide=g.querySelector('input');
 slide.oninput=()=>{
  const i=+slide.value;
  let html='<path d="M40 20V172H380" fill="none" stroke="#91a6ce"/>';
  const lines=[];
  for(const [j,v] of [a,b].entries()){
   if(!v)continue;
   const color=j?'#a14b12':'#244ecc';
   html+='<polyline stroke="'+color+'" stroke-width="3" fill="none" points="'+v.map((p,l)=>x(l)+','+y(p)).join(' ')+'"/>';
   for(const l of [i-1,i])html+='<circle r="5" fill="'+color+'" cx="'+x(l)+'" cy="'+y(v[l])+'"/>';
   lines.push((b?(j?'Z':'Y')+' · ':'')+v[i]+' − '+v[i-1]+' = '+(v[i]-v[i-1]));
  }
  a.forEach((v,l)=>html+='<text text-anchor="middle" x="'+x(l)+'" y="194">'+l*step+'</text>');
  for(const t of [0,peak])html+='<text text-anchor="end" x="34" y="'+(y(t)+5)+'">'+t+'</text>';
  g.querySelector('svg').innerHTML=html;
  g.querySelector('output').textContent='From '+(i-1)*step+' to '+i*step+'  |  '+lines.join('   •   ');
 };
 slide.oninput();
}
