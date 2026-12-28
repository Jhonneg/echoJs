# Lavender Peaks, Sunlit Pass: the shared layout. Every part of the picture reads its positions from here.
# Screen coordinates: u runs 0 to 1 from the left, v runs 0 to 1 from the bottom. y is the distance in metres.
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'pale-peaks/source'))
import pale as P                                            # field, petal and paint helpers of the first daytime study
from pale import A, V, np, bpy, math, srgb, blend, lattice, brush
from pale import clamp, ease, lerp, vstep, vexp, vabs, vpow, mix3, add3, mul3, noise, attribute, state, material, mesh_object, world, grid_tris, ASPECT, ROOT

NAME = 'Lavender - Sunlit Pass'
SUN, SUN_R = (.175, .665), .060                             # low on the left, opposite the mountain; radius in frame heights
SUMMIT = (.795, .875)
# The massif's skyline, falling from the summit down to the left into the clouds, and to a lower second top on the right.
SKYLINE = [(.300, .435), (.350, .470), (.400, .497), (.440, .523), (.480, .545), (.530, .588), (.575, .622), (.620, .668), (.660, .712), (.700, .752),
           (.735, .797), (.765, .845), (.795, .875), (.825, .838), (.860, .800), (.895, .785), (.930, .805), (.965, .775), (1.00, .755), (1.07, .720)]
# Two wooded ridges in front of it, both stepping down to the left.
RIDGE_1 = [(.400, .400), (.500, .428), (.600, .470), (.700, .515), (.800, .555), (.900, .590), (1.00, .625), (1.07, .645)]
RIDGE_2 = [(.560, .350), (.660, .385), (.760, .420), (.860, .455), (.940, .485), (1.00, .510), (1.07, .530)]
FIELD_EDGE = [(-.07, .235), (.20, .262), (.40, .285), (.60, .315), (.80, .352), (1.00, .395), (1.07, .410)]   # far edge of the lavender
DEPTH = dict(field=(1.2, 38), sea=(44, 125), ridge2=62, ridge1=84, massif=(100, 145), ranges=170, curtain=215, clouds=300, sun=330, sky=360)
def skyline(points, u): x, v = np.array(points).T; return np.interp(u, x, v)
