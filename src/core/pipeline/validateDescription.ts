import type { PassDescription, PipelineDescription, ResourceDescription } from './types.ts';

function assertValidResource(resource: ResourceDescription): void {
    if (resource.id.length === 0) {
        throw new Error('Une ressource doit avoir un identifiant non vide.');
    }

    if (
        !Number.isInteger(resource.width) ||
        resource.width <= 0 ||
        !Number.isInteger(resource.height) ||
        resource.height <= 0
    ) {
        throw new Error(
            `La ressource "${resource.id}" doit avoir une largeur et une hauteur entières positives.`,
        );
    }
}

function collectResourceIds(resources: readonly ResourceDescription[]): Set<string> {
    const resourceIds = new Set<string>();

    for (const resource of resources) {
        assertValidResource(resource);

        if (resourceIds.has(resource.id)) {
            throw new Error(`La ressource "${resource.id}" est déclarée plusieurs fois.`);
        }

        resourceIds.add(resource.id);
    }

    return resourceIds;
}

function assertUniquePassIds(passes: readonly PassDescription[]): void {
    const passIds = new Set<string>();

    for (const pass of passes) {
        if (pass.id.length === 0) {
            throw new Error('Une passe doit avoir un identifiant non vide.');
        }

        if (passIds.has(pass.id)) {
            throw new Error(`La passe "${pass.id}" est déclarée plusieurs fois.`);
        }

        passIds.add(pass.id);
    }
}

function assertValidTarget(pass: PassDescription, resourceIds: ReadonlySet<string>): void {
    if (pass.target === 'screen') {
        return;
    }

    if (!resourceIds.has(pass.target.resource)) {
        throw new Error(
            `La passe "${pass.id}" cible une ressource inconnue : "${pass.target.resource}".`,
        );
    }
}

function assertValidReads(pass: PassDescription, resourceIds: ReadonlySet<string>): void {
    const uniformNames = new Set<string>();

    for (const read of pass.reads ?? []) {
        if (read.uniform.length === 0) {
            throw new Error(`La passe "${pass.id}" déclare une lecture sans nom d'uniform.`);
        }

        if (uniformNames.has(read.uniform)) {
            throw new Error(
                `La passe "${pass.id}" déclare plusieurs lectures pour l'uniform "${read.uniform}".`,
            );
        }

        if (!resourceIds.has(read.resource)) {
            throw new Error(
                `La passe "${pass.id}" lit une ressource inconnue : "${read.resource}".`,
            );
        }

        uniformNames.add(read.uniform);
    }
}

/** Vérifie la cohérence d'une description avant toute allocation GPU. */
export function assertValidPipelineDescription(description: PipelineDescription): void {
    const resourceIds = collectResourceIds(description.resources ?? []);

    assertUniquePassIds(description.passes);

    for (const pass of description.passes) {
        assertValidTarget(pass, resourceIds);
        assertValidReads(pass, resourceIds);
    }
}
