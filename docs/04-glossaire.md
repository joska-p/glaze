# glaze — Glossaire

Le glossaire fait foi pour le vocabulaire : code, commentaires, discussions.

| Terme                      | Définition                                                                                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Glaze**                  | Nom de la bibliothèque GPU.                                                                                                                                                  |
| **Consumer**               | Code qui utilise glaze : une expérience, son interface, une façade. Décide de la logique propre à l'expérience (interactions, registre de motifs, outils).                   |
| **Clock**                  | Source du temps. Transforme le temps réel en ticks dus. Ignore tout du rendu et du GPU.                                                                                      |
| **Tick**                   | Un pas discret de simulation.                                                                                                                                                |
| **Tick interval**          | Durée entre deux ticks, réglable.                                                                                                                                            |
| **Ticks dus**              | Nombre entier de ticks à exécuter pour la frame courante.                                                                                                                    |
| **Cellule**                | Une case de la grille d'un automate cellulaire, vivante ou morte.                                                                                                            |
| **Voisinage**              | Les cellules adjacentes qu'une cellule lit pour calculer son état suivant.                                                                                                   |
| **Génération**             | L'état de la grille d'un automate après un tick.                                                                                                                             |
| **R-pentomino**            | Motif initial classique de Conway (cinq cellules) qui évolue longtemps avant de se stabiliser.                                                                               |
| **Frame**                  | Un rendu produit pour l'affichage. Peut avoir lieu avec ou sans tick.                                                                                                        |
| **Frame scheduler**        | Décide quand produire une frame (continu ou à la demande). S'appuie sur `requestAnimationFrame`, qui n'est que le mécanisme du navigateur.                                   |
| **Render gate**            | Désigne le comportement « ne redessiner que si nécessaire », aussi appelé render on demand. Porté par le frame scheduler.                                                    |
| **Invalidate**             | Signaler qu'une frame doit être produite.                                                                                                                                    |
| **Pass**                   | Un shader qui écrit dans une cible (écran ou texture).                                                                                                                       |
| **Cible**                  | Destination d'une passe : l'écran (`'screen'`) ou une ressource (`{ resource }`).                                                                                            |
| **Resource**               | Texture ou framebuffer, avec ou sans feedback.                                                                                                                               |
| **Boucle / bord répété**   | Comportements aux bords d'une ressource : `repeat` répète la texture (tore), `clamp` répète le bord. Le mode « vide » est reporté (D-41).                                    |
| **Pipeline**               | Graphe de passes décrit comme donnée.                                                                                                                                        |
| **Blit**                   | Copier ou dessiner une texture vers une cible, généralement par un quad plein écran. Le mot « blip » employé en session était un blit.                                       |
| **Ping-pong**              | Deux textures alternées : lecture de l'une, écriture dans l'autre. Aussi appelé feedback.                                                                                    |
| **Tampon avant / arrière** | Les deux textures d'une ressource à ping-pong : la passe lit l'avant et écrit l'arrière, puis les deux sont échangés.                                                        |
| **Brush pass**             | Passe écrite par l'auteur qui injecte les valeurs du pointeur dans la texture d'état.                                                                                        |
| **Uniform**                | Valeur transmise au shader.                                                                                                                                                  |
| **Liaison**                | Association explicite entre un uniform de type sampler et une ressource lue par une passe.                                                                                   |
| **Unité de texture**       | Emplacement numéroté où le GPU lit une texture pendant un dessin. Le runtime y place la texture d'une ressource lue et transmet ce numéro au sampler de la passe.            |
| **Controller**             | Objet créé hors du canvas et injecté dedans (clock, view, uniforms).                                                                                                         |
| **Control**                | Descripteur de paramètre (type, bornes, valeur par défaut) qu'une UI peut afficher. L'auteur fournit ses propres rendus.                                                     |
| **Pointeur (Pointer)**     | Contrôleur de pointeur créé hors du canvas : position et position précédente en repère D-27, état `pressed` du bouton gauche, abonnement. Ne reconstruit aucun geste (D-19). |
| **Position précédente**    | Position du pointeur à la frame précédente, utilisée par un pinceau pour tracer un segment continu (D-42).                                                                   |
| **View**                   | Transformation de zoom et pan.                                                                                                                                               |
| **Adapter**                | Couche de compatibilité (par exemple Shadertoy).                                                                                                                             |
| **Facade**                 | Couche React fine au-dessus du cœur.                                                                                                                                         |
| **Description / Runtime**  | La description dit quoi, le runtime l'exécute.                                                                                                                               |
| **Experiment**             | Une expérience de PG\_LAB.                                                                                                                                                   |
| **iMouse**                 | Uniforme Shadertoy du pointeur : `xy` position en pixels (négative hors appui), `zw` point du dernier clic, les signes de `z` et `w` encodant l'état (D-43).                 |
| **Canal (Shadertoy)**      | Entrée `iChannel0..3` d'une passe Shadertoy, liée à un buffer ou à une ressource déclarée (D-43).                                                                            |
| **Buffer (Shadertoy)**     | Ressource intermédiaire A–D d'un projet Shadertoy, cible d'une passe et lue par les passes suivantes via un canal (D-43).                                                    |
| **Common (Shadertoy)**     | Bloc de code partagé préfixé au source de chaque passe d'un projet Shadertoy (D-43).                                                                                         |
