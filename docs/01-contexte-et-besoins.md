# glaze — Contexte et besoins

## 1. Contexte

PG\_LAB est un laboratoire personnel de creative coding, sur le web. Son seul utilisateur est son auteur, un développeur qui explore l'art génératif, la visualisation de données, les simulations et les outils visuels. Il n'y a pas d'audience externe ni de déploiement public.

Le laboratoire sert à prototyper des idées : algorithmes génératifs, automates cellulaires, expériences de shaders, séquenceurs audio, génération de palettes, et tout ce que la curiosité amènera. Le succès se mesure ainsi : l'environnement se fait oublier, chaque expérience charge vite, et passer d'une idée à l'autre est instantané.

L'auteur est à l'aise en code mais **débutant sur le jargon graphique**. Il veut **comprendre lui-même le code produit**. Les agents qui écriront le code doivent donc produire des diffs petits et lisibles.

## 2. Nature du projet

- La bibliothèque s'appelle **glaze** (D-22). PG\_LAB est le laboratoire qui l'utilise.
- Ce n'est **pas** une lib de graphiques au sens Recharts ou Konva. C'est une **boîte à outils de rendu GPU** (WebGL, fragment shaders) pour expériences de creative coding.
- Elle est écrite en **TypeScript**, avec un cœur indépendant de React et une **façade React** fine.
- Elle vise une approche **déclarative** des expériences, autant que possible.
- Ce n'est **pas un god lib** : plusieurs modules petits et indépendants, chacun avec une responsabilité unique.
- Elle est construite **par plaisir et pour apprendre**, avec contrôle total et légèreté. Elle ne cherche pas à concurrencer l'existant.
- Elle sera développée dans un **monde neuf**, un nouveau monorepo, sans accès au code existant.

## 3. Besoins exprimés

### 3.1 Fonctionnels

- **Zoom et pan** dans une scène.
- **Injection d'uniforms** depuis l'extérieur.
- **Contrôle du temps** : play, pause, vitesse.
- **Contrat compatible Shadertoy** : mêmes uniforms (`iTime`, `iResolution`, `iMouse`, `iChannel0..3`), `mainImage`, passes multiples avec feedback.
- **Ping-pong de textures** pour les simulations (automates cellulaires).
- **Dessiner dans l'état de la simulation** (pinceau), y compris **en pause**.
- **Rendu à la demande** : ne redessiner que lorsque c'est nécessaire (fractale).
- **Contrôles personnalisés injectables** : l'auteur crée ses propres contrôles, la lib ne les impose pas.
- **Interactivité riche** au sens large (navigation, réglage de paramètres, manipulation d'objets, dessin à main levée). Les quatre premiers besoins de cette liste sont prioritaires ; le dessin à main levée relève du consumer (D-19) ; la manipulation d'objets reste à qualifier (voir Q-08).

### 3.2 Expériences de référence

| Expérience                 | Ce qu'elle éprouve dans la lib                 |
| -------------------------- | ---------------------------------------------- |
| Visualiseur type Shadertoy | contrat Shadertoy, uniforms, clock, zoom/pan   |
| Automate cellulaire        | ping-pong, ticks, pinceau, dessin en pause     |
| Visualiseur de fractale    | rendu à la demande (render gate), vue zoom/pan |

**Critère de réussite global (D-11)** : la lib est réussie quand elle sait ré-exprimer ces trois expériences sans cas particulier dans le noyau.
