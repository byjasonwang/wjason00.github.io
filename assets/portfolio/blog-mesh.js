const figure = document.querySelector('.mesh-figure');
const controls = figure.querySelector('.mesh-controls');
const slider = controls.querySelector('input');
const meshImage = figure.querySelector('[data-mesh-image]');
const meshName = figure.querySelector('[data-mesh-name]');
const meshCount = controls.querySelector('[data-mesh-count]');

async function showMesh() {
  const selected = slider.valueAsNumber;
  let name = 'Intermediate mesh';
  if (selected === 1) name = 'Dentate gyrus';
  if (selected === 30) name = 'Whole mouse brain';
  slider.setAttribute('aria-valuetext', `${selected} of 30, ${name.toLowerCase()}`);

  // Frames 019–048 each show one of the 30 returned meshes, excluding endpoint holds.
  const number = String(selected + 18).padStart(3, '0');
  const frame = new Image();
  frame.src = `/assets/portfolio/journey/morpher/f${number}.webp`;
  try {
    await frame.decode();
  } catch {
    if (selected === slider.valueAsNumber) {
      meshCount.textContent = 'Frame unavailable';
      slider.setAttribute('aria-valuetext', `Mesh ${selected} unavailable`);
    }
    return;
  }
  if (selected !== slider.valueAsNumber) return;
  meshImage.src = frame.src;
  meshImage.alt = `${name}, saved surface ${selected} of 30 from the Model Morpher recording.`;
  meshName.textContent = name;
  meshCount.textContent = `${String(selected).padStart(2, '0')} / 30`;
}

slider.addEventListener('input', showMesh);
controls.hidden = false;
if (slider.valueAsNumber !== 1) showMesh();
