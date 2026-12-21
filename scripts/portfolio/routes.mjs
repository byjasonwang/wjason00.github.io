// URL, section, browser title and search description. Keep unannounced work off this list.
export const pages=[
 ['home','','Neuroscience and NeuroAI','Jason Wang, neuroscience at UCL. EEG decoding, model evaluation and tools for comparing representations.'],
 ['work','work','Work','EEG source modelling at UCL, a language model evaluation proposal, neural circuit simulations and scientific software.'],
 ['g27','work','One second of EEG','Compare two decision times in the G27 team study and inspect the original timing figure.'],
 ['brainfm','work','BrainFMBench','Catch missing subjects and invalid values in a synthetic MRI feature file.'],
 ['rsa','work','A missing index in rsatoolbox','Resample three patterns and see what goes missing when a function replaces their labels.'],
 ['morphbrain','work','MorphBrain','Compare two signal fields with the regions they produce in an illustrative patterning model.'],
 ['fly','work','A fly feeding circuit','Fifteen matched comparisons of MN9 activity after cutting Roundup’s outputs in a simulated fly circuit.'],
 ['morphliner','work','Morphliner','Inspect a camera sequence exported from a browser-based 3D animation editor.'],
 ['writing','writing','Writing','Essays on what models learn, working with sparse data and morphing two surfaces.'],
 ['daylight','writing','What colour is day?','Try two toy models, swap their colours and teach them one more example.'],
 ['london','writing','Notes from Anthropic in London','Notes from the AI and Science event in London on 8 December 2026.'],
 ['morpher','writing','Morphing two brain meshes','Follow 30 saved surfaces and explore the geometry of signed distance fields.'],
 ['about','about','About','Jason Wang studies neuroscience at University College London and works on EEG source modelling.'],
 ['mentorship','about','Language-model evaluation','Developing a research proposal through the NAACL 2027 Student Research Workshop mentorship programme.'],
 ['engraving','writing','How the atlas works','How an atlas surface becomes a moving engraving and what a section shows.'],
 ['sources','','Sources and credits','Credits, limitations and original sources for the portfolio.'],
 ['missing','','Page not found','Return to Jason Wang’s work, writing or contact details.']
].map(([slug,section,label,summary])=>({slug,section,label,summary,title:slug==='home'?'Jason Wang · '+label:label+' · Jason Wang'}));
