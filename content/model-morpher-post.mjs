export const modelMorpherBody = String.raw`
  <link rel="stylesheet" href="/assets/portfolio/morph-article.css">
  <div class="morph-article">
    <p class="morph-reading-time">About 10 minutes</p>
    <nav class="morph-contents" aria-label="In this article">
      <a href="#saved-surfaces">The saved surfaces</a>
      <a href="#signed-distance">Signed distance</a>
      <a href="#field-blend">Blending</a>
      <a href="#marching-cubes">Marching Cubes</a>
      <a href="#missing-midpoint">When the midpoint disappears</a>
      <a href="#reading-the-recording">Reading the recording</a>
    </nav>

    <section id="saved-surfaces">
      <h2>Follow the saved surfaces</h2>
      <p>Model Morpher started as a small Python prototype for a neuroscience timeline. I wanted to load two meshes and scroll through the shapes in between. The awkward bit is deciding what to do with the vertices. Take a point on one of the curved arms of the dentate gyrus. Where should it end up on the whole brain? You could give both files the same number of vertices and pair them in order, but changing the order in one file would change the entire morph.</p>
      <p>I use a grid instead. Pick a spot in the box around the two meshes. For each shape, ask how far the spot is from the surface and whether it’s inside or outside. That gives me two numbers I can actually compare. Do the same at every spot on the grid and you can look for the surface at any blend weight. The viewer below shows the saved output after I centred and scaled each shape independently. Each frame has a fresh sample of vertices.</p>
      <figure class="morph-story" data-morph-story>
        <div class="morph-story__stage">
          <div class="morph-story__plate">
            <img data-morph-fallback src="/assets/portfolio/journey/morpher/f019.webp" width="1080" height="810" alt="The starting surface, with the curved arms of the mouse dentate gyrus in the recording’s fixed view.">
            <canvas data-morph-canvas hidden tabindex="0" aria-label="Saved Model Morpher point cloud. Use arrow keys to rotate and Home to reset the view.">The recording below shows the same saved surfaces.</canvas>
          </div>
          <div class="morph-story__controls" data-morph-controls hidden>
            <div class="morph-story__readout">
              <label for="morph-story-frame">Saved surface</label>
              <span data-morph-value>1 of 30 · t = 0</span>
            </div>
            <input id="morph-story-frame" type="range" min="1" max="30" value="1">
            <label class="morph-story__follow"><input type="checkbox" data-morph-follow> Follow scroll</label>
          </div>
        </div>
        <div class="morph-story__notes">
          <div class="morph-story__step" data-morph-step>
            <h3>The dentate gyrus</h3>
            <p>Look for the two curved arms at the start. The field here comes entirely from the dentate gyrus. Even this first frame went through the grid and back to a mesh.</p>
          </div>
          <div class="morph-story__step" data-morph-step>
            <h3>The intermediate shapes</h3>
            <p>Near halfway, the two fields have almost equal weight. I’d look at the silhouette here. The points themselves come from a new mesh at every step.</p>
          </div>
          <div class="morph-story__step" data-morph-step>
            <h3>The whole mouse brain</h3>
            <p>At the end, the whole brain supplies the entire field. If the two endpoints look surprisingly similar in size, that comes from the centring and scaling.</p>
          </div>
        </div>
        <figcaption>The starting still and the point clouds come from the same saved sequence. Atlas inputs from the Allen Mouse CCF via BrainGlobe. <a href="/assets/model-morpher/dentate-to-brain.mp4">Watch the recording</a>.</figcaption>
      </figure>
    </section>

    <section id="signed-distance">
      <h2>Turn each mesh into a signed distance field</h2>
      <p>I start with a closed mesh whose surface is <var>S</var>. Take a point <var>x</var> anywhere in the box. Find the closest point <var>y</var> on that surface and measure the distance between the two. The closest point might be in the middle of a triangle or on an edge. If I only checked vertices, a mesh with larger triangles could give me a different answer for the same surface.</p>
      <math display="block">
        <semantics>
          <mrow><mi mathvariant="normal">dist</mi><mo>(</mo><mi>x</mi><mo>,</mo><mi>S</mi><mo>)</mo><mo>=</mo><munder><mo>min</mo><mrow><mi>y</mi><mo>∈</mo><mi>S</mi></mrow></munder><mo>‖</mo><mi>x</mi><mo>−</mo><mi>y</mi><mo>‖</mo></mrow>
          <annotation encoding="application/x-tex">\operatorname{dist}(x,S)=\min_{y\in S}\lVert x-y\rVert</annotation>
        </semantics>
      </math>
      <p>I also need to know which side of the surface I’m on. In this convention, inside is negative, outside is positive, and the surface itself is zero. That gives a <strong>signed distance field</strong>, which is one number for every point in space. A sphere is the easiest case. Measure the distance to its centre <var>c</var> and subtract its radius <var>R</var>.</p>
      <math display="block">
        <semantics>
          <mrow><mi>d</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mo>‖</mo><mi>x</mi><mo>−</mo><mi>c</mi><mo>‖</mo><mo>−</mo><mi>R</mi></mrow>
          <annotation encoding="application/x-tex">d(x)=\lVert x-c\rVert-R</annotation>
        </semantics>
      </math>
      <p>You can check all three cases from the formula. At the centre you get minus the radius. One radius out you get zero, and two radii out you get plus the radius. The points where the field equals zero make up the surface. That set is usually called the <strong>zero level set</strong>.</p>
      <p>Finding the sign is messier for a triangle mesh. One approach is to shoot a ray from the point and count how many times it crosses the shell. An odd count means the point started inside, as long as the ray avoids ambiguous intersections such as hitting a vertex. A hole can give you the wrong count, which is one reason to repair the input mesh first. A repair can also change the boundary you’re about to measure.</p>
      <h3>Put both fields on the same grid</h3>
      <p>Once I’ve cleaned and scaled the meshes, I put one padded box around both. I use the same grid for each mesh, so entry 42 in one array is exactly the same spot as entry 42 in the other. The mesh files can use completely different vertices and triangles.</p>
      <p>For this run I used 128 samples on each axis. Across the whole box that is a little over two million distance queries per mesh.</p>
      <math display="block">
        <semantics>
          <mrow><msup><mn>128</mn><mn>3</mn></msup><mo>=</mo><mn>2,097,152</mn></mrow>
          <annotation encoding="application/x-tex">128^3=2{,}097{,}152</annotation>
        </semantics>
      </math>
      <p>There are 127 gaps between those 128 samples, so the spacing is the box length along that axis divided by 127. The box can have a different length in each direction. These are coordinates of the prepared meshes. The 25 µm figure belongs to the original atlas grid. If I double the number of samples in all three directions, I have eight times as many distances to compute. That can pick up more of the detail still present in the prepared mesh.</p>
    </section>

    <section id="field-blend">
      <h2>Blend fields at fixed positions</h2>
      <p>This is the bit the slider actually controls. At a fixed location <var>x</var>, I already have a signed distance for mesh A and a signed distance for mesh B. The weight <var>t</var> goes from 0 to 1. The closer it gets to 1, the more I use the value from B.</p>
      <math display="block">
        <semantics>
          <mrow>
            <msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>
            <mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><msub><mi>d</mi><mi>A</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo>
            <mo>+</mo><mi>t</mi><msub><mi>d</mi><mi>B</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo>
          </mrow>
          <annotation encoding="application/x-tex">f_t(x)=(1-t)d_A(x)+td_B(x)</annotation>
        </semantics>
      </math>
      <p>Say the point is two units inside A and two units outside B. The calculation for that point turns into</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><mo>(</mo><mn>−2</mn><mo>)</mo><mo>+</mo><mn>2</mn><mi>t</mi></mtd></mtr>
            <mtr><mtd></mtd><mtd><mo form="infix">=</mo><mn>−2</mn><mo>+</mo><mn>4</mn><mi>t</mi></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned} f_t(x)&amp;=(1-t)(-2)+2t\\ &amp;=-2+4t\end{aligned}</annotation>
        </semantics>
      </math>
      <p>A quarter of the way through, the value is −1 and the point is inside. Halfway through, the value is zero and the surface passes through it. Three quarters of the way through, the value is +1 and the point is outside. All three numbers are for the same location in the box. That’s what I find useful about thinking in fields. The boundary moves across the grid without me having to tell a vertex where to go.</p>
      <p>The crossing won’t always happen halfway. Put the point <var>a</var> units inside A and <var>b</var> units outside B. The values at the two ends of the blend are then minus <var>a</var> and plus <var>b</var>. Set the weighted sum to zero and solve for <var>t</var>.</p>
      <math display="block">
        <semantics>
          <mrow><mo form="prefix">−</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><mi>a</mi><mo>+</mo><mi>t</mi><mi>b</mi><mo>=</mo><mn>0</mn><mo>⟹</mo><mi>t</mi><mo>=</mo><mfrac><mi>a</mi><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow></mfrac></mrow>
          <annotation encoding="application/x-tex">-(1-t)a+tb=0\quad\Longrightarrow\quad t=\frac{a}{a+b}</annotation>
        </semantics>
      </math>
      <p>One unit inside A and three units outside B gives a crossing a quarter of the way through. Different parts of the shape can cross at different weights. If a point starts inside both shapes, both distances are negative, so the blend stays negative. The same logic keeps points that are outside both shapes positive.</p>
      <h3>Which quantity changes linearly?</h3>
      <p>Try two spheres with the same centre and radii 1 and 3. When I blend their fields, the distance to the shared centre stays the same. Only the radius I subtract changes. The halfway sphere has radius 2, so that example does what you might expect. But look at the volume.</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><mi>R</mi><mo>(</mo><mi>t</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mn>1</mn><mo>+</mo><mn>2</mn><mi>t</mi></mtd></mtr>
            <mtr><mtd><mi>V</mi><mo>(</mo><mi>t</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mfrac><mrow><mn>4</mn><mi>π</mi></mrow><mn>3</mn></mfrac><msup><mrow><mo>(</mo><mn>1</mn><mo>+</mo><mn>2</mn><mi>t</mi><mo>)</mo></mrow><mn>3</mn></msup></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}R(t)&amp;=1+2t\\V(t)&amp;=\frac{4\pi}{3}(1+2t)^3\end{aligned}</annotation>
        </semantics>
      </math>
      <p>Divide out the common sphere factor and the volumes are 1, 8 and 27 at the start, middle and end. The average of the first and last volumes is 14. So even in this simple case, an equal blend of the fields gives you something different from an equal blend of the volumes.</p>
      <p>The two sphere fields point in the same direction at every location where their gradients are defined. Other shapes can have gradients pointing in different directions. Averaging two unit vectors can make a shorter vector. The result can still have a perfectly good zero surface, but the field away from that surface doesn’t have to measure distance.</p>
      <p>There’s a similar point about speed. Take a line through a smooth part of the boundary and call the blended field on that line <var>F</var>(<var>s</var>, <var>t</var>). The crossing sits at coordinate <var>s</var>(<var>t</var>), where the field is zero. Differentiating that zero condition gives the following, as long as the spatial slope is nonzero.</p>
      <math display="block">
        <semantics>
          <mrow><mfrac><mrow><mi>d</mi><mi>s</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mo>−</mo><mfrac><mrow><mo>∂</mo><mi>F</mi><mo>/</mo><mo>∂</mo><mi>t</mi></mrow><mrow><mo>∂</mo><mi>F</mi><mo>/</mo><mo>∂</mo><mi>s</mi></mrow></mfrac></mrow>
          <annotation encoding="application/x-tex">\frac{ds}{dt}=-\frac{\partial F/\partial t}{\partial F/\partial s}</annotation>
        </semantics>
      </math>
      <p>On top is how fast the field changes when I turn the slider. That is the difference between the two input fields at the crossing. Underneath is how fast it changes as I move along the line. Both can change as the boundary moves. Equal steps of the slider can give very different amounts of movement on different parts of the same shape.</p>
      <p>I saved 30 frames, including both endpoints. That leaves 29 equal intervals. Start counting at zero and the weight for frame <var>k</var> is</p>
      <math display="block">
        <semantics>
          <mrow><msub><mi>t</mi><mi>k</mi></msub><mo>=</mo><mfrac><mi>k</mi><mn>29</mn></mfrac><mo>,</mo><mspace width="0.75em"></mspace><mi>k</mi><mo>=</mo><mn>0</mn><mo>,</mo><mn>1</mn><mo>,</mo><mo>…</mo><mo>,</mo><mn>29</mn></mrow>
          <annotation encoding="application/x-tex">t_k=\frac{k}{29},\qquad k=0,1,\ldots,29</annotation>
        </semantics>
      </math>
      <p>So the two central weights are 14/29 and 15/29. The exact halfway case I used in the maths sits between the two frames you can actually select.</p>
    </section>

    <section id="marching-cubes">
      <h2>Reconstruct a surface between samples</h2>
      <p>At this point I have a grid of values and I still need a mesh. Almost none of those numbers will be exactly zero, so I have to find the surface in between. Marching Cubes looks at the eight corners of a cell. If two corners on an edge have opposite signs, it estimates where the field crosses zero along that edge. It uses the pattern of signs at the corners to work out which crossings to join into triangles.</p>
      <figure class="morph-diagram">
        <img src="/assets/portfolio/morph-article/edge-crossing.webp" width="960" height="540" loading="lazy" alt="A line runs from value minus one at the start of a grid edge to plus three at its end. It crosses zero at one quarter of the edge length.">
        <figcaption>Worked example along one grid edge. The line is the interpolation between the two solid sample points. The open marker is the estimated crossing.</figcaption>
      </figure>
      <p>Take the edge in the figure. The first end gives −1 and the other gives +3. Let <var>s</var> be the fraction of the way from the first to the second. The estimated value on the edge is</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><mi>g</mi><mo>(</mo><mi>s</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>s</mi><mo>)</mo><mo>(</mo><mn>−1</mn><mo>)</mo><mo>+</mo><mn>3</mn><mi>s</mi></mtd></mtr>
            <mtr><mtd></mtd><mtd><mo form="infix">=</mo><mn>−1</mn><mo>+</mo><mn>4</mn><mi>s</mi></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}g(s)&amp;=(1-s)(-1)+3s\\&amp;=-1+4s\end{aligned}</annotation>
        </semantics>
      </math>
      <math display="block">
        <semantics>
          <mrow><mi>g</mi><mo>(</mo><mi>s</mi><mo>)</mo><mo>=</mo><mn>0</mn><mo>⟹</mo><mi>s</mi><mo>=</mo><mfrac><mn>1</mn><mn>4</mn></mfrac></mrow>
          <annotation encoding="application/x-tex">g(s)=0\quad\Longrightarrow\quad s=\frac14</annotation>
        </semantics>
      </math>
      <p>So the zero is a quarter of the way along the edge. There are two blends here and it’s easy to mix them up. Turning the slider changes <var>t</var> at a fixed point in space. Finding the triangle changes <var>s</var> along an edge with <var>t</var> fixed. Same calculation, different thing moving.</p>
      <p>The calculation can only use what I sampled. A thin piece of the shape can sit between grid points with all nearby corners outside it. With no sign change in the samples, there’s nothing for Marching Cubes to follow. A finer grid can help, at the cost of more queries and memory. Then I clean and smooth the triangles, which can change a thin feature again. If a branch disappears, I’d check those stages before assuming it was the blend itself.</p>
      <h3>Why the endpoint is a reconstruction too</h3>
      <p>At the start of the slider the blend gives me A’s field. The continuous version of that field is zero on the prepared input surface. In the code I multiply the sampled values by a positive factor before extraction. The sign stays the same and the factor cancels when I solve for the position of a zero crossing. Even at this endpoint, the shape has still been through sampling, triangle extraction and cleanup. I can recognise the same outline even though the triangles are different from the ones in the file.</p>
      <p><a href="https://github.com/byjasonwang/model-morpher/blob/f14ee067ae183318c033a88ad313b0e36b03d445/morphing/framer.py">See the capture’s interpolation code</a> · <a href="https://academy.cba.mit.edu/classes/scanning_printing/MarchingCubes.pdf">Read the original Marching Cubes paper (PDF)</a>.</p>
    </section>

    <section id="missing-midpoint">
      <h2>Two spheres can have no halfway surface</h2>
      <p>Here’s the example I’d use to check what this method actually promises. Take a sphere of radius 1 on the left and an identical sphere on the right, with their centres four units apart. If I move the centre from left to right, there’s an obvious halfway result. It’s the same sphere in the middle. What happens if I average the two fields instead?</p>
      <figure class="morph-diagram">
        <img src="/assets/portfolio/morph-article/disjoint-spheres.webp" width="960" height="660" loading="lazy" alt="An axial slice shows unit spheres centred at minus two and plus two. The averaged signed distance along the axis is at least plus one everywhere, so the curve never touches the zero line.">
        <figcaption>Analytic example in arbitrary units. The circles are axial slices through the two input spheres. The lower plot evaluates their equal-weight blend along the line through their centres.</figcaption>
      </figure>
      <p>Pick any point <var>x</var>. Call its distances from the two centres <var>r</var><sub>A</sub> and <var>r</var><sub>B</sub>. Going from one centre via <var>x</var> to the other centre takes at least four units, by the triangle inequality. Each sphere’s signed distance is its centre distance minus 1. Put those facts together and the halfway field is</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><msub><mi>f</mi><mrow><mn>1</mn><mo lspace="0em" rspace="0em">/</mo><mn>2</mn></mrow></msub><mo>(</mo><mi>x</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mfrac><mrow><msub><mi>r</mi><mi>A</mi></msub><mo>+</mo><msub><mi>r</mi><mi>B</mi></msub></mrow><mn>2</mn></mfrac><mo>−</mo><mn>1</mn></mtd></mtr>
            <mtr><mtd></mtd><mtd><mo form="infix">≥</mo><mfrac><mn>4</mn><mn>2</mn></mfrac><mo>−</mo><mn>1</mn><mo>=</mo><mn>1</mn></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}f_{1/2}(x)&amp;=\frac{r_A+r_B}{2}-1\\&amp;\geq\frac42-1=1\end{aligned}</annotation>
        </semantics>
      </math>
      <p>That applies everywhere in 3D, including points away from the line in the figure. The field never gets to zero. I could make the grid as fine as I like and there would still be no halfway surface to extract.</p>
      <p>I’ve kept the two spheres apart on purpose. Centring the inputs independently, as I did for the atlas recording, would remove that particular difference. The point of the example is that the blend itself can change which pieces and holes survive. Resampling would help if I’d just missed a sign change. Here the sign change never existed.</p>
    </section>

    <section id="reading-the-recording">
      <h2>What to look for in the recording</h2>
      <p>Pick a frame near the middle and compare the outline with the two ends. Then rotate it. A gap you can see from the front might look different from the side. The initial camera and scale are shared across all the frames. I’m showing 2,048 sampled vertices per mesh, so how tightly the dots bunch up depends partly on which vertices were sampled. There’s no dot you can follow from the first cloud to the last.</p>
      <p>If I wanted to see whether a thin branch was really stable under this method, I’d keep the inputs, alignment and blend weight fixed and change the grid spacing. Then I’d check the surface against a finer reference and count the connected pieces before and after smoothing. That would tell me how sensitive the output is to those choices. Following the same tissue through development would require anatomical data and a way to match it across observations.</p>
      <p>What I have here is a geometric transition I can inspect frame by frame. The <a href="/assets/portfolio/model-morpher-capture.json">capture settings</a> and <a href="/assets/model-morpher/morph-cloud-source.json">point-cloud source record</a> show what went into it. The <a href="https://github.com/byjasonwang/model-morpher">Model Morpher repository</a> has the full pipeline.</p>
    </section>
  </div>
  <script type="module" src="/assets/portfolio/morph-article.js"></script>
`;
