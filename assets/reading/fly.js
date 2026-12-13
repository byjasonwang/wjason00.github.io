(()=>{
 const buttons=[...document.querySelectorAll('[data-gain]')];
 const panels=[...document.querySelectorAll('[data-pairs]')];
 function compare(i){
  for(const button of buttons)button.setAttribute('aria-pressed',String(+button.dataset.gain===i));
  for(const panel of panels)panel.hidden=+panel.dataset.pairs!==i;
  document.querySelector('#gain-label').textContent='Gain '+buttons[i].textContent;
 }
 for(const button of buttons)button.addEventListener('click',()=>compare(+button.dataset.gain));
 document.querySelector('.fly-chart .ends').hidden=false;
 compare(1);
})();
