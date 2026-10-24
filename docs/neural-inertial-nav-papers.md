# Neural Inertial Navigation — Paper Pack

Goal: reconstruct the path an iPhone takes through space from IMU (accel / gyro / magnetometer) alone, for terrestrial walking, with a tinygrad implementation.

Core idea shared by every model below: **don't double-integrate acceleration.** Regress 2D velocity (or displacement) over short IMU windows in a gravity-aligned frame, then integrate that. The network learns gait, pocket wobble, and sensor bias so the physics doesn't have to.

---

## Foundations (start here)

### RoNIN — Robust Neural Inertial Navigation in the Wild (2019, SFU)
- Paper: https://arxiv.org/abs/1905.12853
- Code: https://github.com/Sachini/ronin
- Dataset: https://ronin.cs.sfu.ca (42.7 h, 100 subjects, mixed phone placements, ground truth from a harness-mounted second device)

**What it does:** ResNet-1D (also LSTM and TCN variants) takes 200-sample windows of gyro + accel rotated into a heading-agnostic world frame, outputs 2D velocity. Integrate to get position. Device orientation comes from the phone's own AHRS/game-rotation-vector, not the network.

**Why it matters:** Proved pure learning beats classical PDR and RIDI, and shipped the first large open benchmark. Simplest architecture in this list — the natural first tinygrad port. Known weakness: heading drifts because orientation is external and the velocity loss doesn't constrain it.

### TLIO — Tight Learned Inertial Odometry (2020, Facebook Reality Labs)
- Paper: https://arxiv.org/abs/2007.01867
- Code: https://github.com/CathIAS/TLIO
- Project page: https://cathias.github.io/TLIO/

**What it does:** ResNet regresses 3D displacement *and* its uncertainty (covariance) over a window. That measurement feeds a stochastic-cloning Extended Kalman Filter that jointly estimates position, velocity, orientation, and IMU biases. Orientation is part of the filter state rather than borrowed from AHRS.

**Why it matters:** The filter is what keeps long walks honest — about 3 m error 90% of the time over 3–7 minute trajectories. Nearly every 2024–2026 paper is "TLIO plus X." Port RoNIN first, then wrap it in TLIO's EKF.

### TinyOdom — Hardware-Aware Efficient Neural Inertial Navigation (2022, UCLA NESL)
- Paper: https://pmc.ncbi.nlm.nih.gov/articles/PMC10957141
- Code: https://github.com/nesl/tinyodom

**What it does:** Hardware- and quantization-aware Bayesian NAS over a TCN backbone, targeting microcontrollers. Adds a lightweight barometric α-β filter for altitude.

**Why it matters:** Models 31–134× smaller than RoNIN/TLIO at comparable accuracy — fits in ~10 KB SRAM. The barometer trick is the answer to the hill question: ±0.1 m altitude vs ±1 m from IMU-only height regression. iPhone has a barometer; use it.

---

## 2024–2026 improvements

### EqNIO — Subequivariant Neural Inertial Odometry (2024)
- Paper: https://arxiv.org/abs/2408.06321

Enforces rotation/reflection equivariance about the gravity axis by canonicalizing each window into a learned frame. Big win in data efficiency: the model never has to learn that walking north and walking east are the same motion. Drops into TLIO's pipeline. Worth adopting as a preprocessing step regardless of backbone.

### AirIO — Learning Inertial Odometry with Enhanced IMU Feature Observability (Jan 2025, CMU)
- Paper: https://arxiv.org/abs/2501.15659
- Code: https://github.com/Air-IO/Air-IO

Argues that rotating IMU data into the world frame (as RoNIN does) throws away observability; keeps the body frame and feeds attitude as a separate input. Built for drones but the body-frame argument applies to a phone in a pocket. Also pairs well with AirIMU (https://arxiv.org/abs/2310.04874) for learned noise/bias correction upstream.

### TinyIO / IONext / StarIO / FTIN (Jul 2025, same group)
- TinyIO: https://arxiv.org/abs/2507.15293
- IONext: https://arxiv.org/abs/2507.17089
- StarIO: https://arxiv.org/abs/2507.16121
- FTIN: https://arxiv.org/abs/2507.16120

A burst of lightweight CNN backbones designed to beat Transformers on inertial data. TinyIO uses reparameterization to collapse a multi-branch training net into a single-branch inference net (RepVGG-style) — cheap at runtime. FTIN mixes frequency-domain and time-domain features. IONext is their "best overall" CNN backbone. Good candidates when you want RoNIN-level simplicity with 2025-level accuracy.

### GNIO — Gated Neural Inertial Odometry (Mar 2026)
- Paper: https://arxiv.org/abs/2603.15281

Built directly on TLIO. Two additions: a learnable **Motion Bank** (a global dictionary of motion patterns the window queries for context beyond its receptive field) and a **Gated Prediction Head** that splits displacement into magnitude × direction with a gate that can zero out motion. Reports ~60% trajectory-error reduction on OxIOD and specifically targets frequent stops and variable speed — i.e., a dog walk. Highest-value upgrade over vanilla TLIO for this use case.

### PedestrianDiffusion — Multimodal Generative Denoising for Inertial Navigation (Jul 2026)
- Paper: https://arxiv.org/abs/2607.03349

Reframes dense 6D state estimation as conditional denoising in the STFT/frequency domain. The spectral formulation bounds covariance so well that a single-step probability-flow ODE (T=1) is enough — about 10 ms per frame on a Raspberry Pi. Sets SOTA on OxIOD, RIDI, RoNIN and TLIO benchmarks. Also conditions on language embeddings of device metadata (placement, sensor type) for zero-shot transfer. Most ambitious of the bunch; more of a phase-2 project than a starting point.

### GINIO — Geometric SO(3)-Equivariant Interface for NIO (Sep 2026, UMich)
- Paper: https://arxiv.org/abs/2609.25338

Makes the learned measurement (mean + covariance) transform correctly under arbitrary IMU mounting rotations, with a "Last-Frame Alignment" preprocessing step that's provably equivalent to world-frame training. Fixes the case where EqNIO blows up under full SO(3) rotation (2 m vs 76 m ATE on TLIO data) at 11.6× fewer FLOPs. Relevant if the phone can be in any orientation (pocket, hand, bag) — which it will be.

---

## Applied / adjacent

### RoNIN + Particle Filter in Urban Canyons (Jan 2026, UCSC)
- Paper: https://arxiv.org/abs/2601.22406

Not a new model — RoNIN velocities fused with GNSS and map priors (buildings impassable, crosswalks likely) via a particle filter. Shows RoNIN-only + map beats raw GPS on sidewalk-level accuracy in San Francisco. Useful blueprint for the deployment side once the odometry is working.

### Surveys
- Chen & Pan, *Deep Learning for Inertial Positioning: A Survey* (2023): https://arxiv.org/abs/2303.03757
- Klein, *Pedestrian Inertial Navigation: Overview of Model and Data-Driven Approaches* (2024): https://arxiv.org/abs/2407.21676

---

## Other datasets
- **OxIOD** (Oxford, 2018): https://arxiv.org/abs/1809.07491 — phone in hand/pocket/bag/trolley, Vicon ground truth
- **RIDI** (2017): https://arxiv.org/abs/1712.09004 — predecessor to RoNIN, smaller
- **TLIO dataset**: headset-mounted, released with the TLIO code

---

## Suggested build order (tinygrad)

1. **RoNIN ResNet-1D** on the RoNIN dataset. Smallest, best-documented, open data. Gets a working baseline and a data pipeline (Polars for the CSV wrangling).
2. **Add EqNIO-style gravity-axis canonicalization** as preprocessing. Cheap, improves data efficiency before any custom data exists.
3. **Wrap in TLIO's EKF**, regress covariance alongside displacement. This is where multi-minute walks stop drifting.
4. **Swap the head for GNIO's gated magnitude/direction head.** Directly targets stop-and-go walking.
5. **Barometer α-β filter** (TinyOdom) for altitude — hills solved separately from the planar model.
6. **Fine-tune on own walks** with GPS as supervision in open parks; phone-placement label as a conditioning input.
7. Phase 2: PedestrianDiffusion or GINIO if orientation-invariance or jitter becomes the limiting factor.
