import type { ResourceDescription, ResourceWrap } from './types.ts';

interface ResourceTexture {
    readonly texture: WebGLTexture;
    readonly framebuffer: WebGLFramebuffer;
}

function resolveWrapMode(gl: WebGL2RenderingContext, wrap: ResourceWrap): number {
    return wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
}

function createTexture(gl: WebGL2RenderingContext, description: ResourceDescription): WebGLTexture {
    const texture = gl.createTexture();
    if (!texture) {
        throw new Error(`Impossible de créer la texture de la ressource "${description.id}".`);
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        description.width,
        description.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    const wrapMode = resolveWrapMode(gl, description.wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode);

    return texture;
}

function createFramebuffer(
    gl: WebGL2RenderingContext,
    texture: WebGLTexture,
    resourceId: string,
): WebGLFramebuffer {
    const framebuffer = gl.createFramebuffer();
    if (!framebuffer) {
        throw new Error(`Impossible de créer le framebuffer de la ressource "${resourceId}".`);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
        gl.deleteFramebuffer(framebuffer);
        throw new Error(
            `Framebuffer incomplet pour la ressource "${resourceId}" (statut ${status}).`,
        );
    }

    return framebuffer;
}

function destroyResourceTexture(gl: WebGL2RenderingContext, resource: ResourceTexture): void {
    gl.deleteFramebuffer(resource.framebuffer);
    gl.deleteTexture(resource.texture);
}

function createResourceTexture(
    gl: WebGL2RenderingContext,
    description: ResourceDescription,
): ResourceTexture {
    const texture = createTexture(gl, description);
    try {
        return {
            texture,
            framebuffer: createFramebuffer(gl, texture, description.id),
        };
    } catch (error) {
        gl.deleteTexture(texture);
        throw error;
    }
}

function createTexturePair(
    gl: WebGL2RenderingContext,
    description: ResourceDescription,
): { readonly front: ResourceTexture; readonly back: ResourceTexture } {
    const front = createResourceTexture(gl, description);
    try {
        return { front, back: createResourceTexture(gl, description) };
    } catch (error) {
        destroyResourceTexture(gl, front);
        throw error;
    }
}

/**
 * Deux textures RGBA8 d'une ressource avec leurs framebuffers. Le ping-pong est interne : les
 * passes lisent toujours l'avant et écrivent dans l'arrière lorsqu'elles relisent la ressource
 * (D-15, D-40).
 */
export class CompiledResource {
    readonly width: number;
    readonly height: number;
    private readonly gl: WebGL2RenderingContext;
    private front: ResourceTexture;
    private back: ResourceTexture;

    constructor(gl: WebGL2RenderingContext, description: ResourceDescription) {
        this.gl = gl;
        this.width = description.width;
        this.height = description.height;

        const pair = createTexturePair(gl, description);
        this.front = pair.front;
        this.back = pair.back;
    }

    /** Texture de l'état courant, lue par les passes. */
    get readingTexture(): WebGLTexture {
        return this.front.texture;
    }

    /** Framebuffer d'écriture ; l'arrière est requis quand la passe relit la ressource. */
    targetFramebuffer(feedback: boolean): WebGLFramebuffer {
        return feedback ? this.back.framebuffer : this.front.framebuffer;
    }

    /** Rend visible l'écriture d'une passe en feedback pour les passes suivantes. */
    swap(): void {
        const previousFront = this.front;
        this.front = this.back;
        this.back = previousFront;
    }

    dispose(): void {
        destroyResourceTexture(this.gl, this.front);
        destroyResourceTexture(this.gl, this.back);
    }
}
