// The thirty-one starters, five kinds: tinymachines/mathematics' src/diagrams/starters.json at 043fb4f (tinykit #15).
// Each is a real piece of physics from mathematics' notes; its name in words is words.js's dg.<kind>.s.<id>.
export default {
  "levels": [
    {
      "id": "two-level",
      "lines": [
        "Two levels and one photon",
        "g  0       lower state",
        "e  589 nm  upper state",
        "light  g -> e",
        "decay  e ~> g",
        "# a qubit, or any one spectral line"
      ]
    },
    {
      "id": "hydrogen",
      "lines": [
        "Hydrogen, n = 1 to 4",
        "1  -13.5984 eV  n=1",
        "2  -3.39960 eV  n=2",
        "3  -1.51093 eV  n=3",
        "4  -0.84990 eV  n=4",
        "Lyman-α   2 ~> 1",
        "Lyman-β   3 ~> 1",
        "Balmer-α  3 ~> 2",
        "Balmer-β  4 ~> 2",
        "Paschen-α 4 ~> 3",
        "# each level at -13.598 eV / n², the Rydberg energy with the proton's recoil",
        "# Balmer-α is 656.5 nm in vacuum and 656.3 nm in air"
      ]
    },
    {
      "id": "lamb",
      "lines": [
        "Hydrogen's n = 2 up close",
        "2P1/2  0           n=2 l=1 j=1/2",
        "2S1/2  1057.8 MHz  n=2 l=0 j=1/2",
        "2P3/2  10969 MHz   n=2 l=1 j=3/2",
        "Lamb        2P1/2 -> 2S1/2",
        "Retherford  2S1/2 -> 2P3/2",
        "fine        2P1/2 x> 2P3/2",
        "# the Lamb shift, 2S over 2P at j = 1/2, is the vacuum's doing (the coupling matrix's notes)",
        "# the fine structure joins two P states: one photon cannot, since l must change"
      ]
    },
    {
      "id": "slow-light",
      "lines": [
        "Slow light in sodium",
        "A  0          ground, F = 1",
        "B  1.772 GHz  ground, F = 2",
        "E  589 nm     excited, 3P",
        "probe    A -> E",
        "control  B -> E  strong",
        "decay    E ~> A",
        "dark     A <> B"
      ]
    },
    {
      "id": "helium",
      "lines": [
        "Helium's first excited states",
        "1¹S  0           ground, 1s²       n=1 l=0 s=0",
        "2³S  19.8196 eV  triplet, 1s 2s    n=2 l=0 s=1",
        "2¹S  20.6158 eV  singlet, 1s 2s    n=2 l=0 s=0",
        "2³P  20.9641 eV  triplet, 1s 2p    n=2 l=1 s=1",
        "2¹P  21.2180 eV  singlet, 1s 2p    n=2 l=1 s=0",
        "UV        2¹P ~> 1¹S",
        "infrared  2³P ~> 2³S",
        "stuck     2³S x> 1¹S",
        "# the same orbitals, the two ways of combining the spins: the triplet sits 0.80 eV lower",
        "# that gap is the exchange energy of Why matter takes up space"
      ]
    },
    {
      "id": "laser",
      "lines": [
        "A four-level laser",
        "G  0           ground",
        "L  2111 cm-1   lower laser level",
        "U  11502 cm-1  upper laser level",
        "P  12376 cm-1  pump band",
        "pump   G -> P  strong",
        "fast   P ~> U",
        "laser  U -> L  strong",
        "drain  L ~> G",
        "# neodymium in YAG: pumped at 808 nm, lasing at 1064 nm"
      ]
    },
    {
      "id": "nucleus",
      "lines": [
        "A neutron alone, and one inside carbon",
        "pev   0           proton, electron, antineutrino",
        "n     782 keV     free neutron",
        "C12   0           carbon-12",
        "N12   17.338 MeV  nitrogen-12, a neutron made a proton",
        "beta    n ~> pev  no-photon",
        "inside  C12 x> N12  no-photon",
        "# the free neutron is 782 keV above what it decays to, so it decays, in about 15 minutes",
        "# inside carbon the same step would cost 17.3 MeV, so it never happens"
      ]
    }
  ],
  "bloch": [
    {
      "id": "pulse",
      "lines": [
        "The mix a pulse writes",
        "start 0",
        "ry pi/2",
        "rz pi/3",
        "# a quarter turn takes |0> to the equator, half and half; rz then sets the phase between the two"
      ]
    },
    {
      "id": "poles",
      "lines": [
        "The two poles and the equator",
        "start 0",
        "x",
        "h",
        "s",
        "s",
        "s",
        "s",
        "# x goes from pole to pole; h takes |1> to the equator; each s is a quarter turn round it, and four come back"
      ]
    },
    {
      "id": "h-back",
      "lines": [
        "h there and back",
        "start 0",
        "h",
        "h",
        "# h takes a pole to the equator, and the same h brings it back"
      ]
    },
    {
      "id": "flip",
      "lines": [
        "A half turn",
        "start 0",
        "rx pi",
        "# rx pi flips |0> to |1>, by way of the equator"
      ]
    },
    {
      "id": "echo",
      "lines": [
        "A spin echo",
        "start 0",
        "rx pi/2",
        "rz 0.6",
        "dephase 0.2",
        "rx pi",
        "rz 0.6",
        "dephase 0.2",
        "rx pi/2",
        "# the same drift (rz 0.6) before and after the flip cancels, and the point comes back to the pole",
        "# the dephasing does not cancel: it comes back short, inside the sphere"
      ]
    },
    {
      "id": "fading",
      "lines": [
        "The stored pulse fading",
        "start pi/2 0",
        "dephase 0.1",
        "dephase 0.2",
        "dephase 0.4",
        "relax 0.3",
        "# the atoms drift apart in phase: still half and half, but the point sinks toward the axis",
        "# relax is excited atoms falling back to |0>, the ground state"
      ]
    }
  ],
  "bench": [
    {
      "id": "one-splitter",
      "lines": [
        "One splitter",
        "laser     L   0,0  east",
        "splitter  S   3,0  \\",
        "detector  D1  6,0",
        "detector  D2  3,3",
        "# half the light goes through and half is turned; one photon goes one way or the other, half the time each"
      ]
    },
    {
      "id": "mach-zehnder",
      "lines": [
        "Mach-Zehnder",
        "laser     L   0,0  east",
        "splitter  S1  2,0  \\",
        "mirror    M1  6,0  \\",
        "mirror    M2  2,3  \\",
        "plate     P   4,3  phase 0",
        "splitter  S2  6,3  \\",
        "detector  D1  8,3",
        "detector  D2  6,5",
        "# equal arms: the two ways to D2 cancel, and every photon reaches D1. Move the plate's phase and watch"
      ]
    },
    {
      "id": "which-path",
      "lines": [
        "One arm blocked",
        "laser     L   0,0  east",
        "splitter  S1  2,0  \\",
        "mirror    M1  6,0  \\",
        "mirror    M2  2,3  \\",
        "plate     P   4,3  block",
        "splitter  S2  6,3  \\",
        "detector  D1  8,3",
        "detector  D2  6,5",
        "# with one way shut, a quarter reaches each detector and half is lost: which path is known, and the interference is gone"
      ]
    },
    {
      "id": "delayed-choice",
      "lines": [
        "Delayed choice: the second splitter out",
        "laser     L   0,0  east",
        "splitter  S1  2,0  \\",
        "mirror    M1  6,0  \\",
        "mirror    M2  2,3  \\",
        "plate     P   4,3  phase 0",
        "detector  D1  8,3",
        "detector  D2  6,5",
        "# without S2 each detector sees one arm: half and half, and which way the photon went is known",
        "# put it back (splitter S2 6,3 \\) after the photon has passed S1, and it is all at D1 again"
      ]
    },
    {
      "id": "hologram",
      "lines": [
        "Recording a hologram",
        "laser     L     0,0  east  633 nm",
        "splitter  S     2,0  \\",
        "mirror    obj   6,0  \\",
        "mirror    M     2,4  \\",
        "screen    film  6,4",
        "# the object's light and the reference meet on the film at a right angle and write fringes there"
      ]
    },
    {
      "id": "read-back",
      "lines": [
        "Reading it back",
        "laser     L     0,0  east  633 nm",
        "splitter  S     2,0  \\",
        "plate     shut  4,0  block",
        "mirror    M     2,4  \\",
        "screen    film  6,4",
        "# the object's half is shut off: the reference alone reaches the film",
        "# the fringes written there send part of it on as the object's own light; this cell does not trace that"
      ]
    },
    {
      "id": "stopped-light",
      "lines": [
        "Stopped light as the same bench",
        "laser     control  0,0  east  589 nm",
        "splitter  S        2,0  \\",
        "mirror    pulse    6,0  \\",
        "mirror    M        2,4  \\",
        "screen    cloud    6,4",
        "# the pulse plays the object beam, the control laser the reference, the cloud of atoms the plate",
        "# what the cloud stores is the pattern of the two, written in the atoms' spins"
      ]
    }
  ],
  "orbital": [
    {
      "id": "1s",
      "lines": [
        "Hydrogen 1s",
        "hydrogen n=1 l=0 m=0",
        "view both",
        "# no nodes at all: the density is highest at the nucleus, and the most likely distance is one Bohr radius"
      ]
    },
    {
      "id": "2s",
      "lines": [
        "Hydrogen 2s",
        "hydrogen n=2 l=0 m=0",
        "view both",
        "# one radial node: a sphere at two Bohr radii where the electron is never found"
      ]
    },
    {
      "id": "2p",
      "lines": [
        "Hydrogen 2p",
        "hydrogen n=2 l=1 m=0",
        "view slice",
        "# one angular node: the plane through the nucleus between the two lobes, which have opposite signs"
      ]
    },
    {
      "id": "3d",
      "lines": [
        "Hydrogen 3d",
        "hydrogen n=3 l=2 m=0",
        "view slice",
        "# two angular nodes: the cones at 54.7 degrees from the axis"
      ]
    },
    {
      "id": "radial",
      "lines": [
        "2s and 2p on one axis",
        "hydrogen n=2 l=0 m=0",
        "hydrogen n=2 l=1 m=0",
        "view radial",
        "# the same energy and different shapes: 2s reaches in close to the nucleus, inside its node"
      ]
    },
    {
      "id": "gap",
      "lines": [
        "The exclusion gap",
        "pair box states 1 2 antisymmetric",
        "pair box states 1 2 symmetric",
        "# first, two electrons with the same spin: zero all along the diagonal, where the two would be in the same place",
        "# then the symmetric pair, the same two states: a ridge in that same place"
      ]
    }
  ],
  "spacetime": [
    {
      "id": "cone",
      "lines": [
        "One light cone",
        "cone 0,0",
        "event here 0,0",
        "event later 0,3",
        "event away 4,1",
        "# the future cone holds every event this one can reach, the past every event that can reach it, and elsewhere neither: away is out of touch with here"
      ]
    },
    {
      "id": "observers",
      "lines": [
        "Two observers, two nows",
        "event here 0,0",
        "event A 2,1",
        "event B -2,1",
        "boost 0.5",
        "# for the observer at rest, A and B happen at the same time, t = 1",
        "# for the one moving at half the speed of light, A happens now (t′ = 0) and B later: same time is the observer's own"
      ]
    },
    {
      "id": "twins",
      "lines": [
        "The twins",
        "worldline home 0,0 0,10",
        "worldline away 0,0 4,5 0,10",
        "event part 0,0",
        "event meet 0,10",
        "# both meet again at t = 10, but the one who went away has lived 6 years to the other's 10"
      ]
    },
    {
      "id": "horizon",
      "lines": [
        "A horizon",
        "schwarzschild",
        "cones 1.2 2 3 5",
        "light out from 2.5",
        "light out from 1.5",
        "# outside, light aimed outward gets away, slowly near the horizon; on it, it stands still; inside, even outward light falls to the centre"
      ]
    },
    {
      "id": "fall",
      "lines": [
        "Falling in",
        "schwarzschild",
        "fall from 6",
        "mass 10 suns",
        "# the flashes it sends outward on the way down get away later and later; the ones from inside the horizon fall in too",
        "# on its own clock the fall is short: under a thousandth of a second for a black hole of ten suns"
      ]
    }
  ]
};
