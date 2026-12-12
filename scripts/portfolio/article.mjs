import assert from 'node:assert/strict';
// Reuse Jason's published words, equations and diagrams. Only the navigation,
// viewer, cross-reference to its new position and relative links change.
export function article(text,crossing){
 const original=text.body;
 const take=re=>{const hit=original.match(re);assert(hit,'Missing article structure');return hit[0]};
 const contents=take(/<nav class="morph-contents"[\s\S]*?<\/nav>/);
 const viewer=take(/<div class="morph-story__stage"[\s\S]*?(?=<div class="morph-story__notes")/);
 const narrative=original.slice(original.indexOf('<section id="saved-surfaces">'),original.lastIndexOf('</section>')+10)
   .replace(viewer,'')
   .replace('The viewer below shows','The viewer above shows')
   .replace('href="/assets/model-morpher/dentate-to-brain.mp4"','href="#recording"')
   .replace('<details class="morph-check">',crossing+'<details class="morph-check fold">')
   .replace(/<math display="block">([\s\S]*?)<\/math>/g,(_,math)=>'<div class="formula"><math display="block">'+math+'</math></div>');
 assert.equal((narrative.match(/<section id=/g)||[]).length,7);
 assert.equal((narrative.match(/<math /g)||[]).length,(original.match(/<math /g)||[]).length);
 assert(!narrative.includes('<script'));
 return {morphintro:text.intro,contents,narrative};
}
