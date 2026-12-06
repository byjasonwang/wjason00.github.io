export const modelMorpherBody = `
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
      <p>A triangle mesh gives you points and a list of faces connecting them. To interpolate its vertices directly, you would first have to decide which point in the dentate gyrus should travel to which point on the whole brain. The files give you no such mapping. Even if you resampled both meshes to give them the same vertex count, pairing points by their order in the file would make the result depend on an arbitrary numbering.</p>
      <p>Model Morpher asks a different question. At a fixed point in space, how far away is each surface, and which side of it are we on? The answer is a number for each mesh. Once both meshes are represented in those terms, the numbers can be blended at the same locations. The viewer shows a geometric blend between independently centred and scaled shapes. Each frame supplies a fresh sample of vertices.</p>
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
            <p>At <var>t</var> = 0, the field comes entirely from the dentate gyrus. Notice the two curved arms. This endpoint is already a reconstruction from grid samples of the prepared mesh.</p>
          </div>
          <div class="morph-story__step" data-morph-step>
            <h3>The intermediate shapes</h3>
            <p>Near <var>t</var> = 0.5, both fields have nearly equal weight. Watch the changing silhouette. Every displayed frame has its own extracted mesh and its own vertex sample.</p>
          </div>
          <div class="morph-story__step" data-morph-step>
            <h3>The whole mouse brain</h3>
            <p>At <var>t</var> = 1, the field comes entirely from the whole brain. Both endpoints have been centred and scaled. Their apparent sizes here reflect that preparation.</p>
          </div>
        </div>
        <figcaption>The starting still and the point clouds come from the same saved sequence. Atlas inputs from the Allen Mouse CCF via BrainGlobe. <a href="/assets/model-morpher/dentate-to-brain.mp4">Watch the recording</a>.</figcaption>
      </figure>
    </section>

    <section id="signed-distance">
      <h2>Turn each mesh into a signed distance field</h2>
      <p>Take one closed mesh with surface <var>S</var> and choose a point <var>x</var> in 3D. The ordinary distance to the surface is the shortest distance from <var>x</var> to any point on <var>S</var>. The closest point can lie in a triangle’s interior or on an edge. Measuring only to the vertices would make the answer depend on how densely the surface was triangulated.</p>
      <p>Give the distance a negative sign inside the mesh and a positive sign outside. On the surface the distance is zero. This defines a <strong>signed distance field</strong>, one number for every point in space. For a sphere of radius <var>R</var> centred at <var>c</var>, the expression is <var>d</var>(<var>x</var>) = ‖<var>x</var> − <var>c</var>‖ − <var>R</var>. At the centre the value is −<var>R</var>. At a point twice the radius from the centre it is +<var>R</var>. The surface is the set of points whose field value is zero, also called the <strong>zero level set</strong>.</p>
      <p>For a mesh, the nearest point calculation gives the magnitude. The sign also needs a well-defined interior. One way to classify a point is to cast a ray from it and count how many times the ray crosses a closed shell. An odd number of crossings puts the point inside, for an ordinary ray that avoids degeneracies. A hole can change the parity of the count. Mesh preparation and repair help, but a patch that closes a hole may itself change the surface being sampled.</p>
      <h3>Put both fields on the same grid</h3>
      <p>The implementation prepares the meshes, centres them and scales them to comparable sizes. It then puts a single padded box around the prepared inputs and samples both fields at the same coordinates. The analogous point in the two arrays is the same location in the box. No triangle or vertex index enters that pairing.</p>
      <p>The recorded run used 128 samples on each axis, or 2,097,152 positions per field. The spacing along each axis is the length of that side of the box divided by 127, because 128 samples span 127 gaps. The box can have different lengths along different axes. This numerical grid is in the prepared geometry’s coordinates. The source atlas’s 25 µm spacing describes a different grid, before mesh preparation. Doubling the number of samples along all three axes takes eight times as many samples and still cannot recover detail that was lost upstream.</p>
    </section>

    <section id="field-blend">
      <h2>Blend fields at fixed positions</h2>
      <p>Let <var>d</var><sub>A</sub>(<var>x</var>) and <var>d</var><sub>B</sub>(<var>x</var>) be the signed distances to the prepared meshes at location <var>x</var>. The weight <var>t</var> goes from 0 to 1 and changes the contribution of B.</p>
      <math display="block">
        <mrow>
          <msub><mi>f</mi><mi>t</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>
          <mo>(</mo><mn>1</mn><mo>−</mo><mi>t</mi><mo>)</mo><msub><mi>d</mi><mi>A</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo>
          <mo>+</mo><mi>t</mi><msub><mi>d</mi><mi>B</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo>
        </mrow>
      </math>
      <p>Follow one fixed point that sits two units inside A and two units outside B. Its value is −2 + 4<var>t</var>. At <var>t</var> = 0.25 it is −1 and the point is inside. At 0.5 the value is zero and the intermediate surface passes through it. At 0.75 it is +1 and the point is outside. The location never moved. We changed the weight and asked which side of the new surface that location falls on.</p>
      <p>For a point that is <var>a</var> units inside A and <var>b</var> units outside B, the equation for crossing is −(1 − <var>t</var>)<var>a</var> + <var>t</var><var>b</var> = 0. Solving gives <var>t</var> = <var>a</var> / (<var>a</var> + <var>b</var>). A point that is one unit inside A and three units outside B crosses at 0.25. Different positions can cross at different weights. A point that is strictly inside both shapes remains negative at every weight, while one strictly outside both stays positive.</p>
      <p>One case behaves exactly as intuition suggests. Take two spheres with the same centre and radii 1 and 3. Each field is distance to the centre minus its radius. Averaging the two fields subtracts 2, so the halfway surface is exactly a sphere of radius 2. The fields have the same gradient direction wherever the gradient is defined. For arbitrary shapes those directions can differ. Even where each input field changes at unit speed in its own steepest direction, averaging two different unit gradient vectors can give a vector shorter than one. The blend still defines a zero surface, but its value elsewhere need not be a distance to that surface.</p>
      <h3>Which quantity changes linearly?</h3>
      <p>In the concentric example the radius is 1 + 2<var>t</var>, so it grows by equal amounts per frame. Volume goes as the cube of the radius. After dividing each volume by 4π/3, the starting, halfway and final volumes are 1, 8 and 27. The mean of the endpoint volumes on that scale is 14. Even in the simplest case, averaging the fields and averaging the enclosed volumes give different answers.</p>
      <p>For a locally smooth boundary the same point can be made about speed. Along a straight line through the boundary, call its current coordinate <var>s</var>(<var>t</var>). It satisfies <var>f</var><sub>t</sub>(<var>s</var>(<var>t</var>)) = 0. Differentiating in <var>t</var> gives the crossing’s speed along that line as −(<var>d</var><sub>B</sub> − <var>d</var><sub>A</sub>) divided by the spatial slope of the blended field along the line, provided that slope is nonzero. The distances and slope are evaluated at the current crossing. Both can change as the crossing moves, so a constant change in weight can move different parts of the outline at different speeds.</p>
      <p>In the saved sequence the weights are equally spaced, including 0 and 1. With 30 frames that gives 29 intervals, so the two central weights are 14/29 and 15/29. The exact weight 0.5 in the worked example falls between them. The frames are indexed by blend weight, which tells you how the fields were combined.</p>
    </section>

    <section id="marching-cubes">
      <h2>Reconstruct a surface between samples</h2>
      <p>The grid gives a table of values, and most entries are away from zero. To turn that table back into triangles, Marching Cubes uses cells with eight corner samples. If two adjacent corners have opposite signs, the method estimates where the field crosses zero along the edge joining them. A lookup table for the signs at the corners tells it how to join crossings into triangles in the cell.</p>
      <figure class="morph-diagram">
        <img src="/assets/portfolio/morph-article/edge-crossing.webp" width="960" height="540" loading="lazy" alt="A line runs from value minus one at the start of a grid edge to plus three at its end. It crosses zero at one quarter of the edge length.">
        <figcaption>Worked example along one grid edge. The line is the interpolation between the two solid sample points. The open marker is the estimated crossing.</figcaption>
      </figure>
      <p>Suppose one end of an edge has a value of −1 and the other +3. At fraction <var>s</var> along that edge, the linear estimate is −1 + 4<var>s</var>. Setting that to zero gives <var>s</var> = 1/4. Earlier we varied <var>t</var> at one position to blend two fields. Here we fix <var>t</var> and vary <var>s</var> to estimate where the resulting surface cuts an edge. The two calculations use the same form of interpolation for different quantities.</p>
      <p>This estimate is limited by what the samples can see. A narrow piece of a surface can fall between grid points so that the nearby corners all look outside. There is then no observed sign change for the algorithm to follow. A finer grid can help reveal features that were present in the field, at the cost of more distance queries and memory. After extraction, Model Morpher cleans and smooths the triangles. The surface can change during input preparation, sampling, reconstruction and final mesh processing.</p>
      <h3>Why the endpoint is a reconstruction too</h3>
      <p>At <var>t</var> = 0 the formula returns the field for A exactly. The continuous field has its zero set on the surface from which it was measured. In the code, the sampled values are rescaled by a positive factor before extraction. That preserves their signs, and the factor cancels in the linear formula for the edge crossing. What limits the endpoint is the finite grid and the steps that come before and after it. In particular, the reconstructed mesh can use entirely different triangles from those in the input file. It is a useful picture of the prepared shape at the chosen resolution.</p>
      <p><a href="https://github.com/byjasonwang/model-morpher/blob/f14ee067ae183318c033a88ad313b0e36b03d445/morphing/framer.py">See the capture’s interpolation code</a> · <a href="https://academy.cba.mit.edu/classes/scanning_printing/MarchingCubes.pdf">Read the original Marching Cubes paper (PDF)</a>.</p>
    </section>

    <section id="missing-midpoint">
      <h2>Two spheres can have no halfway surface</h2>
      <p>Imagine using this field blend to move a sphere from left to right. Place two radius-one spheres four units apart, with centres at −2 and +2 along one axis. If you interpolate the centre, the halfway result is another radius-one sphere, centred at zero. Now try averaging the two signed distance fields at fixed positions, as Model Morpher does.</p>
      <figure class="morph-diagram">
        <img src="/assets/portfolio/morph-article/disjoint-spheres.webp" width="960" height="660" loading="lazy" alt="An axial slice shows unit spheres centred at minus two and plus two. The averaged signed distance along the axis is at least plus one everywhere, so the curve never touches the zero line.">
        <figcaption>Analytic example in arbitrary units. The circles are axial slices through the two input spheres. The lower plot evaluates their equal-weight blend along the line through their centres.</figcaption>
      </figure>
      <p>For any point <var>x</var>, let <var>r</var><sub>A</sub> and <var>r</var><sub>B</sub> be its distances from the two centres. The average of the signed distance fields is (<var>r</var><sub>A</sub> + <var>r</var><sub>B</sub>)/2 − 1. By the triangle inequality, going from the first centre to <var>x</var> and then to the second centre takes at least four units. So the average field is at least 4/2 − 1 = 1 everywhere in 3D, including away from the slice shown above. It has no zero anywhere, even with an infinitely fine grid.</p>
      <p>This example is about the interpolation rule itself. Finer sampling can reveal a sign change that the grid missed. Here there is no sign change to reveal. Centring the inputs independently would remove this particular difference in position, so the example describes the mathematical operator and is separate from the recorded atlas run. The same reasoning explains why the method gives no general guarantee that the number of connected pieces or holes survives a blend.</p>
    </section>

    <section id="reading-the-recording">
      <h2>What to look for in the recording</h2>
      <p>The saved atlas sequence is useful for seeing what the method does when the endpoints differ substantially. Use the slider to compare a frame near the middle with both endpoints. Look at the outline first, then rotate the cloud to see which gaps in the view came from looking at a 3D surface from one angle. The camera starts from the same view and scale for every frame. Each cloud shows 2,048 vertex samples from its own mesh, so point density reflects the display sampling as well as the surface. A dot in one frame has no assigned partner in the next.</p>
      <p>If you wanted to test whether a narrow branch is robust, the first comparison would keep the inputs, alignment and blend weight fixed and change only the grid spacing. You could compare the reconstructed surface to a finer reference and count connected components before and after smoothing. That would tell you about numerical sensitivity. To measure growth or locate corresponding tissue, you would need anatomical evidence and a way to align or track it across observations.</p>
      <p>The recording shows intermediate geometry between two independently centred and scaled atlas shapes. Its sequence records which input field has more weight at each step. The <a href="/assets/portfolio/model-morpher-capture.json">capture settings</a> and <a href="/assets/model-morpher/morph-cloud-source.json">point-cloud source record</a> give the sampling details. <a href="https://github.com/wjason00/model-morpher">Explore the Model Morpher repository</a>.</p>
    </section>
  </div>
  <script type="module" src="/assets/portfolio/morph-article.js"></script>
`;
