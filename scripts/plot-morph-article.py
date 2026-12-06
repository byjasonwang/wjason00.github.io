"""Regenerate the two analytic diagrams for the Model Morpher article.

Run with Python, Matplotlib and Pillow. Coordinates are synthetic and unitless.
"""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
from matplotlib.patches import Circle
import numpy as np


DESTINATION = Path(__file__).resolve().parents[1] / "assets" / "portfolio" / "morph-article"
PAPER = "#f1f5ef"
INK = "#1d382f"
GRID = "#658075"
FIELD = "#21664e"
OTHER = "#7c4228"

plt.rcParams.update({
    "figure.facecolor": PAPER,
    "axes.facecolor": PAPER,
    "axes.edgecolor": GRID,
    "axes.labelcolor": INK,
    "xtick.color": INK,
    "ytick.color": INK,
    "text.color": INK,
    "font.family": "DejaVu Sans",
    "font.size": 21,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.unicode_minus": True,
})


def save(figure, name):
    figure.savefig(DESTINATION / name, dpi=120, pil_kwargs={"lossless": True})
    plt.close(figure)


def plot_edge_crossing():
    start, end = -1, 3
    crossing = -start / (end - start)
    figure, axis = plt.subplots(figsize=(8, 4.5))
    figure.subplots_adjust(left=.17, bottom=.22, right=.94, top=.89)
    axis.axhline(0, color=GRID, linewidth=1.4, linestyle="--")
    axis.vlines(crossing, -1.3, 0, color=GRID, linewidth=1.25, linestyle=":")
    axis.plot([0, 1], [start, end], color=FIELD, linewidth=3, zorder=2)
    axis.scatter([0, 1], [start, end], color=FIELD, s=110, zorder=3)
    axis.scatter([crossing], [0], facecolor=PAPER, edgecolor=FIELD, s=115, linewidth=2.5, zorder=4)
    axis.annotate("Zero crossing", (crossing, 0), (.45, -.70),
                  arrowprops={"arrowstyle": "-", "color": INK, "lw": 1.1})
    axis.set(xlim=(-.08, 1.08), ylim=(-1.4, 3.5), xlabel="Fraction along the grid edge",
             ylabel="Field value", xticks=[0, crossing, 1], yticks=[-1, 0, 3])
    axis.set_xticklabels(["0", "¼", "1"])
    save(figure, "edge-crossing.webp")


def plot_disjoint_spheres():
    radius = 1
    left, right = -2, 2
    x = np.linspace(-4, 4, 321)
    blended = (np.abs(x - left) + np.abs(x - right)) / 2 - radius
    assert np.isclose(blended.min(), 1)
    figure = plt.figure(figsize=(8, 5.5))
    # Give both panels the same horizontal scale while keeping the slices circular.
    shapes = figure.add_axes([.17, .62, .77, .322])
    axis = figure.add_axes([.17, .18, .77, .40], sharex=shapes)
    shapes.set_aspect("equal", adjustable="box")
    shapes.set(ylim=(-1.15, 1.15), xlim=(-4, 4))
    shapes.axhline(0, color=GRID, linewidth=1.2, linestyle="--")
    for centre, name, ink, style in [
        (left, "A", FIELD, "-"), (right, "B", OTHER, "--"),
    ]:
        shapes.add_patch(Circle((centre, 0), radius, fill=False, color=ink, lw=2.5, ls=style))
        shapes.text(centre, 0, name, ha="center", va="center", color=ink,
                    fontweight="bold", backgroundcolor=PAPER)
    shapes.set_axis_off()
    axis.axhline(0, color=GRID, linewidth=1.4, linestyle="--")
    axis.plot(x, blended, color=FIELD, linewidth=3)
    axis.text(0, 1.2, "Minimum = 1", ha="center", color=FIELD)
    axis.set(ylim=(-.35, 3.3), ylabel="Halfway field", xlabel="Position along the centre line",
             xticks=[-4, -2, 0, 2, 4], yticks=[0, 1, 3])
    save(figure, "disjoint-spheres.webp")


if __name__ == "__main__":
    DESTINATION.mkdir(parents=True, exist_ok=True)
    plot_edge_crossing()
    plot_disjoint_spheres()
