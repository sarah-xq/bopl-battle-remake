# Final Project

## Local multiplayer

Open **Play** from the title screen to join with up to three controllers and one keyboard-and-mouse player. Each controller presses **A** to join, uses the D-pad to change abilities or colour, then presses **A** to ready up. One player can join with a mouse by clicking an empty card and ready up with its check mark. Once everyone is ready, press **Start** on a joined controller or click **START!**. A solo player gets a practice dummy.

| Action | Xbox controller | Keyboard and mouse |
| --- | --- | --- |
| Move | Left stick | A / D |
| Aim | Left stick | Mouse |
| Jump | A | Space |
| First ability | X | Left click |
| Second ability | Y | Middle click |
| Third ability | B | Right click |

Press **Start** or **Enter** on the results screen for the next round. **B** or **Escape** returns to the main menu from results. During play, use **View** or **Escape** to return to the menu.

- [ ] Read the [project requirements](http://game.singh.gg/docs/project/requirements).
- [ ] Replace the sample proposal below with the one for your game idea.
- [ ] Submit your proposal by November 17 @ 23:59 and get it greenlit by Vik.
- [ ] Place any assets in `assets/` and add them to `src/assets.js`.
- [ ] Decide on a width and height inside `src/config.js`. They will most likely be determined by the size of the assets you find. Pixel-art game? Set `PIXEL_ART` to `true`.
- [ ] Build one feature per branch, constantly referring to your contract to keep yourself on track.
- [ ] Keep the **Checks** workflow green: write JSDoc as you go, and put shared typedefs in `src/globals.d.ts`.
- [ ] Push the `slice` tag before class on December 8.
- [ ] Amend your contract and add the Playtest section by December 11.
- [ ] Record your video in Teams and share it with Vik, fill in the Final evidence tab of the Contract Builder, download the itch.io build (see below), and upload to the game jam by December 17.
- [ ] Good luck, you got this!

## 🕹️ itch.io Build

Every push to `main` runs the **Build for itch.io** workflow, which bundles and minifies your game. To get the build:

1. Open the **Actions** tab of your repo on GitHub and click the latest **Build for itch.io** run.
2. Under **Artifacts**, download **itch-build**. It's a zip with `index.html` at its root.
3. On your itch.io game page, set **Kind of project** to **HTML** and upload the zip.

Using Matter.js? Uncomment its `<script>` tag in `index.html` and the build will include it.

---

# Proposal: Bopl Battle

## ✒️ Pitch

_Bopl Battle_ is a couch multiplayer game created by Johan Grönvall. Up to 4 players battle in an arena of floating platforms over a surface of water. The players use abilities to fight one another. The abilities nearly all have creative and unique uses and interactions with one another. The last player standing wins the round, and a leaderboard of each player's win is kept up to date each round.

[Open in the contract builder](https://game.singh.gg/docs/project/contract/#c=zVvhjhs3kn6VguCzR-OW2jawOOzkfIDHjhNnL44x41wOWAcQRZbUtNhkH8mWRgm8yDvsPmGe5FBFstWaGd9GwQEX5Ecm6u4i-bHqq6-KzM-TLfqgnZ1cPK0mUUeDk4vJpesMXIoYDcKkmrTYLtGHycVfJ9fCiwauXS_3k2ryUmgHb3uLYVJNvtFtu4crERpUkx-ryVYrdJOLyaSaeLejr3-e6Ijt5GKyDu2kmljRYnrudhb95GL2tJp0TtsYJhdPqsmuQU8vGL2sr6OI-K2QjbY4_0jDKWfxhwbt5GLyvkFYixbB7WyAgFv0woA0KLzZg1Zoo15psTQIgewEEFaBFBaiFzboqJ2FJcYdooXYYMvfWrOvwOgNgrbQedxq1wcQIei1bdHGMJ9Uk074qIWZXEx4hiODAYRHcFIKglcYs4dlv17va22lazuDESeEeIshirZLQEinMiQBzYr--lQNqGkbTkAteFmn1dZvbIi-lzyr97TFPNc7ML6AlfYhzmhO0BmxR88gCSkxBAIG9MgSbLUAAcs-RmfBMXLAHgRBekRbwa7RsoGdNgZascGE7Qjz6OD-uRVzXxm3FCbtGrRp-49QH3_OgPeW9x2ch0Z4RUOk-Z8I9lrHE8A-BvI7i7D0wsoGOvSwQhF7j9CiX6MCbaODVmjCR8cGpGtbHQMtWUQwKEKEp09A6dUKPdoISuxv-dolG8e84oCqom2A1oU4mKNHOqFoyOQOcTM_2eOaE0B4Y8Gjwa2wkQNMYYeWgg-kESHgLXd76RSCDuCRVgBCehcCGG03qMoX7HAoFLgVLFHbNai-M1qKSF9YBW75EWWERqMXXjZ7MsgOUMFWB700WPF7KMKefGHljHG7W5HrWgTCYTBOvok3OsQAuGVOcP26AU3o9kbBkuND8mbmuGjQ6yispG2OjVPhVKzjvvvdDkcE-LJBuQmwc36zMm4HXQIwB9JKW6JE9o2KFuX3sOotB05iQwIcGhFAwDfXr5yEpXFyk9CL-w4VrgKERnhUsNxD6zzFs6DIJ_MGwegtuxwxz5oDN8zV_DZPfn6uyYkD7UaZWqA4Lr7QiC2CdePpnQpyDsUD0K9QxAb-QwT0B8yf_DNCTeRYv-N_sQm2UGiVEaCkEzWGmh_dIdtzOD-_1j8hXEthMCQqSAaBfr84P_9gz9PMYImihZ1Wsaljo-XGEh-H9KHSHmU0-2Qh7bWnSEmTfBRA9p55ZBH0T_heo19Anb6GM5yv5xUsaIAfyD48h6UImP4-zzZ4iq-FjM4vpvM0Lb9Gnx8H6LzjMLQuaoliafbA88xTz6vbaUUZxRmjKSVC2CF2Yf7B0j-EB5G5mP1FG5NX_8LuSyLSNqIPKCMtjVYpZCR_Y2gCrikjw5m20vSKXvG4MiiJJvLDMCVu0G2LSouIZg9odKstUcloDte9XwmJcJW-187muVyJvRQh1jxrWHnX8jSw1TGiJ27J2IcIIRtpdPyCgq7rIye_0azSthEMDz582KL8-eoTPIf056tPMINnZ8N_fPgglYv54dtP0_LHA-hDgaMMaZ1vhSlG3356kCJYOhu17VmgSPqm7zg1QituYOl6Ii7pehsp4Lywaxxh8tK1SwKKZvsQ3tBOcGqSxUuPXrk4Pwdycog7l7ef0ToktOI2Z86DMEajqt0WvRFdR1PLkIYqZxD6zVnYu96D7w2GKeTXa-nslrIqCOPsGkQhqI6imiSAjsChXKXsW4u2M3q1T0lY0N4stSVGYzdimXGW_HSrQy8MHOJNWFXThNmCRgUr5yXWZMKBtooSh_MpPsiXj1BKiLiuc7Rj9ZE3J4w4LhRCg0LNSFB54IxYgeg6syclJtEYhrhWg3fW1imcKRTqJyJixqeEdRmujMAW8s6nrFVm4WyCKY2KBIMAi330wpTBCCXWHVPwIjbk80T_BiOvYryDabygDVpiJuX6pcFZiEJuKEH0lka2ChXsSNuMok__hLNXg254TQjDfyIxT6EEBkNA14em3lgnN0u22na9CUgrs87ONtoYcoNmH7QMsHRKJ9qOK-fbAGcUE8LuYbAwk6LjCiEStRFbJJcinNg5jgK2EfFn9elBYlHOh8mBiLhpLQ9y_L2moN4cAjjiTfyZXqWFjgI723uQcPjSBtKLJpFsAhNv0B8RbIjeWSbhPjTJFylKDmukJRrnAmaRdCsPv3WRgo_VcZeUi_Q6oidVz2o1poQ8iNJGmBUJMVbxwp9avtzJvW_stjcWPcN-5eTm92Zg-vb-kiZFYhlGGx33wG9mb_qhIeHCFQmBltV5faDVO3Os-OdDdWRdJDmYHW65h0b8JLwKFaluJjG86YyjhBcqCi-02O5BRAqGMIf3DXJsV9C4HemyCpROfkxwCVMMwtmKuJIirY-sh11vVcgbAq3opqNAepGy48uSbAM8hMtE8ymRZwBGL3ikogRWPZWqKbtepKTl5KbQU07ltAta1mpvRavlLafL9M5E-D0JNwEKVRbtQ67B1UpLzVl74TFEHXuKrkUFWZM8mf_rr7_8_cn8z4spBEcRLmQM4LV0ssFIQFKkasm19ZiSQtRyw8UCCsXT-NaRBOhz8blCT6FyUCJU5XIYlczkPJS15eD5ArboKXMMiOhITg6WNg2i2JAWE61YY0p3jV43s9DhsOYEyEjSxEbEA67FbgUe18IrQzknby79_igAW2P_SIWRIHYdbfo79LN3bod-9n3HhTVH9ZvgjBgJmS8F1aWkztSs76BOe82b0_HHfVesa26WcHG6s5TjBmZmBDgWk9Ddwxm9QnzgK357CKp6i8ZJHffp97zgnCjf5Z3qO0reKJ1VeXCiM6rht_S47U3UnRlUX5ko4cAiJsoG2j7EvB2UjHbEZpzQnPd9RzWpYx_JNtIm5rEI3dR48Kn503dg9ArlXhr8oxHnVx6tUHigy3_aATqiy_x5YczquFzJT--l0td9QHgI7zUx5SuMzo4d60XyI9I3sfFuRxsXovAxMUBE32qrKThhRYbYWYpW-dvT-Z9-_eXvz-ZPwhe0qeejHuQ5kW42mCrU0Dgfk3HyHErmsNI3JMrI8hJXVJ4OzJt87fvO2fQcbzrt94nK12m9EDpB3UNhD5_RDpLz442QkapVQyGSe1epw5G-GsXgJTdbroTSPXHuK2aE-k2SJyUChwFkKoTJnQr1sN3Cq0f6halXW1gsaYw0xCJFUf5W20AS8ugF9slDqcOim9iKhFsjDPC7mbmmCUqWWF4oLcxBIFFK-pyeSjWhtjhzq1nQ64aFJGWSmU9I8EJThC6J_W3QIaKNv_7yD-XsI4qUCLy6p7NO36AZcgoE1j9eWOVaaqJS3U_S3biAMy5V0hpGm_CevAXe5dk-hFLUsSgX46ou5UQi2tUoi3GO6zwlrciZf5SgEkR23RvhIXTa8uLfrIouSJNeouXOgihkr3QQXYfCB-qKGoTGGapsatkIv9ZcvGRXvOWXDbecqLMmApbO9LEEd4lEte36SC3HVlhW3n804rpuvLYbeAxf0f5cif3vpbArsf-84Hulqf8ckfsoQA0P9gFueIzFX4kaLga2wmiVxT9v-UCIg1tMUwcqM4SWOnIFRRp81FoZWiq0W8_hyaKC0PjebiDyTBazpxXMnlUwn88XFax9ypv86PHTCh7nR1OSdB1yBzvXolxtVFTULt0NpMhK5X0rQqjXXmwpE3fCi5boNsXl69QOythfiT0olB65J5IXfDR_aUSbxxVAjN2SbtLop1-U1lLZPtD2t1sSNwdL8xKpZCRP8CG8TyauMDjTj4I0v0C8pFlOphZ_RoXqI2oEICMxbvB4MrSlzqGOpa6Ds0y0VelaaYOhziqvGpMA-SCEvuucj6hSDnlzJzM1aBSk2oImtyZZyoo00ahxu1nZmJVxIpbwR6N-_eUfmEq9TAZJ7NEOOQzEisq7blxwZOnfajUT2oPQ7Yj1vuTcCy-dVSlFnS3SZy_mZVNgli1dHn769-fwbDEt9QDxNA79ItcHs89l5R79bBtmpfRxNgoZS-OmotIUnE1vcyeMnBAEL6fRMfkid0EWR_O5PZMLWFwuPt-qg7Po9XpN4aKYYZMIDdJ5rH3Kx9MKFi8WPGeWHqQ5rIyAIsIKUXE6O7t-_V8VMDtKg7DsfSD68xpXPN_oulpY3bLCmaYwo5nlmk8h99NLBZGVf3Q8MkNAgxEG4_xASwWFJgpa4eLf4NmBMJ4uODaGPpnEaVXaeQXtVKTkvJYcjHOVdQNE2tk_Gu1fuh3D98J7tztQ_rOTKP_S7T6jWNnsvZngJeXWTPq51v-awvWNVbjSVpNvlWTgMXDVv9KeuqgsyywIss2TX-JaWxIyOV0rL3apDoGzBf-KCxgx3uKvTyp4-uMiNSsHzcqfqd6njaKRvx7Ffj5MFRGySXgOT-dPFrChVnnqe_OMaIKo4Pxcj5Zyfs7eQCQh-uhmma1Jijkvk8YgRqnIH5KcLqozOtgJHelFaN2WOX3IfOA6tNquSwyP5EvpTh6R4qNwRHuN4JYglXLOUykvyFNJrgxEtkI0gb3cO2Mo_4547SpLn4fwbmBs-Iu2SLEpQ-nP81tccwxKPmF14HnYNdQPI7hI26bqnNO_6yKf0kOZNOFUF1UcRmc0Za9TNc8DeJduFVCeM3pt04tUOZTSF7bcw6Qlrwzp49HyvtaR5An1LOAyo5TX9J0lKopp59JWXZTafBzwLOqznm90zDKe55aL2Zp7IvP7jPIWXwARXqjppocK5VizHCqQ-dzEAL2ifVrpde9RTQeHi721aJIfez4tZTU_6gxFbolA9mvG_g_XkqQOH3D18FtoamCgd3mV9PnAT5_rVLL5z6vXa9dTK7eYLLrtIbzC4arDwT1y70Y7m6qG0uQsaueoKBmOCnur0HOBUgv1UUjq6OQzgZzeyYE8ql7m_g8lrlp4FElUsL15OkOcPSeBq-3mOmKXzwdLuktrKR88CjkBetcFWCId_Y4kZuMxEK3A2aLVtgBAIn4xrejwnS8LEDupWhEYbs83BbggGgXUW9wlmn-pveQyrdjKuF1r6icJiyxvKj7q2IEsbw945c6WDolS8pUDbt02qGpWfsv9GLYzjvwj8qMFNcIqio0EDp2A87d3R_TUXvOZaZLKHV7K_d50mpebhp13HfqiAjKZFzE7guRVObwQJrn3bdKsOaY987IRfbpdEj8_0cPhyHDMLHRbaC7xX7oTgao-8EXq4wy0mPlIYvrd8i5zpiCZz9rtViekTKA-kPrFkMQk936Zzi3QPQeqJqTv6UYaS6fUoacnnNFTK5pK_0x0Y8i-VGuElyJgSTCHEn9fmoiJ9Udhl7S90H7pvMVBm91pCxBfsWRuUk-r69CmrR1bk84ZxZ3XwPKa7sn8PzNmsOqEWyp0byOGOrDn1sdcdynkZu3pCbWFtITH8P2bdCQp8t2PM2HoStM09ce8IzoiIcUfPaYCzXKWT8dyOpR3KKdnCAmy6fHdqbvj8gWg24M_ZsgTuOkXrv7TWkZXVejXU6-hSGdOvP84nNPcvbVnDr0yOm3KOak6aihmRhgOmdkxUciGO-LkicMrud8kje6GVE5vzlLz3Ply0jsfGijkaawoUcH1d99-Wd64M4xYklRIB9B_evIv2Q-1p0q9w3yhI_U66at7rmkNC7k9PR7h1H3omv2J-_CtoKsJdzZh-LlMnzuHkWFJx3NZU6cMYkw52SnbxRgqr-m2WU4pB5to13Tt9QiNw1MdUt3Nt-hWrLDbg-E5HOFGw3hcU_PV82knHY6wKDgVO_y_v8ObqZVa_IfLIvnGLi1MK2p_FSgr-Ni3Hdcg-WS0gvDfvQ4N_5m6A-nun2zGHpa54R7vOrRxlLMxBzyPXw03h7k6jBCQ2myRWyW_E8HQ-dO5VFNFcj8FcCzynEfodZQOEnzkVIcnhSHTuuZwnd-kBZZrDYJcauj-sHi7B7Uw-rLVuYqmczT0kU6UW_HRDbdgQz2AfCpewuoTPe5F6d_8b-6WCS_1evgCIztMDtCy_Wd4Qzd_8pH48afppumeD1WZ3coRcUGd_yNJnwzD9C6M5M1huIY-crePwnMd_zhF9tCUOkL8VDA_9qeAefCwMrHH42zJ9z95P0cQl-xgkFxSOuOSAvRCm3B0VWV8RyIlk7QX6pDEUmAfPUwXXNh4IFOhStl6iOHO0bXRkFMM6aiPvZaaL3NpbuJzz2c7hnQOZ_QSX0x2rdX0Cto4vaO60hXaHET1kYszgen4KAxjniwQlDjl9jlVm0lj163owj3ZqaOOjFAQer4Ln-548DWFzuOspXOmb66_e0tHDqBEFMdR_h2lF_a9drA0sF49WE-iiJshdDFtOCmlXq4VUlLT62QkOnGK4ExSKXWR7knT6erD4f9soD_LJXxr0x03OXweKtjgfunofyOgt5fprj3lZ7qr0CGtJ5u7B7CRIVJNgym69Rz4wuBWq56OCn4bJj9--h8) · Fingerprint `8d19df`

**Team**: Sarah Soucy, Caio Nunes, Jimmy Rashed · **Total**: 170 / 160

| Type | Item | Pts | Owner | Where | Done when | Partial |
| --------- | -------------------- | --- | ------------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Core | Global state machine | 10 | | `lib/StateMachine.js, src/main.js` | The game owns several clearly identifiable states and can transition between them cleanly, like in previous assignments. | State transitions are occasionally buggy/incomplete |
| Core | Instructions | 5 | | `src/states/InstructionsTitleState.js` | A first-time player can access the instructions via a button on the title screen, which will make them transition to InstructionsTitleState on the Global state machine | Instructions are unclear or hard to access |
| Core | Git usage | 5 | | | One branch per feature merged into main, with commits on at least 10 different days. | Branches are used, but most commits are in the last week. |
| Core | Inheritance | 10 | | `src/entities/GameObject.js, src/entities/platforms/Platform.js, src/entities/projectiles/Projectile.js, src/states/player/PlayerState.js, src/states/player/ThrowState.js` | Code is reused across linked classes instead of being duplicated and object hierarchy is clear, visible, and easy to follow. | Some code duplication exists even though it could be placed in the inheritance methods. |
| Core | Types & JSDoc | 10 | | | The Checks workflow passes on the final commit, every function and class has a JSDoc block, and typedefs shared by more than one file live in src/globals.d.ts. | The Checks workflow passes, but some functions or classes have no JSDoc block. |
| Feature | Death Laser | 10 | Sarah Soucy | `src/states/player/PlayerDeathLaserState.js, src/entities/projectiles/Laser.js` | A player fires a continuous laser beam whose thickness scales with their size, bouncing off platforms and eliminating any player it touches. The beam pushes platforms back while firing, and when two beams collide, they either merge into a single stronger beam or clash at an intersection point depending on their angle. | Not all acceptance criteria are met, but at least half of them are |
| Feature | Invulnerable Rock | 10 | Sarah Soucy | `src/states/player/PlayerRockState.js` | A player transforms into a bouncing rock that is completely immune to lasers, explosions, and enemy attacks, though they still die if they fall out of bounds. The rock ricochets off platforms, knocks back loose objects, and instantly eliminates any player it touches regardless of its speed. | Not all acceptance criteria are met, but at least half of them are |
| Feature | Grenade | 10 | Caio Nunes | `src/states/player/PlayerGrenadeState.js, src/entities/projectiles/Grenade.js` | A player throws a spinning grenade that bounces off platforms before detonating after a short fuse. The explosion eliminates any players inside the blast radius and sends nearby platforms and physics objects flying outward. | Not all acceptance criteria are met, but at least half of them are |
| Feature | Shrink + Grow Ray | 10 | Caio Nunes | `src/states/player/PlayerRayState.js, src/entities/projectiles/Beam.js` | A player fires a ray that visibly shrinks or grows whatever player, object, or platform it hits across distinct size tiers. If a player is at least two size tiers larger than an opponent, walking into them immediately eats and eliminates the smaller player with a burst effect. | Not all acceptance criteria are met, but at least half of them are |
| Feature | Bow and Arrow | 10 | Jimmy Rashed | `src/states/player/PlayerBowState.js, src/entities/projectiles/Arrow.js` | Holding the button draws a bow while floating in low gravity, allowing the player to hold a full charge indefinitely without auto-firing. Releasing launches a rotating arrow whose speed scales with draw time, embedding into platforms or eliminating players on impact. | Not all acceptance criteria are met, but at least half of them are |
| Feature | Rock Throw | 10 | Jimmy Rashed | `src/entities/platforms/PlatformRock.js, src/states/player/PlayerRockThrowState.js` | Activating the ability slightly shrinks the source platform and lifts a small circular chunk into view. The player can walk while holding it, with jumping disabled. Releasing launches the chunk as a dynamic platform. | Not all acceptance criteria are met, but at least half of them are |
| Technique | Sound & music | 5 | | `assets/sounds/, src/config/sounds.js, src/config/music.js` | Background music + UI interactions (almost) all produce a sound + when an action is produced (ability used) | Background music + Some UI interactions + not all actions have sounds, but some have. |
| Technique | Collision | 10 | | `src/objects/Arena.js, src/entities/GameObject.js` | All platforms, entities, players and objects collide with eachother, no objects should clip through each-other or overlap. Players are allowed SOME overlap with eachother, about up to 50% of their respective bodies each. | Some objects clip through eachother. |
| Technique | Physics engine | 10 | | `lib/Matter.js, src/services/physics.js` | Matter.js bodies dictate all the movement and all of the entities are driven by the Matter.js engine. | Matter.js is only used for some entities. Some objects are registered incorrectly. |
| Technique | Entity state machine | 10 | | `src/entities/Player.js, src/states/player/` | The player has different states for idle, movement, jumping, falling, squishing, death and each respective ability. | Some abilities dont have states, states are not separated correctly. |
| Technique | Sprites | 5 | | `src/config/sprites.js, assets/BOPL_HOLY_GRAIL/Assets/Texture2D/` | All players have different sprites for the different ability states. Sprites are scaled based on player size. | Some sprites are missing for certain major features/abilities. |
| Technique | Animations | 5 | | `lib/Animation.js, src/states/player/PlayerState.js` | The player should animate in each of the states, (example: the player should visibly pick up the rock for the rock throw feature) | Some jumps between states are jarring + some animations are missing. |
| Technique | Juice | 10 | | `All player states + interaction files.` | Players leave coloured trails on platforms, explosions are animated, players squish are animated and leave splats, all abilities possess their own juiciness in expressive animations. (juice is omnipresent) | Not every ability/major feature has it's own juice. |
| Technique | Data-driven content | 10 | | `src/config/maps.js` | Maps load successfully from pre-made JSON map data. | Only some maps load correctly/Maps load, but rotation/position is inaccurate. |
| Technique | Gamepad input | 5 | | `lib/Controller.js` | Each player can play with connected controllers, keyboard can be used by a seperate player. | Only controllers or keyboard works individually. |

## ⚙️ Mechanics

### Death Laser
* **Size Scaling:** Beam width scales directly with the firing player's `sizeTier` / scale (`beamWidth = baseWidth * playerScaleFactor`), producing wider collision sweeps for larger players.
* **Surface Reflection:** Raycasts from the emitter to the first surface hit, computes the reflected direction $\vec{R} = \vec{D} - 2(\vec{D} \cdot \vec{N})\vec{N}$ using surface normal $\vec{N}$, and continues tracing up to a max bounce count or range.
* **Combination & Interference:**
  * **Combination:** Beams converging along a shared path or hit point merge into a combined beam state with increased visual thickness and amplified push force.
  * **Interference:** Opposing or intersecting beams (crossing at greater than 90 degrees) cancel up to the intersection point or create a deflected/neutral node rather than silently double-stacking.
* **Push Impulse:** Applies knockback force to non-killed physics bodies and constrained platforms along beam direction $\hat{d}$ scaled by beam size:
  $$\vec{F} = k \cdot \text{beamSize} \cdot \hat{d}$$

### Invulnerable Rock
* **Damage Immunity:** Blocks all damage from hazards, lasers, explosions, and enemy attacks, including high-speed bounce impacts; out-of-bounds falls remain lethal.
* **Restitution & Momentum:** Uses a bounce coefficient (`restitution` between `0.7` and `0.9`) to ricochet energetically off static and dynamic surfaces while transferring momentum to players and loose bodies.
* **Instance Isolation:** Each activation instantiates an independent rock state/entity with its own timer, transform/velocity, and collider so multiple active instances in a match never overwrite one another's lifecycle or cleanup.

### Grenade
* **Fuse & Detonation:** Starts a deterministic fuse timer (~1.5–2.0s) upon throw, spawning an explosion at its exact world position and despawning on expiry.
* **Blast Radius & Line of Sight:** Evaluates all players and dynamic bodies within `blastRadius` for elimination and radial knockback; checks are tuned so thin 1-pixel platform seams do not randomly block close-range blasts.
* **Surface & Hold Edge Cases:** Bounces off platforms with predictable restitution and angular spin. If the platform beneath a player disappears while holding or charging a grenade, it releases cleanly without locking player input.

### Shrink + Grow Ray
* **Discrete Size Tiers:** Targetable players, objects, and platforms track an integer `sizeTier` (`base = 0`, shrunk `-1, -2, ...`, grown `+1, +2, ...`) mapped to visual scale, hitbox radius, and mass/gravity parameters, clamped at min/max bounds.
* **Low-Gravity Aim:** Applies low-gravity float while holding the ability so players do not drop out of mid-air aim.
* **Eating Condition:** Evaluated continuously on player-vs-player overlap:
  * If `playerA.sizeTier - playerB.sizeTier >= 2`, `B` is eliminated immediately, `A` triggers eat feedback (SFX, particle burst, brief hitstop/animation), and `B` cannot deal collision damage to `A` on that frame.
  * If the delta is less than `2`, standard contact/push physics apply without elimination.

### Bow and Arrow
* **Indefinite Charge & Float:** Draw power (`charge` clamped to `[0, 1]`) ramps up over a short draw duration while applying low-gravity hang. Holding at `charge = 1.0` keeps the arrow nocked indefinitely without auto-firing or forcing a drop.
* **Projectile Kinematics & Tunneling Prevention:** Initial launch speed (and optional gravity drop) scales with `charge`, and the arrow rotates to align with its velocity vector in flight. Surface hits embed/stop cleanly without tunneling through thin platforms at maximum draw speed.

### Rock Throw
* **Source Platform Shrink:** Reduces the source platform's current scale by 5% per use, down to a minimum of 25% of its original scale.
* **Dynamic Circular Platform:** The chunk uses the circular snow-platform sprite and stays visible as the player lifts and carries it. It gains solid collisions and world gravity when thrown.
* **Airborne Guard:** Activating the ability while airborne with no platform beneath the player aborts cleanly without consuming the ability cooldown.

## 🤖 State Diagram

#### Game states:

```mermaid
stateDiagram-v2
    [*] --> TitleScreenState

    TitleScreenState --> InstructionsTitleState: Select Instructions
    InstructionsTitleState --> TitleScreenState: Back, Escape, Enter, A or B
    TitleScreenState --> SettingsState: Select Settings
    SettingsState --> TitleScreenState: Save, Escape or B

    TitleScreenState --> AbilitySelectState: Select Play
    AbilitySelectState --> TitleScreenState: Empty lobby, then Escape or B
    AbilitySelectState --> RoundSetupState: All joined players ready, then Start or START!

    RoundSetupState --> PlayState: Countdown ends
    RoundSetupState --> TitleScreenState: Escape or View
    PlayState --> TitleScreenState: Escape or View
    PlayState --> PostGameState: No survivors, or one survivor from a multi-player arena
    PostGameState --> RoundEndState: After 2 more seconds of arena simulation

    RoundEndState --> RoundSetupState: Enter or Start for the next round
    RoundEndState --> TitleScreenState: Escape or B
```

## Player Entity State Diagram

```mermaid
stateDiagram-v2
    [*] --> Alive: Spawn during round setup
    state Alive {
        [*] --> PlayerIdleState

        PlayerIdleState --> PlayerWalkState: Move input
        PlayerWalkState --> PlayerIdleState: No move input
        PlayerIdleState --> PlayerJumpState: Jump pressed on a platform
        PlayerWalkState --> PlayerJumpState: Jump pressed on a platform
        PlayerJumpState --> PlayerFallState: Vertical velocity reaches zero or becomes downward
        PlayerJumpState --> PlayerIdleState: Lands during jump
        PlayerJumpState --> PlayerJumpState: Jump pressed after landing
        PlayerIdleState --> PlayerFallState: Bound platform lost
        PlayerWalkState --> PlayerFallState: Bound platform lost
        PlayerFallState --> PlayerIdleState: Lands
        PlayerFallState --> PlayerJumpState: Jump pressed after landing

        state AbilityChoice <<choice>>
        PlayerIdleState --> AbilityChoice: Ready ability pressed
        PlayerWalkState --> AbilityChoice: Ready ability pressed
        PlayerJumpState --> AbilityChoice: Ready ability pressed
        PlayerFallState --> AbilityChoice: Ready ability pressed
        AbilityChoice --> PlayerThrowState: Grenade, Grow Ray, Shrink Ray or Bow
        AbilityChoice --> PlayerDeathLaserState: Death Laser
        AbilityChoice --> PlayerRockState: Rock
        AbilityChoice --> PlayerRockThrowState: Rock Throw with a source platform

        state PlayerThrowState {
            state ThrowChoice <<choice>>
            state "PlayerRayState (grow)" as GrowRay
            state "PlayerRayState (shrink)" as ShrinkRay
            [*] --> ThrowChoice
            ThrowChoice --> PlayerGrenadeState: Grenade
            ThrowChoice --> GrowRay: Grow Ray
            ThrowChoice --> ShrinkRay: Shrink Ray
            ThrowChoice --> PlayerBowState: Bow
        }

        PlayerThrowState --> PlayerFallState: Throw animation finishes
        PlayerThrowState --> PlayerJumpState: After grenade release, jump pressed while grounded
        PlayerThrowState --> AbilityChoice: After grenade release, ready ability pressed
        PlayerDeathLaserState --> PlayerFallState: Laser recovery ends
        PlayerRockState --> PlayerIdleState: Rock expires while resting on a platform
        PlayerRockState --> PlayerFallState: Rock expires while still moving or unsupported
        PlayerRockThrowState --> PlayerIdleState: Throw animation ends while grounded and bound
        PlayerRockThrowState --> PlayerFallState: Throw animation ends without grounded support

        PlayerIdleState --> PlayerEatState: Eats a player at least two size tiers smaller
        PlayerWalkState --> PlayerEatState: Eats a player at least two size tiers smaller
        PlayerJumpState --> PlayerEatState: Eats a player at least two size tiers smaller
        PlayerFallState --> PlayerEatState: Eats a player at least two size tiers smaller
        PlayerEatState --> PlayerEatState: Eats another smaller player
        PlayerEatState --> PlayerFallState: Bite animation finishes
    }

    Alive --> PlayerDeathState: Lethal hit, squish, eaten, water or out of bounds
    note right of PlayerDeathState
        The player is eliminated on entry.
        The state stays active until arena cleanup.
    end note
```

## 🗺️ Types Table

| Thing with types | Base class    | Subclasses                                                                                                                             | What the base class shares                                                    |
| ---------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Game object      | `GameObject`  | `Player`, `PowerUp`, `Projectile`, `Platform`                                                                                          | Position, velocity, falling, collision, `Update()`, `Render()`                  |
| Ability          | `Ability`     | None: each ability (Grenade, Ray, Bow, Death Laser, Rock, Rock Throw) is an `Ability` configured in `src/config/abilities.js` | Cooldown, icon, owner, `Activate()`, `CanUse()`                               |
| PlayerState      | `PlayerState` | `PlayerIdleState`, `PlayerWalkState`, `PlayerJumpState`, `PlayerFallState`, `PlayerDeathState`, `PlayerThrowState`, `PlayerDeathLaserState`, `PlayerRockState`, `PlayerRockThrowState`, `ThrowState` | State machine (`Enter()`, `Update()`, `Exit()`)                               |
| ThrowState     | `ThrowState` | `PlayerGrenadeState`, `PlayerRayState`, `PlayerBowState`| Abstract base for throw powers, run inside `PlayerThrowState`. Shares `Enter()`, `Update()`, `Exit()`, owner/aim refs, projectile spawn, cooldown, and a finished signal |
| Projectile       | `Projectile`  | `Grenade`, `Arrow`, `Beam`, `Laser`                                                                                                    | `OnCollide()`                                                                 |
| Platform         | `Platform`    | `CirclePlatform`, `RoundedRectanglePlatform`, `PlatformRock` (extends `CirclePlatform`)                                                   | Mass, center of gravity, sprite, theme (used to pick the right sprite)        |



## 🧵 Wireframes

![Title screen](./docs/wireframes/Bopl_Mockup10.png)

The title screen has a few different options, such as tutorial, credits, language and play. For our version, we will only need Play, Tutorial and Credits, since we only will be having local play and the game will be english only (sorry francophones).

![Menu Selection](./docs/wireframes/Bopl_Mockup2.png)

Here we see the player register and customization screen, where the player can select their color and abilities for the game. It also displays their control type (controller or KBM).

![Gameplay 1](./docs/wireframes/Bopl_Mockup1.png)

As highlighted in the image, we can see two sample players in the map. The map has platforms contrained to a point in space, so they aren't affected by gravity like the players are. The players, however, will stick to platforms and defy gravity, until they jump and become affected by gravity again. We also see that players leave juicy goo trails on the platforms that they touch and walk across, and their three abilities are visible as nodes above their heads.

![Gameplay 2](./docs/wireframes/Bopl_Mockup4.png)

Here we see some game juice in action: When a player gets stuck between two pieces of collision, they get squished, spray their goo color on nearby platforms and play a distinct splat animation and sound.

![Gameplay 3](./docs/wireframes/Bopl_Mockup5.png)

Here we can see a demonstration of the Laser Beam major feature: When two players collide beams, they combine into one big beam. Notice how the in-air player has no gravity when using the laser, and has a different sprite than the grounded player.

![Gameplay 4](./docs/wireframes/Bopl_Mockup6.png)

Adding onto this, the laser can displace platforms from their constraint point, however, when the laser stops pushing the platform, it will sprint back into its contraint point. We've seen similar demos in Matter.js.

![Gameplay 5](./docs/wireframes/Bopl_Mockup7.png)

Now, we see when two lasers combine at a > 90 degree angle, the beams will clash instead.

![Gameplay 6](./docs/wireframes/Bopl_Mockup9.png)

While using an ability, all other abilities become locked, and the nodes become invisible. Their cooldown timers still go down in the background. We see that certain abilities, such as the bow and arrow as seen in this picture, have distinct animations and influence the player's gravity.

![Victory Screen](./docs/wireframes/Bopl_Mockup11.png)

Victory screen shows the winning player(s), updates global score and displays the leaderboard. This transitions into the next map/round.

## 🎨 Assets

#### All the assets are taken directly from the bopl installation file. There is no link as they all come packaged with the game when installed. Here is the link to the steam page: https://store.steampowered.com/app/1686940/Bopl_Battle/

### 🖼️ Images

- The sprites and assets used belong to the original Bopl Battle, created by Johan Grönvall. We take no credit for them.

### ✏️ Fonts

- We are currently research for free alternatives that resemble the Bopl Battle font, so exact credits are to be determined.

### 🔊 Sounds

- The music in the original Bopl Battle, which we will be reusing, is credited as belonging to "Jupiter V". All credit for the music used in this project belongs to them.

## 📦 Code Packages

None. Everything outside `lib/` is our own code.

---

## 🎬 Final Submission

> [!note]
> For the final, fill in the **Final evidence** tab of the Contract Builder (video timestamp, code link, and self-assessment for each row), then replace your contract section with the updated Markdown.

Video shared with Vik in Teams on _date_. Our itch.io page is _link_.

## 🧪 Playtest

> [!note]
> Fill this in with your contract amendment by December 11.

What our playtesters told us:

-

What we're changing because of it:

-
