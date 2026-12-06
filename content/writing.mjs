import { modelMorpherBody } from './model-morpher-post.mjs';

// Entries here are the public selection. Keep unpublished manuscripts outside the repository.
export const research = [
  {
    slug: 'naacl-mentorship',
    title: 'NAACL 2027 Student Research Workshop mentorship',
    description: 'Jason Wang, a UCL neuroscience student, is developing a proposal in language-model evaluation through the NAACL 2027 Student Research Workshop mentorship programme.',
    intro: 'I study neuroscience at University College London. Through the NAACL 2027 Student Research Workshop, I was matched with a mentor to develop a natural language processing research proposal.',
    body: `<section>
      <h2>Language-model evaluation</h2>
      <p>My interest is in how to evaluate the answers a language model gives. The workshop’s pre-submission programme pairs students with mentors who can give feedback as a research proposal takes shape.</p>
      <p><a href="https://2027.naacl.org/calls/srw/">Read about the NAACL workshop and its mentorship programme</a>.</p>
    </section>`,
  },
  {
    slug: 'oxford-dbs-tractography',
    title: 'Oxford collaboration on deep brain stimulation in Parkinson’s disease',
    description: 'Jason Wang contributes to a systematic review with Oxford collaborators on white-matter pathways and outcomes after deep brain stimulation for Parkinson’s disease.',
    intro: 'I’m a neuroscience student at University College London. With collaborators at Oxford, I contribute to a systematic review of deep brain stimulation (DBS) for Parkinson’s disease. The manuscript is in preparation.',
    body: `<section>
      <h2>Which pathways are linked to clinical outcomes?</h2>
      <p>Tractography uses MRI to estimate the paths of white-matter fibres. Studies of DBS use these maps to ask which pathways run near a stimulation site and how their location relates to changes in symptoms, including tremor.</p>
      <p>Our review compares how the published studies define their patient groups, identify pathways and measure motor and non-motor outcomes. The collaboration includes clinical input from UCLH.</p>
    </section>`,
  },
];

export const posts = [
  {
    slug: 'morphing-brain-meshes',
    date: '2026-12-04',
    title: 'How do you morph two brain meshes with no matching vertices?',
    description: 'How Jason Wang’s Model Morpher builds intermediate surfaces from two distance fields, and why a smooth transition can be misleading.',
    intro: 'One end of the recording is a mouse dentate gyrus. The other is a whole mouse brain. A vertex on the first mesh has no obvious partner on the second. Model Morpher gets around that problem by working on a grid.',
    body: modelMorpherBody,
    rssGuid: 'https://wjason00.github.io/blog/morphing-brain-meshes/',
  },
];
