Ton intuition est bonne, et le code n'est pas « n'importe quoi ». Les fondations sont saines : le core ne dépend pas de React, la description de pipeline est de la donnée pure, le scheduler est indépendant du tick, les adapters sont isolés. Le problème est un seul point de fuite de responsabilité, pas une erreur de conception générale. C'est justement le bon moment pour le corriger, parce que le reste tient debout.
Le principe à retenir
Un shader reçoit deux natures de données qui n'ont pas le même propriétaire :
Nature Exemple Propriétaire Cycle de vie
Paramètres d'expérience uBrushRadius, uGridSize, palette L'expérience / l'UI Changent à l'interaction, doivent invalider
Environnement de frame temps, résolution, view, pointeur Le moteur de rendu Recalculés à chaque frame, jamais stockés comme état
Aujourd'hui, les deux passent par le même Uniforms, et l'environnement est injecté par React. C'est ça, le problème. La correction tient en une phrase :
L'environnement est un paramètre de l'appel render, pas un état partagé.
Le modèle cible (minimal)

1. Un FrameContext pur
   // src/core/engine/types.ts
   import type { FrameInfo } from '../time/types.ts';
   import type { Point2D } from '../view/types.ts';

/** Données d'une frame, construites par la façade avant le rendu. Aucune référence WebGL. */
export interface FrameContext extends FrameInfo {
readonly width: number;
readonly height: number;
readonly view: { readonly center: Point2D; readonly zoom: number } | null;
readonly pointer: {
readonly position: Point2D;
readonly previousPosition: Point2D;
readonly pressed: boolean;
} | null;
}
FrameInfo reste la sortie du scheduler. FrameContext est la vue « moteur » de la frame. Pas de classe, pas de store, juste une valeur. 2. Le mapping environnement → noms d'uniforms, dans le core
// src/core/engine/frameUniforms.ts
import type { UniformValue } from '../pipeline/types.ts';
import type { FrameContext } from './types.ts';

/** Noms réservés au moteur. L'expérience ne doit pas les écrire dans son store. */
export function createFrameEnvironment(context: FrameContext): Record<string, UniformValue> {
const environment: Record<string, UniformValue> = {
uResolution: [context.width, context.height],
uTime: context.elapsedSeconds,
uTimeDelta: context.deltaSeconds,
uFrame: context.frameIndex,
};

    if (context.view) {
        environment.uViewCenter = [context.view.center.x, context.view.center.y];
        environment.uViewZoom = context.view.zoom;
    }

    if (context.pointer) {
        environment.uPointerPosition = [context.pointer.position.x, context.pointer.position.y];
        environment.uPointerPreviousPosition = [
            context.pointer.previousPosition.x,
            context.pointer.previousPosition.y,
        ];
        environment.uPointerPressed = context.pointer.pressed ? 1 : 0;
    }

    return environment;

}
Ce module remplace src/react/frameUniforms.ts. Il ne connaît pas React et il ne notifie rien. 3. Le runtime reçoit l'environnement au rendu
// PipelineRuntime
render(ticksDue: number, environment: Record<string, UniformValue> = {}): void {
// ...
this.executeFrameAndTickPasses(ticksDue, environment);
}

private executePass(pass: CompiledPass, environment: Record<string, UniformValue>): void {
// ...
pass.program.draw(this.uniforms, environment, pass.samplerBindings);
}
// CompiledPassProgram.draw
draw(
uniforms: Uniforms,
environment: Record<string, UniformValue>,
samplerBindings: readonly SamplerBinding[],
): void {
this.gl.useProgram(this.program);

    for (const [name, value] of uniforms.entries()) {
        this.upload(name, value);
    }
    // L'environnement est écrit après : il gagne sur un nom réservé.
    for (const [name, value] of Object.entries(environment)) {
        this.upload(name, value);
    }

    for (const binding of samplerBindings) {
        this.upload(binding.uniform, binding.unit);
    }

    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);

}
Uniforms ne change pas : il reste le store observable des paramètres d'expérience. C'est juste qu'il n'est plus le canal de l'environnement. 4. La façade React ne fait plus que construire le contexte
// GlazeCanvas.onFrame
const context: FrameContext = {
...frame,
width: canvas.width,
height: canvas.height,
view: view ? { center: view.center, zoom: view.zoom } : null,
pointer: pointer
? {
position: pointer.position,
previousPosition: pointer.previousPosition,
pressed: pointer.pressed,
}
: null,
};

const environment = {
...frameUniformsRef.current?.(context),
...createFrameEnvironment(context),
};

runtime.render(frame.ticksDue, environment);
pointer?.endFrame();
for (const listener of frameListeners) {
listener(frame);
}
Et le prop correspondant :
export interface GlazeCanvasProps {
readonly pipeline: PipelineDescription;
/** Uniforms propres à l'expérience, calculés avant le rendu. */
readonly frameUniforms?: (context: FrameContext) => Record<string, UniformValue>;
// ...
}
frameUniforms doit être lu via useLatest pour ne pas recréer le moteur quand son identité change.
Ce que ça corrige, concrètement

- Le lag d'une frame disparaît. L'adapter Shadertoy et SpeedLab ne s'abonnent plus après le rendu : ils fournissent leurs valeurs avant. iResolution existe dès la première frame.
- Le core redevient autonome. PipelineRuntime.render(ticksDue, environment) suffit ; un consommateur non-React n'a pas besoin de la façade pour avoir uTime/uResolution.
- La façade redevient fine. Elle traduit des contrôleurs en FrameContext et branche le DOM. Elle ne décide plus de la politique d'uniforms.
- Le store redevient ce qu'il prétend être. Les paramètres d'expérience invalident ; l'environnement ne notifie jamais.
- Les adapters deviennent déclaratifs. L'adapter Shadertoy n'a plus besoin de uniforms ni de updateFrame mutant un store ; il expose frameUniforms(context) et garde son état interne (fenêtre de frame rate) :
  export interface ShadertoyAdapter {
  readonly description: PipelineDescription;
  frameUniforms(context: FrameContext): Record<string, UniformValue>;
  reset(): void;
  }
<GlazeCanvas pipeline={adapter.description} frameUniforms={adapter.frameUniforms} />

Plus de useEffect, plus de useEngine, plus de subscribeFrame pour écrire. Le scénario redevient un simple câblage.
Les décisions de responsabilité que je te recommande

1. Un provider = un canvas. Le EngineStore est un slot unique ; deux canvas dans le même provider s'écrasent déjà. C'est cohérent avec ton lab : pour plusieurs canvas, on imbrique des providers. À documenter maintenant, à ne pas concevoir pour plus tard.
2. Uniforms reste global à l'expérience. Pas de portée par passe pour l'instant. Si deux passes veulent des valeurs différentes sous le même nom, c'est le signe qu'il faut renommer ou séparer l'expérience. On ajoutera du scoping quand un cas réel l'exigera, pas avant.
3. Les noms d'environnement sont réservés. uResolution, uTime, uTimeDelta, uFrame, uView*, uPointer*. L'environnement gagne toujours. Un garde-fou simple : au premier rendu, si un de ces noms existe dans Uniforms, lever une erreur explicite. Ça évite le bug silencieux sans construire un système de déclaration.
4. Les noms Shadertoy restent la responsabilité de l'adapter. iTime, iResolution, iDate, iFrameRate sont fournis par l'adapter via frameUniforms, pas par le core. Le core ne doit pas connaître Shadertoy.
   Ce qu'on ne construit pas maintenant

- Une déclaration d'uniforms dans PipelineDescription (nom, type, source). C'est séduisant, mais aucun scénario n'en a besoin aujourd'hui. Le jour où tu veux valider les uniforms manquants ou les typer, tu auras déjà la séparation environnement/paramètres, et la déclaration sera une couche additive.
- Le scoping par passe.
- Les matrices, tableaux, ivec/bvec.
- Le multi-canvas partagé.
  Ces choix sont réversibles parce que la séparation principale est faite. C'est exactement le genre de base qui ne te coûtera pas cher plus tard.
  Ordre de refactor recommandé
  Trois petits pas, chacun laissant l'app fonctionnelle :

1. Corriger le cycle de vie. Introduire FrameContext, createFrameEnvironment, render(ticksDue, environment), brancher frameUniforms dans le canvas, déplacer l'adapter et SpeedLab avant le rendu. Supprimer src/react/frameUniforms.ts.
2. Clarifier le store. Supprimer les écritures d'environnement dans Uniforms, ajouter le garde-fou des noms réservés, simplifier Readout pour lire le FrameContext.
3. Nettoyer les détails. Vérifier l'arité des valeurs dans uploadUniformValue (erreur claire au lieu d'une erreur GL silencieuse), et documenter dans ARCHITECTURE.md les décisions « un provider = un canvas » et « paramètres vs environnement ».
   Ma recommandation : commence par le pas 1 seul. Il corrige le vrai bug, il remet la politique au bon endroit, et il ne touche pas au modèle de données. Le reste peut attendre que les scénarios te disent ce dont ils ont vraiment besoin.
   Tu veux que je te détaille le pas 1 sous forme de plan de fichiers/modifications précis, ou tu préfères d'abord valider ou discuter un point du modèle (par exemple le frameUniforms par prop vs un abonnement pré-rendu) ?
