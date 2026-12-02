# glaze — Constat sur la composition (en réflexion)

Date : 2 décembre 2026

## Symptôme

Difficulté à nommer `GlazeControllers` / `GlazeContext`. Le contexte contient des choses hétérogènes :

- contrôleurs (`view`, `pointer`, `clock`, `uniforms`)
- refs mutables partagées (`canvasRef`, `inputManagerRef`)

Ce n'est pas un contexte de contrôleurs. C'est un « sac » de ce qui est partagé entre le canvas et le consumer. Ce flou de nommage est symptomatique : les responsabilités ne sont pas bien découpées.

## Problème de composition actuel

- `<GlazeProvider>` + `<GlazeCanvas>` doivent être imbriqués ; le consumer ne peut pas utiliser l'un sans l'autre.
- `GlazeCanvas` écrit dans `canvasRef.current` après le premier render ; `CameraControls` lit cette ref dans un `useEffect`. Communication latérale qui sort du flux React.
- `GlazeCanvas` fait beaucoup (WebGL, runtime, scheduler, InputManager, boucle de rendu, uniforms, cleanup), mais ne configure pas les contrôleurs (c'est le provider). Et il ne peut pas fonctionner sans le provider (`useGlaze` throw si contexte null).
- Ni le provider ni le canvas n'ont une responsabilité claire et complète.

## Réponses de l'auteur (à ce stade)

| Id  | Réponse                                                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------- |
| R1  | « Je ne sais pas. Si on n'a pas besoin d'un composant, autant s'en passer. »                                                |
| R2  | « Je ne sais pas. Il faut que je voie dans le code pour le "sentir". On choisit une solution ; si ça va pas, on changera. » |
| R3  | Dans l'idéal, React est juste la façade.                                                                                    |
| R4  | Non, pas par défaut. Le consumer peut lui-même créer un `View` ou une `Clock` et les partager.                              |
| R5  | Le moins possible (exposé au consumer).                                                                                     |

## Conséquences pour l'architecture visée

- Le consumer doit pouvoir composer les pièces lui-même, sans imbrication forcée de deux composants React.
- Le cœur reste sans React (D-02) : `Clock`, `View`, `Pointer`, `Uniforms`, `PipelineRuntime`, `FrameScheduler` sont créables et utilisables hors de React.
- La façade React doit être fine : le moins possible de magie, le moins possible d'API exposée.
- Le provider centralisé (D-44) est remis en question : le consumer peut créer et partager ses propres contrôleurs.

## Décisions reportées / en suspens

- Renommage de `GlazeControllers` / `GlazeContext` : en attente d'une architecture plus claire.
- Rôle de `<GlazeProvider>` : à redéfinir ou à supprimer.
- Rôle de `<GlazeCanvas>` : à redéfinir ou à remplacer par un hook / des primitives.
- Gestion du cycle de vie WebGL et de la boucle de rendu : qui la porte ?

## Statut

Constat seulement. Aucun changement de code pour le moment.
