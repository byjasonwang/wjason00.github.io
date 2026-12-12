import {createHash} from 'node:crypto';
import {mark} from './symbols.mjs';

export const origin = 'https://jasonwang.uk';
export const locations = {
  home: '/', work: '/work/', g27: '/work/g27/', brainfm: '/work/brainfmbench/',
  rsa: '/work/rsatoolbox/', morphbrain: '/work/morphbrain/', fly: '/work/fly-circuit/',
  morphliner: '/work/morphliner/', about: '/about/', sources: '/sources/',
  writing: '/blog/', london: '/blog/anthropic-in-london-ai-and-science/',
  morpher: '/blog/morphing-brain-meshes/', daylight: '/writing/what-colour-is-day/',
  engraving: '/writing/how-the-atlas-works/', mentorship: '/research/naacl-mentorship/',
  missing: '/404.html'
};
export const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;')
  .replaceAll('<','&lt;').replaceAll('>','&gt;');

export function metadata({slug, title, summary, section}) {
  const url=origin+locations[slug];
  const profile={
    '@context':'https://schema.org', '@type':'ProfilePage', url, name:title, inLanguage:'en-GB',
    mainEntity:{
      '@type':'Person', name:'Jason Wang', url, description:summary,
      knowsAbout:['NeuroAI','EEG decoding','computational neuroscience','scientific software'],
      sameAs:['https://github.com/byjasonwang','https://www.linkedin.com/in/-jasonwang/'],
      affiliation:{'@type':'CollegeOrUniversity',name:'University College London'}
    }
  };
  const structured=slug==='home' ? '\n'+JSON.stringify(profile,null,2)+'\n' : '';
  const hash=structured ? " 'sha256-"+createHash('sha256').update(structured).digest('base64')+"'" : '';
  const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; base-uri \'self\'; object-src \'none\'; form-action \'none\'; script-src \'self\''+hash+'; style-src \'self\'; img-src \'self\' data:; media-src \'self\'; font-src \'self\'; frame-src \'self\'; connect-src \'none\'">';
  const sharing = slug==='missing' ? ['<meta name="robots" content="noindex,follow">'] : [
    '<link rel="canonical" href="'+url+'">',
    '<meta property="og:site_name" content="Jason Wang">',
    '<meta property="og:locale" content="en_GB">',
    '<meta property="og:type" content="'+(section==='writing'&&slug!=='writing'?'article':'website')+'">',
    '<meta property="og:url" content="'+url+'">',
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    ...Object.entries({title,description:summary,image:origin+'/assets/reading/share.png',
      'image:alt':'Jason Wang, UCL Neuroscience and NeuroAI, beside an engraving of the week-36 dHCP atlas surface.'
    }).flatMap(([name,value])=>[
      '<meta property="og:'+name+'" content="'+escape(value)+'">',
      '<meta name="twitter:'+name+'" content="'+escape(value)+'">'
    ])
  ];
  const discovery=[
    '<meta name="author" content="Jason Wang">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="alternate" type="application/rss+xml" title="Jason Wang’s research blog" href="/blog/feed.xml">',
    ...sharing,
    '<link rel="preload" href="/assets/reading/newsreader-normal.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="preload" href="/assets/reading/dm-sans-normal.woff2" as="font" type="font/woff2" crossorigin>',
    structured?'<script type="application/ld+json">'+structured+'</script>':''
  ].filter(Boolean).join('\n');
  return {policy,discovery};
}

// Incoming bookmarks still have a real destination when scripts are disabled.
export const bookmarks=[
  ['work-fly','fly','Fly circuit'],['fly-neuron-sources','fly','Fly circuit sources'],
  ['work-morphbrain','morphbrain','MorphBrain'],['work-morphliner','morphliner','Morphliner']
].map(([id,slug,label])=>'<a class="bookmark text-link" id="'+id+'" href="'+locations[slug]+'">'+label+'</a>').join('\n');

export const favicon=mark.replace('<svg aria-hidden="true"', '<svg xmlns="http://www.w3.org/2000/svg" color="#a63820"')
  .replace('stroke-width="1.25"','stroke-width="1.85"')+'\n';
