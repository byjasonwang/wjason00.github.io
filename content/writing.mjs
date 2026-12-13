import { anthropicLondonBody } from './anthropic-london-post.mjs';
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
];

export const posts = [
  {
    slug: 'anthropic-in-london-ai-and-science',
    date: '2026-12-10',
    title: 'Notes from Anthropic in London: AI and Science',
    description: 'What stood out from Anthropic’s AI and Science event in London on 8 December 2026: Our Future Health and public trust, drug discovery bottlenecks, lab automation and evaluating models when patient data is sparse.',
    intro: 'On Tuesday 8 December, I went to Anthropic’s AI and Science event in London. Sitting in a room of about a hundred senior leaders across UK science and business felt like seeing how labs are starting to use AI up close.',
    body: anthropicLondonBody,
  },
  {
    slug: 'morphing-brain-meshes',
    figure: 'model-morpher',
    date: '2026-12-04',
    title: 'How do you morph two brain meshes with no matching vertices?',
    description: 'How Jason Wang’s Model Morpher builds intermediate surfaces from two distance fields, and why a smooth transition can be misleading.',
    intro: 'I built Model Morpher to see what happens between two 3D shapes. Here I start with a mouse dentate gyrus and end with a whole mouse brain. Their vertices don’t line up, so what exactly am I blending?',
    body: modelMorpherBody,
    rssGuid: 'https://wjason00.github.io/blog/morphing-brain-meshes/',
  },
];
