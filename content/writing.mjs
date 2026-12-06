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
    body: `<section>
      <h2>Represent each surface as a signed distance field</h2>
      <p>Imagine placing the same grid over each shape. At every grid point, measure the distance to the nearest point on the mesh surface. For a closed mesh, the signed distance is negative inside, zero on the surface and positive outside. The grid gives both shapes the same sample points, even if their meshes have different vertex counts.</p>
    </section>
    <section>
      <h2>Blend the distances at each grid point</h2>
      <p>Let <var>x</var> be a location in the grid and let <var>d</var><sub>A</sub>(<var>x</var>) and <var>d</var><sub>B</sub>(<var>x</var>) be its signed distances to the two meshes. For a blend weight <var>t</var> between 0 and 1, Model Morpher computes</p>
      <math display="block">
        <mrow>
          <msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>
          <mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><msub><mi>d</mi><mi>A</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo>
          <mo>+</mo><mi>t</mi><msub><mi>d</mi><mi>B</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>.</mo>
        </mrow>
      </math>
      <p>Suppose a grid point is two units inside A and two units outside B. At <var>t</var> = 0.25 the blend is −1, placing the point inside the new shape. At <var>t</var> = 0.5 the values cancel and the surface passes through the point. At <var>t</var> = 0.75 the blend is +1, placing it outside.</p>
    </section>
    <section>
      <h2>Find the surface between the samples</h2>
      <p>Most grid points miss the zero surface. Marching Cubes estimates where it crosses each grid cell and joins the crossings into triangles. On an edge with sample values −1 and +3, linear interpolation places the crossing one quarter of the way from the negative end. This step reconstructs a new mesh for each frame.</p>
      <p>The blend defines a surface wherever its value is zero. Its magnitude need not give the distance to that surface. A coarse grid can miss a thin feature between samples, and a feature can shrink or disappear as the blend weight changes.</p>
      <p><a href="https://github.com/byjasonwang/model-morpher/blob/f14ee067ae183318c033a88ad313b0e36b03d445/morphing/framer.py">Field interpolation in the capture’s source code</a> · <a href="https://academy.cba.mit.edu/classes/scanning_printing/MarchingCubes.pdf">Original Marching Cubes paper (PDF)</a></p>
    </section>
    <section>
      <h2>What the recording preserves</h2>
      <p>In the <a href="/#work-model-morpher">interactive recording</a>, try stopping halfway and comparing the silhouette with the two endpoints. The camera stays fixed. The two input shapes were centred and scaled independently, so the difference in their original physical sizes has been removed.</p>
      <p>The intermediate frame answers a geometric question about two distance fields. It cannot tell you where a piece of tissue moved or how a brain developed. You can inspect the <a href="/assets/portfolio/model-morpher-capture.json">capture settings</a> and the <a href="https://github.com/wjason00/model-morpher">Model Morpher source</a> to see how the sequence was made.</p>
    </section>`,
    rssGuid: 'https://wjason00.github.io/blog/morphing-brain-meshes/',
  },
];
