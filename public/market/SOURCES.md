# Megastore 3D

The following derivatives are based on CC0 1.0 assets. Original assets and provenance are listed here for reference. https://creativecommons.org/publicdomain/zero/1.0/

- aysel.glb — Grab3D, Woman in Knit Sweater and Jeans. https://grab3d.com/models/characters/woman-in-sweater/ · https://grab3d.com/dl/woman-in-sweater/LICENSE.txt
- leyla.glb — Grab3D, [Business Woman](https://grab3d.com/models/characters/business-woman/) · [CC0 licence](https://grab3d.com/dl/business-woman/LICENSE.txt)
- murad.glb — Grab3D, Man in T-Shirt and Jeans. https://grab3d.com/models/characters/man-in-t-shirt/ · https://grab3d.com/dl/man-in-t-shirt/LICENSE.txt
- xiyar.glb — ambientCG, 3D Cucumber 001 SQ. https://ambientcg.com/view?id=3DCucumber001 · https://docs.ambientcg.com/license/

The three Grab3D bases were originally created with Meshy assistance. For the game, the meshes were simplified, unused animation data removed and textures downsampled. The cucumber was converted from OBJ using its color and OpenGL normal maps. Runtime poses, uniforms and variations are game-specific.

## Produce and staff

- fruit.glb — CC0 photogrammetry by ambientCG, [Apple 001](https://ambientcg.com/view?id=3DApple001), [Apple 002](https://ambientcg.com/view?id=3DApple002), [Pear 002](https://ambientcg.com/view?id=3DPear002), [Mango 001](https://ambientcg.com/view?id=3DMango001), [Lemon 001](https://ambientcg.com/view?id=3DLemon001) and [Cucumber 001](https://ambientcg.com/view?id=3DCucumber001). Converted from SQ OBJ, simplified for shelves and inspection. Citrus and green apple variants share geometry and use colour adjustments.
- potato.glb — CC0 photogrammetry by Jan Martens on Poly Haven, [Sweet Potato](https://polyhaven.com/a/sweet_potato). The colour map was recoloured in Blender to a pale Tovuz potato, the model fitted to a unit box with a 244-triangle shelf version, and the 1K colour and normal maps reduced to 512 px.
- megastore.jpg and emblem.png are Megastore brand artwork supplied by the user via the Megastore website. The CC0 statement above does not apply to the logos.

## Player hands

- grips.glb — based on [generic-hand/right.glb](https://github.com/immersive-web/webxr-input-profiles/tree/main/packages/assets/profiles/generic-hand), WebXR Input Profiles assets, Copyright (c) 2019 Amazon. [MIT license and notice](webxr-license.md). The CC0 notice above does not cover this model. The original model was subdivided and posed for the bag, trolley, fruit and boxed products. The poses use shared UVs and procedural skin colour with baked occlusion. The left hand mirrors the right.

## Distance rendering

- aisle.bin — reduced triangle indices for the three CC0 character meshes and six CC0 produce meshes above, prepared offline with meshoptimizer. The game reuses the original vertex attributes. The index lists depend on the vertex order in aysel.glb, murad.glb, leyla.glb and fruit.glb. The Aysel and Murad models keep the original walking clip for the aisle customers.

## Bakery

The game models its own clay oven, counter, signs, bread and confectionery. The [Azerbaijani National Commission for UNESCO](https://www.unesco.az/az/articles/intangible_cultural_heritage/azerbaycanda-tendir-senetkarligi-ve-corek-bisirme) describes traditional tandir baking. The counter combines [Gondella bread displays](https://www.gondella.com/uploads/images/DOCS/Brochures-Supermarkets/Gondella_Brochure_Supermarkets-CS_LR.pdf#page=73) with glass pastry cases inspired by [Infrico](https://infricosupermarket.com/pdf/catalogo-experience-for-eat.pdf#page=80). Product selection references a [local Baku assortment](https://wolt.com/en/aze/baku/venue/green/items/home-cook-5). Prices are illustrative game values.

## Outside the store

The traffic uses three CC0 1.0 models from Mint. Each mesh was reduced to under 11,000 triangles with meshoptimizer, scaled into metres, and packaged with a 1K colour texture. The game adds wheel rotation, reflections, contact shadows and motion in two directions.

- sedan.glb — [Realistic Modern Car](https://mint.gg/free-3d-models/realistic-modern-car)
- cross.glb — [Black Crossover SUV](https://mint.gg/free-3d-models/black-crossover-suv)
- hatch.glb — [Red Hot Hatchback](https://mint.gg/free-3d-models/red-hot-hatchback)

The distant façade in baku.webp is an original AI-generated panorama inspired by Baku architecture. It depicts a fictional block. The pavement, street markings, planters, signs and soundscape are created in the game.
