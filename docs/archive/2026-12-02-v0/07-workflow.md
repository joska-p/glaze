# glaze — Workflow de travail

Les décisions se prennent en conversation avec Claude Sonnet 5.5, une question à la fois. Le code s'écrit dans opencode, avec les modèles gratuits, uniquement à partir d'instructions déjà tranchées.

| Rôle     | Outil                            | Ce qu'il fait                                               |
| -------- | -------------------------------- | ----------------------------------------------------------- |
| Décider  | Claude Sonnet 5.5 (conversation) | Scénarios, découpage, contrats, mise à jour de ces fichiers |
| Exécuter | opencode (offres gratuites)      | Une tâche petite et précise, avec tests                     |
| Valider  | L'auteur                         | Relit chaque diff, commit seul                              |

**Documents.** Ces fichiers restent la mémoire complète, réservés aux sessions de décision. Chaque session ne charge que ce dont elle a besoin (voir `00-lisez-moi.md`). Un `AGENTS.md` court (une page : charte, glossaire, décisions utiles, commandes `vp`, règle « en cas de doute, tu t'arrêtes et tu demandes ») sera écrit en session 4 pour opencode. Chaque tâche de code a son fichier `tasks/NNN-titre.md` : objectif, fichiers concernés, tests attendus, interdits.

**Boucle d'une tâche de code.**

1. Tâche unique, relisible en quelques minutes (D-13).
2. L'agent écrit les tests, l'auteur les lit.
3. L'agent implémente, avec un diff petit.
4. L'agent explique le diff en termes simples ; tout mot nouveau entre au glossaire.
5. L'auteur valide et commit.
6. Tout choix non trivial est consigné dans les fichiers de décisions.

**Règle de fin de session.** Une session de décision se termine par une mise à jour de ces fichiers : décisions ajoutées, questions fermées ou ouvertes, glossaire, journal et numéro de version dans `00-lisez-moi.md`.

**Amorçage.** Monorepo minimal créé à la main avec Vite+ (tâche 001), après vérification de la syntaxe dans sa documentation. L'outil v0 de Vercel n'est pas retenu pour la structure du dépôt (il produit surtout du React/Next.js, à l'opposé de D-02 et D-03) ; il pourra servir plus tard pour une interface de démonstration.
