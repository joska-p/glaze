# glaze — Architecture candidate (hypothèse, non figée)

## Modules candidats

Chacun utilisable seul :

1. **gl-core** : contexte, programmes, textures, framebuffers, blit.
2. **pipeline** : passes et ressources, qui interprète la description.
3. **time** : clock et frame scheduler.
4. **view** : zoom et pan.
5. **params** : schéma de contrôles, indépendant de toute UI.
6. **shadertoy** : adaptateur de compatibilité.
7. **react** : composant de canvas, hooks, slot pour contrôles personnalisés.

Règles de dépendance envisagées : le cœur ne dépend jamais de React ; les adaptateurs dépendent du cœur ; la façade React dépend du cœur.

Point de vigilance : sept paquets dès le départ est probablement trop. Piste : démarrer avec deux ou trois paquets et des dossiers à frontières strictes, à promouvoir en paquets quand la coupure sera stable (voir Q-02).

Pan et zoom sont fournis comme petites fonctions optionnelles (D-24) ; le paquet qui les accueille reste à décider (Q-02).

## Note sur l'outillage

Le projet utilise **Vite+**, une chaîne d'outils unifiée autour de la commande `vp` (Vite, Vitest, Oxlint, Oxfmt, Rolldown, tsdown, Vite Task). Sa version 1.0 serait sortie fin septembre 2026 (source secondaire, à vérifier). Elle est récente : les agents la connaissent mal et risquent de produire des configurations Vite classiques. Les commandes utiles devront être listées dans `AGENTS.md`.
