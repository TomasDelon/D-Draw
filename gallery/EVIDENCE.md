# Publication evidence

Snapshot `fdede6de32d679b04c980c644e9102d91ede8faf692ed368730e68e06326fd8e`

Rebuild with `node gallery/review-evidence.cjs --write` after publication. Run without the flag to check the snapshot. See the [reading tasks and controls](REVIEW.md). Each fingerprint is the first 12 hexadecimal digits of SHA-256. A changed SVG requires a new review.

Source means the compiler matched the published source and SVG bytes. A linked math check covers selected invariants. Zoom covers wheel enlargement, both scale limits and background reset at two widths. Drag adds a first-handle move after enlargement with zoom preserved. Standalone pinch and keyboard zoom cover both themes at three widths. For cards with model handles each handle also moves by touch and keyboard and resets. Playback checks position and vector directions across two cycles. Layout checks SVG presence, selected local mark bounds and the code toggle at 375, 768 and 1120 pixels. Neither proves readability. Unknown means this run assigns no grade. A static export has no drag task. No user approval is inferred.

Browser checks repeated for saddle, catenoid, torus-and-fundamental-cycles, M11-C, M12-A, M12-C, C10-C. Other interactive rows matched snapshot `e0750c2f2702e13035215f19c251e1cde26f9b9ae1458c2c4a67535c3bda43cf` byte for byte. The host, shared assets and card order matched. Mathematical suites and the source comparison ran on the entire collection.

| Drawing | Source SHA | SVG SHA | Reproduction | Mathematics | Interaction | Layout | Title-hidden reading | User approval |
|---|---|---|---|---|---|---|---|---|
| [M01-A](studies/review/M01-A.dd) | 435205ed49cb | 08d26c8aa320 | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [M01-B](studies/review/M01-B.dd) | 2ef9c7064447 | 7b272759e27d | matched | [test-review-models](test-review-models.cjs) | zoom + drag | sampled | unknown | unknown |
| [M03-A](studies/review/M03-A.dd) | 4000d66ebc75 | 923dacc89a02 | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [M03-B](studies/review/M03-B.dd) | afe48d2c2191 | c0a57b78cd2a | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [M05-A](studies/review/M05-A.dd) | 56c5603e56ee | 81d515bcf07e | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [M10-A](studies/review/M10-A.dd) | 5d1f2cd2ef81 | a1448e30c8e6 | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [M13-A](studies/review/M13-A.dd) | 755b55cdc7c4 | 752dd47738a4 | matched | [test-review-models](test-review-models.cjs) | zoom + drag | sampled | unknown | unknown |
| [M19-C](studies/review/M19-C.dd) | e3b72a2b66f6 | 60dcc8e5bb79 | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [unit-circle-projections](studies/review/unit-circle-projections.dd) | 18fc5fe57943 | d40f01a3a6fc | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [triangle-altitude](studies/review/triangle-altitude.dd) | 4f99fd8901f2 | 0c2defa0e3cc | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [varignon-s-parallelogram](studies/review/varignon-s-parallelogram.dd) | 8c1da1a4ad9d | 9dcbfd12bd0a | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [angle-in-a-semicircle](studies/review/angle-in-a-semicircle.dd) | db5e7bfac9e1 | d553bcd38efa | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [bisecting-a-chord](studies/review/bisecting-a-chord.dd) | 22c3d4400da9 | 8547f8acdb98 | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [area-preserving-shear](studies/review/area-preserving-shear.dd) | 3cdc19fd0bb0 | d055491b766a | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [incircle-contacts](studies/review/incircle-contacts.dd) | 3efab5f5e3d3 | 089a545afcd5 | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [constant-area](studies/review/constant-area.dd) | 763bab284e4a | 64a8a002035a | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [pythagorean-squares](studies/review/pythagorean-squares.dd) | 7362d0183e7a | 7a3662ee5658 | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [from-a-chord-to-tangency](studies/review/from-a-chord-to-tangency.dd) | 56df911a9006 | 6c76b1b23101 | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [orthogonal-decomposition](studies/review/orthogonal-decomposition.dd) | b13f0f361a3c | 6ec542ba4ffa | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [rank-one-map](studies/review/rank-one-map.dd) | dc55cf9c2fe4 | 2d8f5c334bbe | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [roots-of-unity](studies/review/roots-of-unity.dd) | d9013b594b2f | 017cb6e1c25a | matched | [test-reference-plane](test-reference-plane.cjs) | zoom | sampled | unknown | unknown |
| [mo-bius-band](studies/review/mo-bius-band.dd) | d69c31b081ea | 047a5750f6c9 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [saddle](studies/review/saddle.dd) | 179467b07a37 | c169015894aa | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [catenoid](studies/review/catenoid.dd) | 6dcb9525c9a5 | 2f1c3c36dcd9 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [circular-helix](studies/review/circular-helix.dd) | 72b1d55df794 | 3cdae1e0abf0 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [viviani-s-curve](studies/review/viviani-s-curve.dd) | f1eb570c7cb4 | c478e4a151a3 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [trefoil-knot](studies/review/trefoil-knot.dd) | 5a31b5721ae7 | 96681f70a8a4 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [torus-and-fundamental-cycles](studies/review/torus-and-fundamental-cycles.dd) | 67f486151062 | 9cc76032e6e9 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [klein-bottle](studies/review/klein-bottle.dd) | 702a0c3d95ee | 8bfce7a11b1b | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [great-circle-geodesic](studies/review/great-circle-geodesic.dd) | 58e628b2839c | c8d51a8162cc | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [oblique-sphere-section](studies/review/oblique-sphere-section.dd) | 0d62c71c8235 | 29b1786729ba | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [cube-diagonal](studies/review/cube-diagonal.dd) | 49484cc1f1df | 14d616cf2f43 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [spatial-projection](studies/review/spatial-projection.dd) | bf2323cf4aaf | 022cac2c91a3 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [tilted-cutting-plane](studies/review/tilted-cutting-plane.dd) | 2ead7a060eaf | 82bb420a6c7e | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [two-circles-in-a-torus](studies/review/two-circles-in-a-torus.dd) | 04c8dd46a766 | 3b12123d1dd0 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [horizontal-section-of-a-helicoid](studies/review/horizontal-section-of-a-helicoid.dd) | bef765d7a155 | f0888505f164 | matched | [test-reference-space](test-reference-space.cjs) | zoom | sampled | unknown | unknown |
| [rolling-contact](studies/review/rolling-contact.dd) | 434289e0cf83 | 2bd517b37b32 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [pendulum-and-phase-portrait](studies/review/pendulum-and-phase-portrait.dd) | c1091e43c26a | 3b9f63613ae9 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [damped-pendulum](studies/review/damped-pendulum.dd) | 4efbeeb5956f | 61c46c58c8ab | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [velocity-and-acceleration-in-circular-motion](studies/review/velocity-and-acceleration-in-circular-motion.dd) | ded1c382f0d0 | cf982476e736 | matched | [test-reference-applied](test-reference-applied.cjs) | playback | sampled | unknown | unknown |
| [reflection-at-a-mirror](studies/review/reflection-at-a-mirror.dd) | 2ed48d67fd8c | 67cba3827e32 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom + drag | sampled | unknown | unknown |
| [critical-angle](studies/review/critical-angle.dd) | 8ab24acc3773 | 703784953871 | matched | [test-local-symbols](test-local-symbols.cjs) | zoom | sampled | unknown | unknown |
| [refraction-into-the-denser-medium](studies/review/refraction-into-the-denser-medium.dd) | 69ba09de52d8 | 36a3e7ae5d7e | matched | [test-local-symbols](test-local-symbols.cjs) | zoom | sampled | unknown | unknown |
| [moving-load](studies/review/moving-load.dd) | 47e6ff793321 | 9575837def56 | matched | [test-local-symbols](test-local-symbols.cjs) | zoom + drag | sampled | unknown | unknown |
| [voltage-divider](studies/review/voltage-divider.dd) | 0862135906ae | 459a985d2502 | matched | [test-local-symbols](test-local-symbols.cjs) | zoom + drag | sampled | unknown | unknown |
| [meshing-gears](studies/review/meshing-gears.dd) | b9cccf3d8fc0 | 3553e6d286e7 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [slider-crank](studies/review/slider-crank.dd) | 27bcd3520f4d | 3b085df99099 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [even-parity](studies/review/even-parity.dd) | 8184913e8bc7 | 5fe7bb954c1c | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [epsilon-closure](studies/review/epsilon-closure.dd) | e2a6a290261e | 5d4a8c5df211 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [binary-suffix](studies/review/binary-suffix.dd) | 214ca1070252 | b20d8b540caf | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [skeletal-and-explicit-views](studies/review/skeletal-and-explicit-views.dd) | c48ebf13f7d2 | 07cf77943f82 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [fused-rings](studies/review/fused-rings.dd) | eea11ec60d90 | 533a32f00d02 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [stereochemistry](studies/review/stereochemistry.dd) | e3820d080005 | 9ab880a73569 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [tangent-to-a-parabola](studies/review/tangent-to-a-parabola.dd) | 0f4834a02663 | a7b6edc6661b | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [secant-limit](studies/review/secant-limit.dd) | 9304533aeb2b | 9b8aa995ad7f | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [signed-area-between-crossing-curves](studies/review/signed-area-between-crossing-curves.dd) | cc8e6558a26c | 7ce99310c5f2 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [frenet-frame-on-a-helix](studies/review/frenet-frame-on-a-helix.dd) | 70ab2e0f182f | 0460736c7aa4 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [which-way-is-steepest-on-a-saddle-](studies/review/which-way-is-steepest-on-a-saddle-.dd) | 5d76c03f5cd4 | becd9593b364 | matched | [test-reference-applied](test-reference-applied.cjs) | zoom | sampled | unknown | unknown |
| [M15-A](studies/review/M15-A.dd) | 6e067ea7d8d3 | fdc5487af1ba | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [F08-A](studies/review/F08-A.dd) | 245466b21b17 | b977c3a9bf69 | matched | [test-local-symbols](test-local-symbols.cjs) | zoom + drag | sampled | unknown | unknown |
| [F10-A](studies/review/F10-A.dd) | 54316d5d272c | 0c2c88267c16 | matched | [test-review-models](test-review-models.cjs) | zoom + drag | sampled | unknown | unknown |
| [I01-A](studies/review/I01-A.dd) | cc067c0dd8d5 | 3d4c33fab54f | matched | [check-collection](check-collection.cjs) | zoom + drag | sampled | unknown | unknown |
| [M06-B](studies/review/M06-B.dd) | cf6c6d82599b | a9fa7603de53 | matched | [test-review-models](test-review-models.cjs) | zoom + drag | sampled | unknown | unknown |
| [spring](studies/mechanics/spring.dd) | d52653bf28de | e744101ffe2b | matched | [test-mechanics-language](test-mechanics-language.cjs) | zoom + drag | sampled | unknown | unknown |
| [pendulum](studies/mechanics/pendulum.dd) | 0375bf2596eb | a297345d5cd8 | matched | [test-mechanics-language](test-mechanics-language.cjs) | zoom + drag | sampled | unknown | unknown |
| [incline](studies/mechanics/incline.dd) | 525fc75fd08c | c548f99dff11 | matched | [test-mechanics-language](test-mechanics-language.cjs) | zoom + drag | sampled | unknown | unknown |
| [rolling](studies/mechanics/rolling.dd) | ad93722d0a2d | 220dcf5e2658 | matched | [test-mechanics-language](test-mechanics-language.cjs) | zoom + drag | sampled | unknown | unknown |
| [curvature](studies/constructions/curvature.dd) | bc619620cb9c | 43a64cd84de4 | matched | [test-constructions](test-constructions.cjs) | zoom + drag | sampled | unknown | unknown |
| [mirror](studies/constructions/mirror.dd) | 540d016ecb33 | 24674f480fe8 | matched | [test-constructions](test-constructions.cjs) | zoom + drag | sampled | unknown | unknown |
| [robot](studies/constructions/robot.dd) | a52dcd0d0bab | b8411696d2ec | matched | [test-constructions](test-constructions.cjs) | zoom + drag | sampled | unknown | unknown |
| [convolution](studies/constructions/convolution.dd) | 8566c668326a | 517e25629541 | matched | [test-constructions](test-constructions.cjs) | zoom + drag | sampled | unknown | unknown |
| [eigen](studies/relations/eigen.dd) | 49ce47e85c2b | b7736ecd87c8 | matched | [test-relations](test-relations.cjs) | zoom + drag | sampled | unknown | unknown |
| [uniform](studies/relations/uniform.dd) | 5d97a506620f | d2cbf3fc26c2 | matched | [test-relations](test-relations.cjs) | zoom + drag | sampled | unknown | unknown |
| [volume](studies/relations/volume.dd) | c0c2586fa78c | 58dfb26002d0 | matched | [test-relations](test-relations.cjs) | zoom + drag | sampled | unknown | unknown |
| [product](studies/relations/product.dd) | 959cf9fb88c5 | 5c4f590480f0 | matched | [test-relations](test-relations.cjs) | zoom + drag | sampled | unknown | unknown |
| [M06-C](studies/atlas/M06-C.dd) | 63810d60bd03 | 5ed46486613a | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M10-B](studies/atlas/M10-B.dd) | 4ec7d3d6c548 | 754f0cd845cf | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M13-B](studies/atlas/M13-B.dd) | b6ec4deb7a5d | c649a1527acd | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M13-C](studies/atlas/M13-C.dd) | 43bd9f2e72d2 | bb6e457b80a0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F06-B](studies/atlas/F06-B.dd) | 622d893c1429 | 9fb1c45e081a | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F07-A](studies/atlas/F07-A.dd) | 3541c3f70352 | f13f9b1d013c | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F08-B](studies/atlas/F08-B.dd) | fd4f78bfcabb | 7e1b6c8a303d | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F08-C](studies/atlas/F08-C.dd) | 2d528093733d | 395887622a2d | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I06-B](studies/atlas/I06-B.dd) | d86f16ad746e | a341efa60909 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I12-A](studies/atlas/I12-A.dd) | cbaefb85050c | b1f0743d2a5c | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I12-B](studies/atlas/I12-B.dd) | 8ee72fda9ce1 | aea042873cd9 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I13-C](studies/atlas/I13-C.dd) | e100dba15cc1 | b3f4d6a39931 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C09-A](studies/atlas/C09-A.dd) | a7706bf67601 | 20b389af4788 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C09-B](studies/atlas/C09-B.dd) | 575f355b1287 | bc3f7b186e9f | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C09-C](studies/atlas/C09-C.dd) | a37ad498a91f | 878a686da412 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C10-B](studies/atlas/C10-B.dd) | 8a8469cec85e | 7e2ea9b026e0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M11-B](studies/atlas/M11-B.dd) | 559cb43b1ea0 | b9eb83720360 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M15-B](studies/atlas/M15-B.dd) | 756cc6a4c151 | 62b2212f02af | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M17-B](studies/atlas/M17-B.dd) | 0fe0689fc337 | d159ef100a95 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M17-C](studies/atlas/M17-C.dd) | 932f5151436e | dcaa61b12713 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F05-A](studies/atlas/F05-A.dd) | b0b522349dce | 39969cd45dc0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F05-C](studies/atlas/F05-C.dd) | d5d98b45e6cd | 3f0796948e64 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F09-C](studies/atlas/F09-C.dd) | f6340c7b2d7f | 678aef6c0ea2 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F13-C](studies/atlas/F13-C.dd) | a4a0d3d82f23 | 1c52929b37d2 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I01-C](studies/atlas/I01-C.dd) | d71df0dd597d | 8545d28a81be | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I07-A](studies/atlas/I07-A.dd) | a0c28cc4e73d | e99972141939 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I08-A](studies/atlas/I08-A.dd) | 0e859e9d62c2 | bb77791bfaaf | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I13-B](studies/atlas/I13-B.dd) | b3018963a44c | 708bd8e9567c | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C10-A](studies/atlas/C10-A.dd) | 85abf5ee4f16 | fbee8f1ebf02 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C15-A](studies/atlas/C15-A.dd) | e4ea7b1bc31a | c162848355a0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C15-B](studies/atlas/C15-B.dd) | 9df60a48e6a6 | 9983ce2612d5 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C16-C](studies/atlas/C16-C.dd) | db916501af29 | 9726c0b072be | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M01-C](studies/atlas/M01-C.dd) | 6864383685b3 | c1f03653a50a | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M02-B](studies/atlas/M02-B.dd) | cb22a46fddf1 | 13cbfd045d1e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M03-C](studies/atlas/M03-C.dd) | 192d4c414126 | d294fb744529 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M04-A](studies/atlas/M04-A.dd) | eecde06b44b3 | 41684458f05e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M04-B](studies/atlas/M04-B.dd) | c8cde091d210 | 5ed2fb4d80b5 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M04-C](studies/atlas/M04-C.dd) | 3d122722e246 | 448a457e5f47 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M05-B](studies/atlas/M05-B.dd) | 24d272e0ece4 | fb4943229440 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M05-C](studies/atlas/M05-C.dd) | 31fb15d21288 | a12551c45a1e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M06-A](studies/atlas/M06-A.dd) | 9f6a9fb5f768 | 12903a7c6158 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M09-A](studies/atlas/M09-A.dd) | eed12317a1fb | 870842191cc1 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M09-B](studies/atlas/M09-B.dd) | 6a6666233b1d | 463d100a5893 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M14-A](studies/atlas/M14-A.dd) | b1a71cd2cac0 | ce3a76fe8cca | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M14-C](studies/atlas/M14-C.dd) | a532a73b8401 | 946451a631f0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M16-C](studies/atlas/M16-C.dd) | c5c2c6cbda70 | 1aa8f022ee74 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M18-B](studies/atlas/M18-B.dd) | f152d79f9b9c | 587d9ed5bb47 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M19-A](studies/atlas/M19-A.dd) | b1630794d720 | 23c48a99ef75 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F01-B](studies/atlas/F01-B.dd) | bc42d753d008 | 1596c5b3cd43 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F02-B](studies/atlas/F02-B.dd) | 66a4e9687fbd | 99589d9d6bb5 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F02-C](studies/atlas/F02-C.dd) | 3f959fbd7fd6 | 9e47a1dedae4 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F03-A](studies/atlas/F03-A.dd) | 9e8898d921a9 | 8ac1cb07d07f | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F03-C](studies/atlas/F03-C.dd) | 909b4a9e3259 | c9c1d79ea30f | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F04-C](studies/atlas/F04-C.dd) | 80904b3323e9 | 4e3d13d6483b | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F07-B](studies/atlas/F07-B.dd) | 2941296f16be | 95f18c6a3250 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F10-B](studies/atlas/F10-B.dd) | 5ca529a3e795 | bbbb9e537c96 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F10-C](studies/atlas/F10-C.dd) | c80536d859b0 | e6e215d4e70e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F12-A](studies/atlas/F12-A.dd) | 1472bfd90faf | 4f59ba7bbab7 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F12-B](studies/atlas/F12-B.dd) | 9f66929cc7a4 | 181d1ecce489 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F12-C](studies/atlas/F12-C.dd) | 3a99d2357c4f | 288c0c8957c6 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F13-A](studies/atlas/F13-A.dd) | 2c5bcaffd12b | 0c3a54dba43f | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F14-A](studies/atlas/F14-A.dd) | fba3a18cef53 | 95cc40e46dcd | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F14-B](studies/atlas/F14-B.dd) | cbffb3b11df0 | a71bf530e220 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F14-C](studies/atlas/F14-C.dd) | 72b5843dc83f | 742e5908fcde | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F01-A](studies/atlas/F01-A.dd) | e44264295348 | 508bcdce7460 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F01-C](studies/atlas/F01-C.dd) | f08c2358dca9 | 88413d4c8c25 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F02-A](studies/atlas/F02-A.dd) | 21bb73bece95 | d6032b5f9f7d | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F03-B](studies/atlas/F03-B.dd) | fcf0ff281367 | a723fe35dce0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F04-A](studies/atlas/F04-A.dd) | 72569e41cca0 | 4b8c273b6eda | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F04-B](studies/atlas/F04-B.dd) | 3fb97208113e | 97f1219efc7d | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F05-B](studies/atlas/F05-B.dd) | 429a4cc44869 | fda8ccb0b5f7 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F06-A](studies/atlas/F06-A.dd) | 97f561128190 | 677ba5ae0f4e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F06-C](studies/atlas/F06-C.dd) | b1a911c60818 | a395b1683b78 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F07-C](studies/atlas/F07-C.dd) | 6316b47ee408 | 62543b4bb8fe | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F09-B](studies/atlas/F09-B.dd) | 583aafed29c1 | 0f41f2754a9b | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F11-A](studies/atlas/F11-A.dd) | 2082b7fde10d | e4f185382086 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F11-B](studies/atlas/F11-B.dd) | 8353dd3a759f | 1607ef181156 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F11-C](studies/atlas/F11-C.dd) | 39c2793089d8 | 50e856a5ac47 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [F13-B](studies/atlas/F13-B.dd) | de28e9bdf404 | 0b7b094fa603 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I01-B](studies/atlas/I01-B.dd) | 41714b2f498f | 0de9a6101db2 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I02-A](studies/atlas/I02-A.dd) | 6f35d9a526f2 | b702bd3386a0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I02-B](studies/atlas/I02-B.dd) | 0f684a4d0286 | 396ef49f253a | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I02-C](studies/atlas/I02-C.dd) | e491b2ab76a3 | 62dc117ad319 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I03-A](studies/atlas/I03-A.dd) | 17612fd15739 | 2a8e57d8c0d9 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I03-B](studies/atlas/I03-B.dd) | a0d6028d349d | 5e4589274596 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I03-C](studies/atlas/I03-C.dd) | fb4fbbedeb38 | b521d329c414 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I04-B](studies/atlas/I04-B.dd) | 3ab2c62e4a0f | 385470906d74 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I04-C](studies/atlas/I04-C.dd) | 5114831ca416 | 980f67097242 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I05-A](studies/atlas/I05-A.dd) | d2e724bbda6b | d1931098e4fa | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I05-B](studies/atlas/I05-B.dd) | ac92410828a1 | 92edee75d245 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I05-C](studies/atlas/I05-C.dd) | c1acd472aea4 | f041458d4753 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I06-A](studies/atlas/I06-A.dd) | 3f9392fa01bb | 4c62dc28d8cf | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I06-C](studies/atlas/I06-C.dd) | b1e04e78dda1 | 7e32df97dd64 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I07-B](studies/atlas/I07-B.dd) | 567dcb493962 | 035e7c844399 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I07-C](studies/atlas/I07-C.dd) | 94187d2f0f7a | 029d41921752 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I08-C](studies/atlas/I08-C.dd) | 32d1b32abc10 | c6dd045541b5 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I09-A](studies/atlas/I09-A.dd) | 21d7a9169fc0 | b5788dde9e64 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I09-B](studies/atlas/I09-B.dd) | 821cb808ce9e | f4f8a588cf27 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I09-C](studies/atlas/I09-C.dd) | 79aabf35d458 | 0d0e3cce0998 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I10-A](studies/atlas/I10-A.dd) | 4cfde67442b9 | 030d4998b871 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I10-B](studies/atlas/I10-B.dd) | b32fd02f823d | fa005d808038 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I10-C](studies/atlas/I10-C.dd) | 51d3259790cc | a9ea733d1045 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I11-A](studies/atlas/I11-A.dd) | d816a176c482 | fe3129c32dcd | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I11-B](studies/atlas/I11-B.dd) | d55978cd236c | 467cfe1598f1 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I11-C](studies/atlas/I11-C.dd) | bb9b23aa5b53 | 45ac335672ce | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I12-C](studies/atlas/I12-C.dd) | 8cb3ccd32ee3 | a078617b0b10 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I13-A](studies/atlas/I13-A.dd) | 272c182122a4 | 9141f509ac66 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I14-A](studies/atlas/I14-A.dd) | bd523657e2d8 | e49abd676f1f | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I14-B](studies/atlas/I14-B.dd) | b3d74434cb03 | 7db0ccf3d9ca | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [I14-C](studies/atlas/I14-C.dd) | 25b9a59313a5 | 04cc8c344995 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M02-A](studies/atlas/M02-A.dd) | a2620761a02c | 944732d578c3 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M02-C](studies/atlas/M02-C.dd) | c760836ba51b | 52f5b61b93d1 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M07-A](studies/atlas/M07-A.dd) | ca7e28cc5e5f | 28583eef0a40 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M07-B](studies/atlas/M07-B.dd) | 38bd03d6cb11 | b37d10912427 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M07-C](studies/atlas/M07-C.dd) | 2c4c7cf919a9 | a5a635f7a666 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M08-A](studies/atlas/M08-A.dd) | 6bf4c9965dbd | 79aa4cfab5fb | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M08-B](studies/atlas/M08-B.dd) | 7e9296f2f303 | d1edde81cbb7 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M08-C](studies/atlas/M08-C.dd) | 76c3d250d0a2 | 0a6604d64f34 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M09-C](studies/atlas/M09-C.dd) | c1359d03d1f8 | bf9974b83e64 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M10-C](studies/atlas/M10-C.dd) | e035982fa526 | 763cdf4e1b90 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M11-C](studies/atlas/M11-C.dd) | 7dec27c08c14 | 8e493f71bb62 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M12-A](studies/atlas/M12-A.dd) | bf86f96f3aa3 | d0da033f8936 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M12-B](studies/atlas/M12-B.dd) | c1cbe958748f | 44b33d3ee644 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M12-C](studies/atlas/M12-C.dd) | 2c55a31f1b0c | 0ee49cb4e9ef | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M14-B](studies/atlas/M14-B.dd) | c158d6bde2f7 | 225cc40efe5f | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M15-C](studies/atlas/M15-C.dd) | 94b29e1d7912 | 13692c22c983 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M16-A](studies/atlas/M16-A.dd) | d17d3d963d77 | f9970e8f7d8e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M16-B](studies/atlas/M16-B.dd) | 8563a85bd1ad | 0aba6a5148a3 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M17-A](studies/atlas/M17-A.dd) | d1bf1f0ec647 | 1c6476fb5b9e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M18-A](studies/atlas/M18-A.dd) | 5f00a87b5f46 | 4bdb504f4791 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M18-C](studies/atlas/M18-C.dd) | 3cfdfac2297f | 8c8b6cfe4d9e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M19-B](studies/atlas/M19-B.dd) | 7f5ddcdcee2a | 0157a211b17e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M20-A](studies/atlas/M20-A.dd) | 52d9f5fb3a8b | 8219c1a781ac | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M20-B](studies/atlas/M20-B.dd) | 9135a687c844 | b456e19e9d25 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [M20-C](studies/atlas/M20-C.dd) | 6b8574cc031c | 55f7c4721149 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C01-A](studies/atlas/C01-A.dd) | b36bfc8ec82e | 4d8083450a27 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C01-B](studies/atlas/C01-B.dd) | 38502fe770b7 | a87375a96444 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C01-C](studies/atlas/C01-C.dd) | 86d7fe24573b | 882edc0b658c | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C02-A](studies/atlas/C02-A.dd) | b3153ec08397 | e8852aa518f3 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C02-B](studies/atlas/C02-B.dd) | 870059574d68 | b12cf3a7dce2 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C02-C](studies/atlas/C02-C.dd) | 3aae796bfdf0 | 3ed9bed11ffe | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C03-A](studies/atlas/C03-A.dd) | aeed13fad613 | e9c5ded7c5e0 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C03-B](studies/atlas/C03-B.dd) | 384701385ca4 | 474f8f6958a6 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C03-C](studies/atlas/C03-C.dd) | b45dfac7b71a | c1b45315fc8e | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C04-A](studies/atlas/C04-A.dd) | e4aedc0f577e | 3ecbf2ce767a | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C04-B](studies/atlas/C04-B.dd) | 78e9d36b35e8 | 1b3307705a05 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C04-C](studies/atlas/C04-C.dd) | 5f8c33204c46 | fd9c5e90e742 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C05-A](studies/atlas/C05-A.dd) | edfe62942433 | 424d824d98cc | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C05-B](studies/atlas/C05-B.dd) | 36c0830e5600 | 2da3116df8fa | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C05-C](studies/atlas/C05-C.dd) | e0d0bf30468d | b12af572cc81 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C06-B](studies/atlas/C06-B.dd) | 2c656f813678 | 545ef7a4f960 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C06-C](studies/atlas/C06-C.dd) | 911cfe8c77f9 | bf45fb7f9dbc | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C07-A](studies/atlas/C07-A.dd) | 676ea342040f | 2ec3007ea9fb | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C07-B](studies/atlas/C07-B.dd) | 2e4891423e0b | 4a7d504614bd | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C07-C](studies/atlas/C07-C.dd) | fdb3214a4676 | c5fa2489b720 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C08-A](studies/atlas/C08-A.dd) | b56ecd558de4 | f53024f027ca | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C08-B](studies/atlas/C08-B.dd) | 53cd31bc8f9d | 39429360c734 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C08-C](studies/atlas/C08-C.dd) | a18c5539c7ac | 5631a78a9aff | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C10-C](studies/atlas/C10-C.dd) | 0ea42813647d | 45be03fbe7e3 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C11-A](studies/atlas/C11-A.dd) | d5fb4017a6ee | 9d5a03181f32 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C11-B](studies/atlas/C11-B.dd) | 8e65b2efa0a2 | 35246a1d3f6a | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C11-C](studies/atlas/C11-C.dd) | 5fe4521988ba | 0ef03adad9ee | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C12-A](studies/atlas/C12-A.dd) | 25236e6a7573 | 83df58ad2810 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C12-B](studies/atlas/C12-B.dd) | c84fd6da74b7 | 3dccf01d1f6b | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C12-C](studies/atlas/C12-C.dd) | bd84c9d0a989 | 0529bf522383 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C13-A](studies/atlas/C13-A.dd) | ae73f6137bb2 | d2bbf939e746 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C13-B](studies/atlas/C13-B.dd) | 6b4f6b37f2bf | 328a4e924820 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C13-C](studies/atlas/C13-C.dd) | 8952845c5c38 | 6f8bd264f815 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C14-A](studies/atlas/C14-A.dd) | 78f489e0a592 | c513fadac8d4 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C14-B](studies/atlas/C14-B.dd) | fc92aaffb679 | 69d2835223ab | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C14-C](studies/atlas/C14-C.dd) | 31ff3c1ac86a | 26b72150c6e5 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C15-C](studies/atlas/C15-C.dd) | 42cd0e967af0 | 01984a32e512 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C16-A](studies/atlas/C16-A.dd) | 0f1c77d81ebf | 727e4203fb45 | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
| [C16-B](studies/atlas/C16-B.dd) | c7ed9c91bb93 | 42cb42aa593c | matched | [test-atlas](test-atlas.cjs) | zoom + drag | sampled | unknown | unknown |
