(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));

function fit(scaleS,scaleC,additional){
 // Normal equations for ridge regression. Keep the penalty at one and the intercept at zero.
 const samples=[[1,1,1],[-1,-1,-1]];
 if(additional)samples.push([1,-1,additional]);
 let a=1,b=0,d=1,h=0,k=0;
 for(const [s,c,y] of samples){
  const x=s*scaleS,z=c*scaleC;
  a+=x*x;b+=x*z;d+=z*z;h+=x*y;k+=z*y;
 }
 const det=a*d-b*b;
 const shape=scaleS*(d*h-b*k)/det,colour=scaleC*(a*k-b*h)/det;
 return (s,c)=>shape*s+colour*c;
}
const predict=f=>f>0?'Day':'Night';

const train=extra=>[fit(2,1,extra),fit(1,2,extra)];
function paint(models,sun,star){
 $('.day-sun span').textContent=sun>0?'Red sun':'Blue sun';
 $('.day-star span').textContent=star>0?'Red star':'Blue star';
 all('.forecast').forEach((row,i)=>{
  const [forSun,forStar]=row.querySelectorAll('[role=cell]');
  forSun.textContent=predict(models[i](1,sun));
  forStar.textContent=predict(models[i](-1,star));
 });
}

// The homepage changes just the sun. The star stays fixed as a comparison.
const test=$('#blue-sun');
if(test){
 const models=train(0),verdict=$('#verdict'),question=verdict.textContent;
 const print=$('#predictions');
 test.addEventListener('click',()=>{
  const blue=print.classList.toggle('blue');
  paint(models,blue?-1:1,-1);
  test.querySelector('span').textContent=blue?'Try a red sun':'Try a blue sun';
  verdict.textContent=blue?'A still says day. B now says night.':question;
 });
 paint(models,1,-1);
 test.hidden=false;
 return;
}

const page=$('#daylight'),swap=$('#swap'),again=$('#again');
let swapped=false,extra=0;
function render(){
 const models=train(extra),ink=swapped?-1:1;
 page.classList.toggle('swapped',swapped);
 paint(models,ink,-ink);
 const blue=models.map(m=>m(1,-1));
 blue.forEach((score,i)=>{
  $(i?'#fit-b':'#fit-a').textContent=score.toFixed(3).replace('-','−')+'  →  '+predict(score);
 });
 $('#swap span').textContent=swapped?'Original colours':'Swap the colours';
 again.hidden=!extra;
 $('.add-example').hidden=!swapped&&!extra;
 for(const b of all('[data-label]'))b.setAttribute('aria-pressed',String(Number(b.dataset.label)===extra));
 let headline='What if the sun were blue?';
 let detail='Keep each shape in place and change the ink. Which answer do you expect to change?';
 if(swapped&&!extra){
  headline='They disagree.';
  detail='A still calls the sun day. B now calls it night. A relied more on shape and B relied more on colour.';
 }else if(swapped){
  headline='Now they agree on the red star.';
  detail='Given your label, both models favour '+(extra>0?'shape. They call the blue sun day and the red star night.':'colour. They call the blue sun night and the red star day.');
 }else if(extra){
  headline='The first two answers still look the same.';
  detail='The new example changes what happens when the clues disagree. Swap the colours to try that test again.';
 }
 $('#lesson').textContent=headline;$('#finding').textContent=detail;
 $('#learning').textContent=extra?'Both now call the blue sun '+predict(blue[0]).toLowerCase()+' and the red star '+predict(-blue[0]).toLowerCase()+'.':'Without that example, A calls the red star night. B calls it day.';
}
swap.addEventListener('click',()=>{swapped=!swapped;render()});
again.addEventListener('click',()=>{swapped=false;extra=0;render();swap.focus({preventScroll:true})});
for(const b of all('[data-label]'))b.addEventListener('click',()=>{
 extra=Number(b.dataset.label);swapped=true;render();
});
$('.test-actions').hidden=$('#scores').hidden=false;render();

})();
