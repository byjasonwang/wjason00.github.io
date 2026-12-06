export const modelMorpherBody = String.raw`
  <link rel="stylesheet" href="/assets/portfolio/morph-article.css">
  <div class="morph-article">
    <p class="morph-reading-time">About 13 minutes</p>
    <nav class="morph-contents" aria-label="In this article">
      <a href="#saved-surfaces">The saved surfaces</a>
      <a href="#signed-distance">Signed distance</a>
      <a href="#field-blend">Blending</a>
      <a href="#marching-cubes">Marching Cubes</a>
      <a href="#what-changes">Volume and speed</a>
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
      <p>To turn a grid index into a position, start at the lower edge of the box and add one grid spacing per index. Along one axis, call the lower edge <var>x</var><sub>min</sub>, its length <var>L</var> and the number of samples <var>N</var>. The spacing <var>h</var> uses the number of <em>gaps</em> between the samples.</p>
      <math display="block">
        <semantics>
          <mrow><mi>h</mi><mo>=</mo><mfrac><mi>L</mi><mrow><mi>N</mi><mo>−</mo><mn>1</mn></mrow></mfrac><mo>,</mo><mspace width="0.75em"></mspace><msub><mi>x</mi><mi>i</mi></msub><mo>=</mo><msub><mi>x</mi><mtext>min</mtext></msub><mo>+</mo><mi>i</mi><mi>h</mi></mrow>
          <annotation encoding="application/x-tex">h=\frac{L}{N-1},\qquad x_i=x_{\min}+ih</annotation>
        </semantics>
      </math>
      <p>I count from zero, so the first sample is at the lower edge and the last one lands at the upper edge after 127 gaps. I do this along all three axes. The box can have a different length in each direction. These spacings are in the coordinates of the prepared meshes. The 25 µm figure belongs to the original atlas grid. Doubling the number of samples on each axis costs eight times as many distance queries and can pick up more of the detail still present in the prepared mesh.</p>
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
      <p>Once I fix the weight, I’m looking for the set of locations where the blend is zero. Call that set <var>S</var><sub>t</sub>. A negative value is on the inside of the blend and a positive value is on the outside.</p>
      <math display="block">
        <semantics>
          <mrow><msub><mi>S</mi><mi>t</mi></msub><mo>=</mo><mo>{</mo><mi>x</mi><mo>∣</mo><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mn>0</mn><mo>}</mo></mrow>
          <annotation encoding="application/x-tex">S_t=\{x\mid f_t(x)=0\}</annotation>
        </semantics>
      </math>
      <h3>Work it through on one line through two spheres</h3>
      <p>Take two spheres with the same centre, with radii 1 and 3. I’ll use them at those sizes to keep the maths easy to check. The atlas meshes in the viewer were centred and scaled beforehand. For this example, <var>x</var> is a single coordinate on a line through the common centre. The centre is at zero, so the distance to it is the absolute value of <var>x</var>. Subtract the appropriate radius to get each signed distance.</p>
      <math display="block">
        <semantics>
          <mrow><msub><mi>d</mi><mi>A</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mo>|</mo><mi>x</mi><mo>|</mo><mo>−</mo><mn>1</mn><mo>,</mo><mspace width="0.65em"></mspace><msub><mi>d</mi><mi>B</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mo>|</mo><mi>x</mi><mo>|</mo><mo>−</mo><mn>3</mn></mrow>
          <annotation encoding="application/x-tex">d_A(x)=|x|-1,\qquad d_B(x)=|x|-3</annotation>
        </semantics>
      </math>
      <p>Suppose two neighbouring grid samples along the right half of the line sit at 1 and 5. I set the slider halfway, so I average each row. The first sample ends up inside the blended shape and the second stays outside. That’s enough to tell me the new surface crosses somewhere on the edge between them.</p>
      <table class="morph-samples">
        <caption>Signed distances along one edge at equal blend weight, in arbitrary units</caption>
        <thead><tr><th scope="col">Position</th><th scope="col">Sphere A</th><th scope="col">Sphere B</th><th scope="col">Blend</th></tr></thead>
        <tbody><tr><th scope="row">1</th><td>0</td><td>−2</td><td>−1</td></tr><tr><th scope="row">5</th><td>4</td><td>2</td><td>3</td></tr></tbody>
      </table>
      <p>Now pick the unsampled point at 2. It starts one unit outside A and ends one unit inside B. For this calculation I’m keeping the position fixed and moving the slider.</p>
      <math display="block">
        <semantics>
          <mrow><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mn>2</mn><mo>)</mo><mo>=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><mo>−</mo><mi>t</mi><mo>=</mo><mn>1</mn><mo>−</mo><mn>2</mn><mi>t</mi></mrow>
          <annotation encoding="application/x-tex">f_t(2)=(1-t)-t=1-2t</annotation>
        </semantics>
      </math>
      <p>A quarter of the way through, I get +0.5 and the point is outside. Halfway through, the value is zero and the surface reaches that point. Three quarters of the way through, I get −0.5 and the point is inside. I’ll use the two sampled values above to recover this same crossing when I build the mesh.</p>
      <p>The crossing weight depends on where I stand. If the point is <var>a</var> units outside A and <var>b</var> units inside B, its two signed distances are plus <var>a</var> and minus <var>b</var>. Setting the blend to zero gives</p>
      <math display="block">
        <semantics>
          <mrow><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><mi>a</mi><mo>−</mo><mi>t</mi><mi>b</mi><mo>=</mo><mn>0</mn><mo>⟹</mo><mi>t</mi><mo>=</mo><mfrac><mi>a</mi><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow></mfrac></mrow>
          <annotation encoding="application/x-tex">(1-t)a-tb=0\quad\Longrightarrow\quad t=\frac{a}{a+b}</annotation>
        </semantics>
      </math>
      <p>At position 1.5, for example, the point is 0.5 units outside A and 1.5 units inside B, so the surface reaches it a quarter of the way through the blend. If a point starts inside both shapes, both distances are negative and the blend stays negative. Points outside both stay positive.</p>
      <p>I saved 30 frames, including both endpoints. That leaves 29 equal intervals. Start counting at zero and the weight for frame <var>k</var> is</p>
      <math display="block">
        <semantics>
          <mrow><msub><mi>t</mi><mi>k</mi></msub><mo>=</mo><mfrac><mi>k</mi><mn>29</mn></mfrac><mo>,</mo><mspace width="0.75em"></mspace><mi>k</mi><mo>=</mo><mn>0</mn><mo>,</mo><mn>1</mn><mo>,</mo><mo>…</mo><mo>,</mo><mn>29</mn></mrow>
          <annotation encoding="application/x-tex">t_k=\frac{k}{29},\qquad k=0,1,\ldots,29</annotation>
        </semantics>
      </math>
      <p>The viewer counts from one, so the two central weights, 14/29 and 15/29, appear at positions 15 and 16 on the slider. The exact halfway case I used in the maths sits between them.</p>
    </section>

    <section id="marching-cubes">
      <h2>Reconstruct a surface between samples</h2>
      <p>At this point I have a grid of values and I still need a mesh. Almost none of those numbers will be exactly zero, so I have to find the surface in between. Marching Cubes looks at the eight corners of a cell. If two corners on an edge have opposite signs, it estimates where the field crosses zero along that edge. It uses the pattern of signs at the corners to work out which crossings to join into triangles.</p>
      <figure class="morph-diagram">
        <img src="/assets/portfolio/morph-article/edge-crossing.webp" width="960" height="540" loading="lazy" alt="A line runs from value minus one at the start of a grid edge to plus three at its end. It crosses zero at one quarter of the edge length.">
        <figcaption>The two values from the table, with the slider held halfway. The horizontal axis is the fraction along the edge from position 1 to position 5. The open marker shows where the field reaches zero.</figcaption>
      </figure>
      <p>Back to those two samples at 1 and 5. The grid tells me the field is −1 and +3 at the two ends. I’ll call those values <var>g</var><sub>0</sub> and <var>g</var><sub>1</sub>. The slider stays halfway through the blend. Now <var>s</var> describes how far I walk along the edge, from 0 at the first end to 1 at the second. I approximate the field along that edge with a straight line.</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><mi>g</mi><mo>(</mo><mi>s</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>s</mi><mo>)</mo><msub><mi>g</mi><mn>0</mn></msub><mo>+</mo><mi>s</mi><msub><mi>g</mi><mn>1</mn></msub></mtd></mtr>
            <mtr><mtd></mtd><mtd><mo form="infix">=</mo><msub><mi>g</mi><mn>0</mn></msub><mo>+</mo><mi>s</mi><mo>(</mo><msub><mi>g</mi><mn>1</mn></msub><mo>−</mo><msub><mi>g</mi><mn>0</mn></msub><mo>)</mo></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}g(s)&amp;=(1-s)g_0+sg_1\\&amp;=g_0+s(g_1-g_0)\end{aligned}</annotation>
        </semantics>
      </math>
      <p>Set the field to zero. I need a rise of 1 from the negative end out of a total rise of 4, so the crossing is a quarter of the way along.</p>
      <math display="block">
        <semantics>
          <mrow><mi>s</mi><mo>=</mo><mfrac><mrow><mo>−</mo><msub><mi>g</mi><mn>0</mn></msub></mrow><mrow><msub><mi>g</mi><mn>1</mn></msub><mo>−</mo><msub><mi>g</mi><mn>0</mn></msub></mrow></mfrac><mo>=</mo><mfrac><mn>1</mn><mrow><mn>3</mn><mo>−</mo><mo>(</mo><mn>−1</mn><mo>)</mo></mrow></mfrac><mo>=</mo><mfrac><mn>1</mn><mn>4</mn></mfrac></mrow>
          <annotation encoding="application/x-tex">s=\frac{-g_0}{g_1-g_0}=\frac{1}{3-(-1)}=\frac14</annotation>
        </semantics>
      </math>
      <p>The edge covers four units in space. A quarter of four is one, so I move one unit from the sample at 1 and place the vertex at 2. In 3D I use the same fraction with the three coordinates of each end, written as vectors <var>p</var><sub>0</sub> and <var>p</var><sub>1</sub>.</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><mi>x</mi></mtd><mtd><mo form="infix">=</mo><mn>1</mn><mo>+</mo><mfrac><mn>1</mn><mn>4</mn></mfrac><mo>(</mo><mn>5</mn><mo>−</mo><mn>1</mn><mo>)</mo><mo>=</mo><mn>2</mn></mtd></mtr>
            <mtr><mtd><mi mathvariant="bold">p</mi></mtd><mtd><mo form="infix">=</mo><msub><mi mathvariant="bold">p</mi><mn>0</mn></msub><mo>+</mo><mi>s</mi><mo>(</mo><msub><mi mathvariant="bold">p</mi><mn>1</mn></msub><mo>−</mo><msub><mi mathvariant="bold">p</mi><mn>0</mn></msub><mo>)</mo></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}x&amp;=1+\frac14(5-1)=2\\\mathbf p&amp;=\mathbf p_0+s(\mathbf p_1-\mathbf p_0)\end{aligned}</annotation>
        </semantics>
      </math>
      <p>That’s the same position we found by moving the slider at a fixed point. In the first calculation I fixed <var>x</var> and changed the blend weight <var>t</var>. In the second I fixed <var>t</var> and moved a fraction <var>s</var> along an edge. Here the field is straight along the edge, so the interpolation gives the exact crossing. On a real mesh it’s an estimate from the samples.</p>
      <details class="morph-check">
        <summary>What if I move the slider to three quarters?</summary>
        <p>The two samples become −1.5 and +2.5. The rise to zero is 1.5 out of 4, so the crossing is three eighths of the way along the same edge. That puts the surface at position 2.5, still between the same two grid samples.</p>
      </details>
      <p>The calculation can only use what I sampled. A thin piece of the shape can sit between grid points with all nearby corners outside it. With no sign change in the samples, there’s nothing for Marching Cubes to follow. A finer grid can help, at the cost of more queries and memory. Then I clean and smooth the triangles, which can change a thin feature again. If a branch disappears, I’d check those stages before assuming it was the blend itself.</p>
      <h3>Why the endpoint is a reconstruction too</h3>
      <p>At the start of the slider the blend gives me A’s field. The continuous version of that field is zero on the prepared input surface. In the code I multiply the sampled values by the same positive factor, <var>λ</var>, before extraction. It keeps the signs and cancels out of the crossing calculation.</p>
      <math display="block">
        <semantics>
          <mrow><mfrac><mrow><mo>−</mo><mi>λ</mi><msub><mi>g</mi><mn>0</mn></msub></mrow><mrow><mi>λ</mi><msub><mi>g</mi><mn>1</mn></msub><mo>−</mo><mi>λ</mi><msub><mi>g</mi><mn>0</mn></msub></mrow></mfrac><mo>=</mo><mfrac><mrow><mo>−</mo><msub><mi>g</mi><mn>0</mn></msub></mrow><mrow><msub><mi>g</mi><mn>1</mn></msub><mo>−</mo><msub><mi>g</mi><mn>0</mn></msub></mrow></mfrac></mrow>
          <annotation encoding="application/x-tex">\frac{-\lambda g_0}{\lambda g_1-\lambda g_0}=\frac{-g_0}{g_1-g_0}</annotation>
        </semantics>
      </math>
      <p>Even at this endpoint, the shape has been through sampling, triangle extraction and cleanup. I can recognise the same outline even though the triangles are different from the ones in the file.</p>
      <p><a href="https://github.com/byjasonwang/model-morpher/blob/f14ee067ae183318c033a88ad313b0e36b03d445/morphing/framer.py">See the capture’s interpolation code</a> · <a href="https://academy.cba.mit.edu/classes/scanning_printing/MarchingCubes.pdf">Read the original Marching Cubes paper (PDF)</a>.</p>
    </section>

    <section id="what-changes">
      <h2>What changes as the weight increases?</h2>
      <h3>Which quantity changes linearly?</h3>
      <p>Our two spheres share a centre. The weights always sum to one, so blending leaves the distance from that centre alone. All that changes is the radius I subtract. I get the effective radius by weighting 1 and 3, then I can put that into the sphere volume formula.</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><mi>R</mi><mo>(</mo><mi>t</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><mo>⋅</mo><mn>1</mn><mo>+</mo><mi>t</mi><mo>⋅</mo><mn>3</mn><mo>=</mo><mn>1</mn><mo>+</mo><mn>2</mn><mi>t</mi></mtd></mtr>
            <mtr><mtd><mi>V</mi><mo>(</mo><mi>t</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mfrac><mrow><mn>4</mn><mi>π</mi></mrow><mn>3</mn></mfrac><msup><mrow><mo>(</mo><mn>1</mn><mo>+</mo><mn>2</mn><mi>t</mi><mo>)</mo></mrow><mn>3</mn></msup></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}R(t)&amp;=(1-t)\cdot 1+t\cdot3=1+2t\\V(t)&amp;=\frac{4\pi}{3}(1+2t)^3\end{aligned}</annotation>
        </semantics>
      </math>
      <p>The radius goes 1, 2, 3. Divide the volumes by the common factor of four thirds pi and they go 1, 8, 27. The average of 1 and 27 is 14, well above 8. The equally spaced slider steps give equal changes in radius in this example. The volume grows faster as the sphere gets larger.</p>
      <h3>When does the blend still measure distance?</h3>
      <p>A true signed distance field changes by one unit per unit of movement in its steepest direction, wherever it’s differentiable. The <em>gradient</em> points in that direction and has length one. Call the two unit gradients <strong>n</strong><sub>A</sub> and <strong>n</strong><sub>B</sub>, and call the angle between them <var>θ</var>. Differentiating the blend at a fixed weight gives a weighted sum of those directions.</p>
      <math display="block">
        <semantics>
          <mrow><mo>∇</mo><msub><mi>f</mi><mi>t</mi></msub><mo>=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><msub><mi mathvariant="bold">n</mi><mi>A</mi></msub><mo>+</mo><mi>t</mi><msub><mi mathvariant="bold">n</mi><mi>B</mi></msub></mrow>
          <annotation encoding="application/x-tex">\nabla f_t=(1-t)\mathbf n_A+t\mathbf n_B</annotation>
        </semantics>
      </math>
      <p>Square the length with a dot product. The two squared terms come from the lengths of the original unit vectors. The cross-term measures how much they point the same way.</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><msup><mrow><mo>‖</mo><mo>∇</mo><msub><mi>f</mi><mi>t</mi></msub><mo>‖</mo></mrow><mn>2</mn></msup></mtd><mtd><mo form="infix">=</mo><msup><mrow><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo></mrow><mn>2</mn></msup><mo>+</mo><msup><mi>t</mi><mn>2</mn></msup></mtd></mtr>
            <mtr><mtd></mtd><mtd><mo form="infix">+</mo><mn>2</mn><mi>t</mi><mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><mi>cos</mi><mi>θ</mi></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}\lVert\nabla f_t\rVert^2&amp;=(1-t)^2+t^2\\&amp;\quad+2t(1-t)\cos\theta\end{aligned}</annotation>
        </semantics>
      </math>
      <p>For the concentric spheres, both gradients point straight away from the same centre. They agree, so the cross-term brings the squared length back to one. If the gradients are at right angles, the cross-term is zero and a half-and-half blend gives a squared length of one half. That’s already enough to show that the blend can fail to measure distance, even though I can still look for its zero surface. <a href="https://publications.ri.cmu.edu/storage/publications/2023/01/sxin_phd_ri_2022-1.pdf#page=37">Why a signed distance field has a unit gradient (PDF)</a>.</p>
      <h3>How fast does the surface move?</h3>
      <p>Take a line through a smooth part of the boundary. Call the position along it <var>u</var> and the blended field on that line <var>F</var>(<var>u</var>, <var>t</var>). The boundary is at <var>u</var>(<var>t</var>), the position where the field is zero. As I move the slider, that value must stay zero even though the position changes. The chain rule splits the change into the part from moving along the line and the part from changing the weight.</p>
      <math display="block">
        <semantics>
          <mrow><mn>0</mn><mo>=</mo><mfrac><mrow><mo>∂</mo><mi>F</mi></mrow><mrow><mo>∂</mo><mi>u</mi></mrow></mfrac><mfrac><mrow><mi>d</mi><mi>u</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>+</mo><mfrac><mrow><mo>∂</mo><mi>F</mi></mrow><mrow><mo>∂</mo><mi>t</mi></mrow></mfrac></mrow>
          <annotation encoding="application/x-tex">0=\frac{\partial F}{\partial u}\frac{du}{dt}+\frac{\partial F}{\partial t}</annotation>
        </semantics>
      </math>
      <p>Solving for how fast the crossing moves gives this ratio, as long as the spatial slope in the denominator is nonzero. I evaluate both slopes at the crossing.</p>
      <math display="block">
        <semantics>
          <mrow><mfrac><mrow><mi>d</mi><mi>u</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mo>−</mo><mfrac><mrow><mo>∂</mo><mi>F</mi><mo>/</mo><mo>∂</mo><mi>t</mi></mrow><mrow><mo>∂</mo><mi>F</mi><mo>/</mo><mo>∂</mo><mi>u</mi></mrow></mfrac></mrow>
          <annotation encoding="application/x-tex">\frac{du}{dt}=-\frac{\partial F/\partial t}{\partial F/\partial u}</annotation>
        </semantics>
      </math>
      <p>To get the numerator, hold the location fixed and differentiate the original blend. The value rises with the slider if the signed distance to B is larger, even when both distances are negative.</p>
      <math display="block">
        <semantics>
          <mrow><mfrac><mrow><mo>∂</mo><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo></mrow><mrow><mo>∂</mo><mi>t</mi></mrow></mfrac><mo>=</mo><msub><mi>d</mi><mi>B</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>−</mo><msub><mi>d</mi><mi>A</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo></mrow>
          <annotation encoding="application/x-tex">\frac{\partial f_t(x)}{\partial t}=d_B(x)-d_A(x)</annotation>
        </semantics>
      </math>
      <p>For the right side of the two concentric spheres, the field is the position minus the current radius. Moving one unit to the right adds one to the field. Moving the slider by one full unit subtracts two. Those are the two slopes in the ratio.</p>
      <math display="block">
        <semantics>
          <mrow><mfrac><mrow><mi>d</mi><mi>u</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mo>−</mo><mfrac><mn>−2</mn><mn>1</mn></mfrac><mo>=</mo><mn>2</mn></mrow>
          <annotation encoding="application/x-tex">\frac{du}{dt}=-\frac{-2}{1}=2</annotation>
        </semantics>
      </math>
      <p>That matches the two-unit increase in radius from 1 to 3. On a more complicated shape, either slope can change as the surface moves. So the same turn of the slider can move one part of the outline further than another. This is movement along the chosen line per change in blend weight. Where the gradient is nonzero, choose the line perpendicular to the surface in the direction of increasing field value. The slope along that line is the gradient’s length, giving the signed speed perpendicular to the surface.</p>
      <math display="block">
        <semantics>
          <mrow><msub><mi>v</mi><mtext>normal</mtext></msub><mo>=</mo><mfrac><mrow><msub><mi>d</mi><mi>A</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>−</mo><msub><mi>d</mi><mi>B</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo></mrow><mrow><mo>‖</mo><mo>∇</mo><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>‖</mo></mrow></mfrac></mrow>
          <annotation encoding="application/x-tex">v_{\mathrm{normal}}=\frac{d_A(x)-d_B(x)}{\lVert\nabla f_t(x)\rVert}</annotation>
        </semantics>
      </math>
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
      <h3>Which blend weights have no zero anywhere?</h3>
      <p>The halfway calculation gives one frame. To find the whole range, use the smaller of the two weights, which I’ll call <var>m</var>. Both centre distances are non-negative, so their weighted sum is at least <var>m</var> times their ordinary sum. The sum of the distances is at least four, as before.</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><mi>m</mi></mtd><mtd><mo form="infix">=</mo><mi>min</mi><mo>(</mo><mi>t</mi><mo>,</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo></mtd></mtr>
            <mtr><mtd><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo></mtd><mtd><mo form="infix">≥</mo><mi>m</mi><mo>(</mo><msub><mi>r</mi><mi>A</mi></msub><mo>+</mo><msub><mi>r</mi><mi>B</mi></msub><mo>)</mo><mo>−</mo><mn>1</mn></mtd></mtr>
            <mtr><mtd></mtd><mtd><mo form="infix">≥</mo><mn>4</mn><mi>m</mi><mo>−</mo><mn>1</mn></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}m&amp;=\min(t,1-t)\\f_t(x)&amp;\ge m(r_A+r_B)-1\\&amp;\ge 4m-1\end{aligned}</annotation>
        </semantics>
      </math>
      <p>That bound is exact. Stand at the centre of the sphere with the larger weight. The centre distance for that sphere is zero, and the other centre is four units away and carries the smaller weight. That gives the minimum. There’s nowhere for a zero to be precisely when both weights exceed one quarter.</p>
      <math display="block">
        <semantics>
          <mtable displaystyle="true" columnalign="right left" columnspacing="0">
            <mtr><mtd><munder><mo>min</mo><mi>x</mi></munder><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo></mtd><mtd><mo form="infix">=</mo><mn>4</mn><mi>min</mi><mo>(</mo><mi>t</mi><mo>,</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><mo>−</mo><mn>1</mn></mtd></mtr>
            <mtr><mtd><munder><mo>min</mo><mi>x</mi></munder><msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>&gt;</mo><mn>0</mn></mtd><mtd><mo form="infix">⟺</mo><mfrac><mn>1</mn><mn>4</mn></mfrac><mo>&lt;</mo><mi>t</mi><mo>&lt;</mo><mfrac><mn>3</mn><mn>4</mn></mfrac></mtd></mtr>
          </mtable>
          <annotation encoding="application/x-tex">\begin{aligned}\min_x f_t(x)&amp;=4\min(t,1-t)-1\\\min_x f_t(x)&gt;0&amp;\iff\frac14&lt;t&lt;\frac34\end{aligned}</annotation>
        </semantics>
      </math>
      <p>At exactly one quarter or three quarters, the zero set is the single centre of the sphere with the larger weight. The surface has collapsed to a point. Below one quarter or above three quarters the minimum is negative and the field is positive far away, so there must be a zero in between.</p>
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
