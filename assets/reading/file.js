(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const checker=$('#checker'),id=$('#sid'),val=$('#val'),answer=checker.querySelector('.outcome');
function validate(){
 const key=id.value.trim(),number=val.value.trim();
 const validNumber=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(number)&&Number.isFinite(Number(number));
 let errors=[];
 if(!key)errors.push('Row 02 has no ID.');
 else if(key==='SUB01')errors.push('SUB01 appears twice.');
 else if(key!=='SUB02')errors.push('The second ID is unexpected.');
 if(key!=='SUB02')errors.push('SUB02 is missing.');
 if(!validNumber)errors.push(number==='NaN'?'NaN means “not a number”. The feature must be finite.':'The feature must be a finite number.');
 id.setAttribute('aria-invalid',String(key!=='SUB02'));
 val.setAttribute('aria-invalid',String(!validNumber));
 answer.querySelector('b').textContent=errors.length?'Reject':'Pass';
 answer.querySelector('span').textContent=errors.join(' ')||'Both subjects appear once. Both values are finite.';
 answer.classList.toggle('valid',!errors.length);
 checker.dataset.ids=key==='SUB02'?'match':key==='SUB01'?'duplicate':'absent';
 checker.dataset.feature=validNumber?'finite':'bad';
 $('#file-hint').textContent=key==='SUB02'?'Both subjects accounted for':key==='SUB01'?'Two rows for one subject':'The expected pair is incomplete';
}
checker.addEventListener('submit',e=>{e.preventDefault();validate()});
checker.addEventListener('input',validate);
// Native reset restores defaultValue after dispatching the reset event.
checker.addEventListener('reset',()=>requestAnimationFrame(validate));
$('#fix').addEventListener('click',()=>{id.value='SUB02';val.value='0.6';validate()});
$('#invalid').addEventListener('click',()=>{id.value='SUB02';val.value='NaN';validate()});
id.readOnly=val.readOnly=false;$('#restore').hidden=false;$('#edit-tip').hidden=false;validate();

for (const group of all('#brainfm .ends')) group.hidden=false;

})();
